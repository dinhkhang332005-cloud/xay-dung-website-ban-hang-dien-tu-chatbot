import { z } from "zod";
import { ADMIN_PERMISSION_KEYS } from "@/lib/permissions";

const permissionEnum = z.enum(ADMIN_PERMISSION_KEYS);

export const createStaffSchema = z.object({
  adminId: z.string().min(1, "Vui lòng đăng nhập tài khoản quản trị!"),
  name: z.string().trim().min(2, "Họ tên nhân viên tối thiểu 2 ký tự").max(80),
  email: z.string().trim().email("Email nhân viên không hợp lệ"),
  password: z.string().min(6, "Mật khẩu tối thiểu 6 ký tự").max(60),
  phoneNumber: z.string().trim().max(20).optional().or(z.literal("")),
  address: z.string().trim().max(200).optional().or(z.literal("")),
  role: z.enum(["SUPPORT", "ADMIN"], {
    message: "Vai trò nhân viên chỉ có thể là SUPPORT hoặc ADMIN",
  }),
  isActive: z.boolean().default(true),
  permissions: z.array(permissionEnum).default([]),
});

export const updateStaffSchema = z.object({
  adminId: z.string().min(1, "Vui lòng đăng nhập tài khoản quản trị!"),
  name: z.string().trim().min(2, "Họ tên tối thiểu 2 ký tự").max(80).optional(),
  phoneNumber: z.string().trim().max(20).nullable().optional(),
  address: z.string().trim().max(200).nullable().optional(),
  role: z.enum(["SUPPORT", "ADMIN"]).optional(),
  isActive: z.boolean().optional(),
  permissions: z.array(permissionEnum).optional(),
  newPassword: z
    .string()
    .min(6, "Mật khẩu mới tối thiểu 6 ký tự")
    .max(60)
    .optional()
    .or(z.literal("")),
});

export const updateRolePermissionSchema = z.object({
  adminId: z.string().min(1, "Vui lòng đăng nhập tài khoản quản trị!"),
  role: z.enum(["SUPPORT", "ADMIN"]),
  permissions: z.array(permissionEnum),
  description: z.string().trim().max(200).optional(),
});

export type CreateStaffInput = z.infer<typeof createStaffSchema>;
export type UpdateStaffInput = z.infer<typeof updateStaffSchema>;
export type UpdateRolePermissionInput = z.infer<typeof updateRolePermissionSchema>;
