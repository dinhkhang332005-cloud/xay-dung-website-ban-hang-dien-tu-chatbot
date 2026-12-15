import { NextRequest, NextResponse } from "next/server";
import { importService } from "@/services/import.service";
import { createStockImportSchema, updateStockImportSchema } from "@/validations/import.schema";

function handleImportError(error: unknown, fallbackMessage: string) {
  const message = error instanceof Error ? error.message : "";
  if (message === "FORBIDDEN" || message === "ACCOUNT_DISABLED") {
    return NextResponse.json(
      { message: "Bạn không có quyền thao tác Phiếu nhập kho!" },
      { status: 403 }
    );
  }
  if (message === "IMPORT_NOT_FOUND") {
    return NextResponse.json(
      { message: "Không tìm thấy phiếu nhập kho!" },
      { status: 404 }
    );
  }
  if (message === "SUPPLIER_NOT_FOUND") {
    return NextResponse.json(
      { message: "Nhà cung cấp không tồn tại!" },
      { status: 400 }
    );
  }
  if (message === "IMPORT_ALREADY_FINALIZED") {
    return NextResponse.json(
      { message: "Phiếu nhập kho này đã được xử lý, không thể thay đổi thêm!" },
      { status: 400 }
    );
  }

  console.error("Lỗi ImportController:", error);
  return NextResponse.json({ message: fallbackMessage }, { status: 500 });
}

export const ImportController = {
  // GET /api/admin/imports?adminId=...&status=...&search=...
  getImports: async (req: NextRequest) => {
    try {
      const adminId = req.nextUrl.searchParams.get("adminId");
      const status = req.nextUrl.searchParams.get("status") || undefined;
      const search = req.nextUrl.searchParams.get("search") || undefined;

      if (!adminId) {
        return NextResponse.json(
          { message: "Vui lòng đăng nhập!" },
          { status: 401 }
        );
      }

      const imports = await importService.getImports(adminId, { status, search });
      return NextResponse.json({ imports }, { status: 200 });
    } catch (error) {
      return handleImportError(error, "Không thể tải danh sách phiếu nhập kho!");
    }
  },

  // GET /api/admin/imports/[id]?adminId=...
  getImportDetail: async (req: NextRequest, id: string) => {
    try {
      const adminId = req.nextUrl.searchParams.get("adminId");
      if (!adminId) {
        return NextResponse.json({ message: "Vui lòng đăng nhập!" }, { status: 401 });
      }

      const stockImport = await importService.getImportById(id, adminId);
      return NextResponse.json({ stockImport }, { status: 200 });
    } catch (error) {
      return handleImportError(error, "Không thể tải chi tiết phiếu nhập kho!");
    }
  },

  // POST /api/admin/imports
  createImport: async (req: NextRequest) => {
    try {
      const body = await req.json().catch(() => ({}));
      const validation = createStockImportSchema.safeParse(body);
      if (!validation.success) {
        const firstErr = Object.values(validation.error.flatten().fieldErrors).flat()[0];
        return NextResponse.json(
          { message: firstErr || "Dữ liệu phiếu nhập kho chưa hợp lệ!" },
          { status: 400 }
        );
      }

      const stockImport = await importService.createImport(validation.data);
      return NextResponse.json(
        { message: `Đã tạo phiếu nhập kho ${stockImport.code}!`, stockImport },
        { status: 201 }
      );
    } catch (error) {
      return handleImportError(error, "Không thể tạo phiếu nhập kho!");
    }
  },

  // PATCH /api/admin/imports/[id]
  updateImport: async (req: NextRequest, id: string) => {
    try {
      const body = await req.json().catch(() => ({}));
      const validation = updateStockImportSchema.safeParse(body);
      if (!validation.success) {
        const firstErr = Object.values(validation.error.flatten().fieldErrors).flat()[0];
        return NextResponse.json(
          { message: firstErr || "Dữ liệu cập nhật phiếu nhập chưa hợp lệ!" },
          { status: 400 }
        );
      }

      const stockImport = await importService.updateImport(id, validation.data);
      return NextResponse.json(
        { message: "Đã cập nhật chi tiết phiếu nhập kho!", stockImport },
        { status: 200 }
      );
    } catch (error) {
      return handleImportError(error, "Không thể cập nhật phiếu nhập kho!");
    }
  },

  // POST /api/admin/imports/[id]/confirm
  confirmImport: async (req: NextRequest, id: string) => {
    try {
      const body = await req.json().catch(() => ({}));
      const { adminId, action } = body || {};

      if (!adminId) {
        return NextResponse.json({ message: "Vui lòng đăng nhập!" }, { status: 401 });
      }
      if (action !== "CONFIRM" && action !== "CANCEL") {
        return NextResponse.json(
          { message: "Hành động phải là CONFIRM hoặc CANCEL!" },
          { status: 400 }
        );
      }

      const stockImport = await importService.confirmOrCancelImport(id, adminId, action);
      return NextResponse.json(
        {
          message:
            action === "CONFIRM"
              ? `Đã xác nhận nhập kho phiếu ${stockImport.code} và cộng tồn kho thành công!`
              : `Đã hủy phiếu nhập kho ${stockImport.code}.`,
          stockImport,
        },
        { status: 200 }
      );
    } catch (error) {
      return handleImportError(error, "Không thể xử lý xác nhận nhập kho!");
    }
  },
};
