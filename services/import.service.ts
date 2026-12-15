import prisma from "@/lib/prisma";
import { Prisma, StockImportStatus } from "@prisma/client";
import { assertUserPermission } from "@/lib/server-permission";
import { CreateStockImportInput, UpdateStockImportInput } from "@/validations/import.schema";

const IMPORT_INCLUDE = {
  supplier: {
    select: { id: true, code: true, name: true, phone: true },
  },
  createdBy: {
    select: { id: true, name: true, email: true },
  },
  confirmedBy: {
    select: { id: true, name: true, email: true },
  },
  items: {
    include: {
      product: {
        select: {
          id: true,
          name: true,
          slug: true,
          brand: true,
          stockQuantity: true,
          images: true,
        },
      },
    },
  },
} as const;

function formatStockImport(record: any) {
  return {
    ...record,
    totalCost: Number(record.totalCost),
    items: (record.items || []).map((item: any) => ({
      ...item,
      importPrice: Number(item.importPrice),
    })),
  };
}

function deduplicateImportItems(
  items: Array<{ productId: string; quantity: number; importPrice: number }>
) {
  const map = new Map<string, { productId: string; quantity: number; importPrice: number }>();
  for (const item of items) {
    const existing = map.get(item.productId);
    if (existing) {
      existing.quantity += item.quantity;
      existing.importPrice = item.importPrice;
    } else {
      map.set(item.productId, { ...item });
    }
  }
  return Array.from(map.values());
}

export class ImportService {
  /** 1. Lấy danh sách phiếu nhập kho (lọc theo trạng thái / từ khóa). */
  async getImports(actorId: string, options: { status?: string; search?: string } = {}) {
    await assertUserPermission(actorId, "IMPORTS");

    const statusFilter =
      options.status && ["DRAFT", "CONFIRMED", "CANCELLED"].includes(options.status)
        ? (options.status as StockImportStatus)
        : undefined;

    const where: Prisma.StockImportWhereInput = {
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(options.search?.trim()
        ? {
            OR: [
              { code: { contains: options.search.trim(), mode: "insensitive" } },
              {
                supplier: {
                  name: { contains: options.search.trim(), mode: "insensitive" },
                },
              },
              { note: { contains: options.search.trim(), mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const records = await prisma.stockImport.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: IMPORT_INCLUDE,
    });

    return records.map(formatStockImport);
  }

  /** 2. Xem chi tiết 1 phiếu nhập kho theo ID. */
  async getImportById(importId: string, actorId: string) {
    await assertUserPermission(actorId, "IMPORTS");

    const record = await prisma.stockImport.findUnique({
      where: { id: importId },
      include: IMPORT_INCLUDE,
    });

    if (!record) {
      throw new Error("IMPORT_NOT_FOUND");
    }

    return formatStockImport(record);
  }

  /** 3. Tạo phiếu nhập kho mới (trạng thái DRAFT chờ xác nhận nhập kho). */
  async createImport(input: CreateStockImportInput) {
    await assertUserPermission(input.adminId, "IMPORTS");

    const supplier = await prisma.supplier.findUnique({
      where: { id: input.supplierId },
      select: { id: true },
    });
    if (!supplier) {
      throw new Error("SUPPLIER_NOT_FOUND");
    }

    const cleanItems = deduplicateImportItems(input.items);
    const totalCost = cleanItems.reduce(
      (sum, item) => sum + item.quantity * item.importPrice,
      0
    );

    const now = new Date();
    const ymd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(
      now.getDate()
    ).padStart(2, "0")}`;
    const code = `PN-${ymd}-${Math.floor(1000 + Math.random() * 9000)}`;

    const created = await prisma.stockImport.create({
      data: {
        code,
        supplierId: input.supplierId,
        createdById: input.adminId,
        status: "DRAFT",
        totalCost,
        note: input.note || null,
        items: {
          create: cleanItems.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            importPrice: item.importPrice,
          })),
        },
      },
      include: IMPORT_INCLUDE,
    });

    return formatStockImport(created);
  }

  /** 4. Cập nhật chi tiết phiếu nhập kho (chỉ cho phép khi phiếu còn ở trạng thái DRAFT). */
  async updateImport(importId: string, input: UpdateStockImportInput) {
    await assertUserPermission(input.adminId, "IMPORTS");

    const existing = await prisma.stockImport.findUnique({
      where: { id: importId },
      select: { id: true, status: true },
    });
    if (!existing) {
      throw new Error("IMPORT_NOT_FOUND");
    }
    if (existing.status !== "DRAFT") {
      throw new Error("IMPORT_ALREADY_FINALIZED");
    }

    const cleanItems = input.items ? deduplicateImportItems(input.items) : null;
    const totalCost = cleanItems
      ? cleanItems.reduce((sum, item) => sum + item.quantity * item.importPrice, 0)
      : undefined;

    const updated = await prisma.$transaction(async (tx) => {
      if (cleanItems) {
        await tx.stockImportItem.deleteMany({ where: { importId } });
      }

      return await tx.stockImport.update({
        where: { id: importId },
        data: {
          supplierId: input.supplierId,
          note: input.note === undefined ? undefined : input.note || null,
          totalCost,
          items: cleanItems
            ? {
                create: cleanItems.map((item) => ({
                  productId: item.productId,
                  quantity: item.quantity,
                  importPrice: item.importPrice,
                })),
              }
            : undefined,
        },
        include: IMPORT_INCLUDE,
      });
    });

    return formatStockImport(updated);
  }

  /** 5. Xác nhận nhập hàng (cộng tồn kho từng sản phẩm) hoặc Hủy phiếu nhập. */
  async confirmOrCancelImport(
    importId: string,
    actorId: string,
    action: "CONFIRM" | "CANCEL"
  ) {
    await assertUserPermission(actorId, "IMPORTS");

    const record = await prisma.stockImport.findUnique({
      where: { id: importId },
      include: { items: true },
    });
    if (!record) {
      throw new Error("IMPORT_NOT_FOUND");
    }
    if (record.status !== "DRAFT") {
      throw new Error("IMPORT_ALREADY_FINALIZED");
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (action === "CONFIRM") {
        for (const item of record.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: {
              stockQuantity: { increment: item.quantity },
              supplierId: record.supplierId,
            },
          });
        }

        return await tx.stockImport.update({
          where: { id: importId },
          data: {
            status: "CONFIRMED",
            confirmedById: actorId,
            confirmedAt: new Date(),
          },
          include: IMPORT_INCLUDE,
        });
      }

      return await tx.stockImport.update({
        where: { id: importId },
        data: {
          status: "CANCELLED",
          confirmedById: actorId,
          confirmedAt: new Date(),
        },
        include: IMPORT_INCLUDE,
      });
    });

    return formatStockImport(updated);
  }
}

export const importService = new ImportService();
