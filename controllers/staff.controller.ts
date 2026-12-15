import { NextRequest, NextResponse } from "next/server";
import { staffService } from "@/services/staff.service";
import {
  createStaffSchema,
  updateRolePermissionSchema,
  updateStaffSchema,
} from "@/validations/staff.schema";

function handleStaffError(error: unknown, fallbackMessage: string) {
  const message = error instanceof Error ? error.message : "";
  if (message === "FORBIDDEN") {
    return NextResponse.json(
      { message: "Bạn không có quyền truy cập chức năng quản trị này!" },
      { status: 403 }
    );
  }
  if (message === "ACCOUNT_DISABLED") {
    return NextResponse.json(
      { message: "Tài khoản quản trị của bạn đang bị khóa!" },
      { status: 403 }
    );
  }
  if (message === "EMAIL_EXISTS") {
    return NextResponse.json(
      { message: "Email này đã tồn tại trên hệ thống!" },
      { status: 409 }
    );
  }
  if (message === "STAFF_NOT_FOUND") {
    return NextResponse.json(
      { message: "Không tìm thấy tài khoản nhân viên!" },
      { status: 404 }
    );
  }
  if (message === "CANNOT_MODIFY_SELF_ACCESS") {
    return NextResponse.json(
      { message: "Không thể tự khóa hoặc tự hạ vai trò tài khoản đang đăng nhập!" },
      { status: 400 }
    );
  }

  console.error("Lỗi StaffController:", error);
  return NextResponse.json({ message: fallbackMessage }, { status: 500 });
}

export const StaffController = {
  // GET /api/admin/staff?adminId=...&search=...
  getStaffList: async (req: NextRequest) => {
    try {
      const adminId = req.nextUrl.searchParams.get("adminId");
      const search = req.nextUrl.searchParams.get("search") || undefined;
      if (!adminId) {
        return NextResponse.json(
          { message: "Vui lòng đăng nhập tài khoản quản trị!" },
          { status: 401 }
        );
      }

      const staff = await staffService.getStaffList(adminId, search);
      return NextResponse.json({ staff }, { status: 200 });
    } catch (error) {
      return handleStaffError(error, "Không thể tải danh sách nhân viên!");
    }
  },

  // POST /api/admin/staff
  createStaff: async (req: NextRequest) => {
    try {
      const body = await req.json().catch(() => ({}));
      const validation = createStaffSchema.safeParse(body);
      if (!validation.success) {
        const firstErr = Object.values(validation.error.flatten().fieldErrors).flat()[0];
        return NextResponse.json(
          {
            message: firstErr || "Thông tin tài khoản nhân viên chưa hợp lệ!",
            errors: validation.error.flatten().fieldErrors,
          },
          { status: 400 }
        );
      }

      const staff = await staffService.createStaff(validation.data);
      return NextResponse.json(
        { message: "Tạo tài khoản nhân viên thành công!", staff },
        { status: 201 }
      );
    } catch (error) {
      return handleStaffError(error, "Không thể tạo tài khoản nhân viên!");
    }
  },

  // PATCH /api/admin/staff/[id]
  updateStaff: async (req: NextRequest, staffId: string) => {
    try {
      const body = await req.json().catch(() => ({}));
      const validation = updateStaffSchema.safeParse(body);
      if (!validation.success) {
        const firstErr = Object.values(validation.error.flatten().fieldErrors).flat()[0];
        return NextResponse.json(
          {
            message: firstErr || "Thông tin cập nhật nhân viên chưa hợp lệ!",
            errors: validation.error.flatten().fieldErrors,
          },
          { status: 400 }
        );
      }

      const staff = await staffService.updateStaff(staffId, validation.data);
      return NextResponse.json(
        { message: "Cập nhật tài khoản nhân viên thành công!", staff },
        { status: 200 }
      );
    } catch (error) {
      return handleStaffError(error, "Không thể cập nhật tài khoản nhân viên!");
    }
  },

  // GET /api/admin/permissions?adminId=...
  getPermissions: async (req: NextRequest) => {
    try {
      const adminId = req.nextUrl.searchParams.get("adminId");
      if (!adminId) {
        return NextResponse.json(
          { message: "Vui lòng đăng nhập tài khoản quản trị!" },
          { status: 401 }
        );
      }

      const overview = await staffService.getPermissionsOverview(adminId);
      return NextResponse.json(overview, { status: 200 });
    } catch (error) {
      return handleStaffError(error, "Không thể tải cấu hình quyền truy cập!");
    }
  },

  // PUT /api/admin/permissions
  updateRolePermissions: async (req: NextRequest) => {
    try {
      const body = await req.json().catch(() => ({}));
      const validation = updateRolePermissionSchema.safeParse(body);
      if (!validation.success) {
        return NextResponse.json(
          {
            message: "Dữ liệu phân quyền chưa hợp lệ!",
            errors: validation.error.flatten().fieldErrors,
          },
          { status: 400 }
        );
      }

      const roleConfig = await staffService.updateRolePermission(validation.data);
      return NextResponse.json(
        { message: `Đã lưu quyền mặc định cho vai trò ${roleConfig.role}!`, roleConfig },
        { status: 200 }
      );
    } catch (error) {
      return handleStaffError(error, "Không thể cập nhật quyền truy cập!");
    }
  },
};
