import { NextRequest, NextResponse } from "next/server";
import { customerService } from "@/services/customer.service";

function handleCustomerError(error: unknown, fallbackMessage: string) {
  const message = error instanceof Error ? error.message : "";
  if (message === "FORBIDDEN" || message === "ACCOUNT_DISABLED") {
    return NextResponse.json(
      { message: "Bạn không có quyền truy cập Quản lý khách hàng!" },
      { status: 403 }
    );
  }
  if (message === "CUSTOMER_NOT_FOUND") {
    return NextResponse.json(
      { message: "Không tìm thấy tài khoản khách hàng!" },
      { status: 404 }
    );
  }
  console.error("Lỗi CustomerController:", error);
  return NextResponse.json({ message: fallbackMessage }, { status: 500 });
}

export const CustomerController = {
  // GET /api/admin/customers?adminId=...&search=...
  getCustomers: async (req: NextRequest) => {
    try {
      const adminId = req.nextUrl.searchParams.get("adminId");
      const search = req.nextUrl.searchParams.get("search") || undefined;
      if (!adminId) {
        return NextResponse.json(
          { message: "Vui lòng đăng nhập tài khoản quản trị!" },
          { status: 401 }
        );
      }

      const customers = await customerService.getCustomers(adminId, search);
      return NextResponse.json({ customers }, { status: 200 });
    } catch (error) {
      return handleCustomerError(error, "Không thể tải danh sách khách hàng!");
    }
  },

  // PATCH /api/admin/customers/[id]
  updateCustomerStatus: async (req: NextRequest, customerId: string) => {
    try {
      const body = await req.json().catch(() => ({}));
      const { adminId, isActive } = body || {};

      if (!adminId) {
        return NextResponse.json(
          { message: "Vui lòng đăng nhập tài khoản quản trị!" },
          { status: 401 }
        );
      }
      if (typeof isActive !== "boolean") {
        return NextResponse.json(
          { message: "Trạng thái isActive phải là true hoặc false!" },
          { status: 400 }
        );
      }

      const customer = await customerService.updateCustomerStatus(
        customerId,
        adminId,
        isActive
      );
      return NextResponse.json(
        {
          message: isActive
            ? `Đã mở khóa tài khoản khách hàng ${customer.email}.`
            : `Đã khóa tài khoản khách hàng ${customer.email}.`,
          customer,
        },
        { status: 200 }
      );
    } catch (error) {
      return handleCustomerError(error, "Không thể cập nhật trạng thái khách hàng!");
    }
  },
};
