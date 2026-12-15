import prisma from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { assertUserPermission } from "@/lib/server-permission";
import { CreateSupplierInput, UpdateSupplierInput } from "@/validations/supplier.schema";

const SUPPLIER_INCLUDE = {
  _count: {
    select: { products: true },
  },
} as const;

export class SupplierService {
  /** Lấy danh sách nhà cung cấp (hỗ trợ cả trang Kho sản phẩm & Phiếu nhập khi forSelect=true). */
  async getSuppliers(actorId: string, search?: string, forSelect = false) {
    if (forSelect) {
      try {
        await assertUserPermission(actorId, "SUPPLIERS");
      } catch {
        try {
          await assertUserPermission(actorId, "PRODUCTS");
        } catch {
          await assertUserPermission(actorId, "IMPORTS");
        }
      }
    } else {
      await assertUserPermission(actorId, "SUPPLIERS");
    }

    const where: Prisma.SupplierWhereInput = {
      ...(forSelect ? { isActive: true } : {}),
      ...(search?.trim()
        ? {
            OR: [
              { code: { contains: search.trim(), mode: "insensitive" } },
              { name: { contains: search.trim(), mode: "insensitive" } },
              { contactName: { contains: search.trim(), mode: "insensitive" } },
              { phone: { contains: search.trim(), mode: "insensitive" } },
            ],
          }
        : {}),
    };

    return await prisma.supplier.findMany({
      where,
      orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
      include: SUPPLIER_INCLUDE,
    });
  }

  /** Thêm nhà cung cấp mới. */
  async createSupplier(input: CreateSupplierInput) {
    await assertUserPermission(input.adminId, "SUPPLIERS");

    const existing = await prisma.supplier.findUnique({
      where: { code: input.code },
      select: { id: true },
    });
    if (existing) {
      throw new Error("SUPPLIER_CODE_EXISTS");
    }

    return await prisma.supplier.create({
      data: {
        code: input.code,
        name: input.name,
        contactName: input.contactName || null,
        phone: input.phone || null,
        email: input.email || null,
        address: input.address || null,
        taxCode: input.taxCode || null,
        note: input.note || null,
        isActive: input.isActive,
      },
      include: SUPPLIER_INCLUDE,
    });
  }

  /** Cập nhật thông tin hoặc trạng thái hợp tác của nhà cung cấp. */
  async updateSupplier(id: string, input: UpdateSupplierInput) {
    await assertUserPermission(input.adminId, "SUPPLIERS");

    const existing = await prisma.supplier.findUnique({
      where: { id },
      select: { id: true, code: true },
    });
    if (!existing) {
      throw new Error("SUPPLIER_NOT_FOUND");
    }

    if (input.code && input.code !== existing.code) {
      const dup = await prisma.supplier.findUnique({
        where: { code: input.code },
        select: { id: true },
      });
      if (dup) {
        throw new Error("SUPPLIER_CODE_EXISTS");
      }
    }

    return await prisma.supplier.update({
      where: { id },
      data: {
        code: input.code,
        name: input.name,
        contactName: input.contactName === undefined ? undefined : input.contactName || null,
        phone: input.phone === undefined ? undefined : input.phone || null,
        email: input.email === undefined ? undefined : input.email || null,
        address: input.address === undefined ? undefined : input.address || null,
        taxCode: input.taxCode === undefined ? undefined : input.taxCode || null,
        note: input.note === undefined ? undefined : input.note || null,
        isActive: input.isActive,
      },
      include: SUPPLIER_INCLUDE,
    });
  }

  /** Xóa nhà cung cấp (các sản phẩm liên kết tự chuyển supplierId về null). */
  async deleteSupplier(id: string, adminId: string) {
    await assertUserPermission(adminId, "SUPPLIERS");

    const existing = await prisma.supplier.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new Error("SUPPLIER_NOT_FOUND");
    }

    await prisma.supplier.delete({ where: { id } });
  }
}

export const supplierService = new SupplierService();
