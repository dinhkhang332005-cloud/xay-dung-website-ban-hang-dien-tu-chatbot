import { NextRequest, NextResponse } from "next/server";
import { supplierService } from "@/services/supplier.service";
import { createSupplierSchema, updateSupplierSchema } from "@/validations/supplier.schema";

function handleSupplierError(error: unknown, fallbackMessage: string) {
  const message = error instanceof Error ? error.message : "";
  if (message === "FORBIDDEN" || message === "ACCOUNT_DISABLED") {
    return NextResponse.json(
      { message: "Bạn không có quyền truy cập chức năng Nhà cung cấp!" },
      { status: 403 }
    );
  }
  if (message === "SUPPLIER_CODE_EXISTS") {
    return NextResponse.json(
      { message: "Mã nhà cung cấp này đã tồn tại!" },
      { status: 409 }
    );
  }
  if (message === "SUPPLIER_NOT_FOUND") {
    return NextResponse.json(
      { message: "Không tìm thấy nhà cung cấp!" },
      { status: 404 }
    );
  }

  console.error("Lỗi SupplierController:", error);
  return NextResponse.json({ message: fallbackMessage }, { status: 500 });
}

export const SupplierController = {
  // GET /api/admin/suppliers?adminId=...&search=...&forSelect=true
  getSuppliers: async (req: NextRequest) => {
    try {
      const adminId = req.nextUrl.searchParams.get("adminId");
      const search = req.nextUrl.searchParams.get("search") || undefined;
      const forSelect = req.nextUrl.searchParams.get("forSelect") === "true";

      if (!adminId) {
        return NextResponse.json(
          { message: "Vui lòng đăng nhập tài khoản quản trị!" },
          { status: 401 }
        );
      }

      const suppliers = await supplierService.getSuppliers(adminId, search, forSelect);
      return NextResponse.json({ suppliers }, { status: 200 });
    } catch (error) {
      return handleSupplierError(error, "Không thể tải danh sách nhà cung cấp!");
    }
  },

  // POST /api/admin/suppliers
  createSupplier: async (req: NextRequest) => {
    try {
      const body = await req.json().catch(() => ({}));
      const validation = createSupplierSchema.safeParse(body);
      if (!validation.success) {
        const firstErr = Object.values(validation.error.flatten().fieldErrors).flat()[0];
        return NextResponse.json(
          {
            message: firstErr || "Thông tin nhà cung cấp chưa hợp lệ!",
            errors: validation.error.flatten().fieldErrors,
          },
          { status: 400 }
        );
      }

      const supplier = await supplierService.createSupplier(validation.data);
      return NextResponse.json(
        { message: "Đã thêm nhà cung cấp mới thành công!", supplier },
        { status: 201 }
      );
    } catch (error) {
      return handleSupplierError(error, "Không thể thêm nhà cung cấp!");
    }
  },

  // PATCH /api/admin/suppliers/[id]
  updateSupplier: async (req: NextRequest, id: string) => {
    try {
      const body = await req.json().catch(() => ({}));
      const validation = updateSupplierSchema.safeParse(body);
      if (!validation.success) {
        const firstErr = Object.values(validation.error.flatten().fieldErrors).flat()[0];
        return NextResponse.json(
          {
            message: firstErr || "Thông tin cập nhật nhà cung cấp chưa hợp lệ!",
            errors: validation.error.flatten().fieldErrors,
          },
          { status: 400 }
        );
      }

      const supplier = await supplierService.updateSupplier(id, validation.data);
      return NextResponse.json(
        { message: "Đã cập nhật nhà cung cấp thành công!", supplier },
        { status: 200 }
      );
    } catch (error) {
      return handleSupplierError(error, "Không thể cập nhật nhà cung cấp!");
    }
  },

  // DELETE /api/admin/suppliers/[id]?adminId=...
  deleteSupplier: async (req: NextRequest, id: string) => {
    try {
      const adminId = req.nextUrl.searchParams.get("adminId");
      if (!adminId) {
        return NextResponse.json(
          { message: "Vui lòng đăng nhập tài khoản quản trị!" },
          { status: 401 }
        );
      }

      await supplierService.deleteSupplier(id, adminId);
      return NextResponse.json(
        { message: "Đã xóa nhà cung cấp thành công!" },
        { status: 200 }
      );
    } catch (error) {
      return handleSupplierError(error, "Không thể xóa nhà cung cấp!");
    }
  },
};
