import { z } from "zod";

export const createSupplierSchema = z.object({
  adminId: z.string().min(1, "Vui lòng đăng nhập tài khoản quản trị!"),
  code: z
    .string()
    .trim()
    .min(2, "Mã nhà cung cấp tối thiểu 2 ký tự")
    .max(30, "Mã nhà cung cấp tối đa 30 ký tự")
    .transform((v) => v.toUpperCase()),
  name: z.string().trim().min(2, "Tên nhà cung cấp tối thiểu 2 ký tự").max(120),
  contactName: z.string().trim().max(80).optional().or(z.literal("")),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
  email: z
    .string()
    .trim()
    .email("Email nhà cung cấp không hợp lệ")
    .optional()
    .or(z.literal("")),
  address: z.string().trim().max(200).optional().or(z.literal("")),
  taxCode: z.string().trim().max(30).optional().or(z.literal("")),
  note: z.string().trim().max(1000).optional().or(z.literal("")),
  isActive: z.boolean().default(true),
});

export const updateSupplierSchema = z.object({
  adminId: z.string().min(1, "Vui lòng đăng nhập tài khoản quản trị!"),
  code: z
    .string()
    .trim()
    .min(2, "Mã nhà cung cấp tối thiểu 2 ký tự")
    .max(30)
    .transform((v) => v.toUpperCase())
    .optional(),
  name: z.string().trim().min(2, "Tên nhà cung cấp tối thiểu 2 ký tự").max(120).optional(),
  contactName: z.string().trim().max(80).nullable().optional(),
  phone: z.string().trim().max(20).nullable().optional(),
  email: z
    .string()
    .trim()
    .email("Email nhà cung cấp không hợp lệ")
    .nullable()
    .optional()
    .or(z.literal("")),
  address: z.string().trim().max(200).nullable().optional(),
  taxCode: z.string().trim().max(30).nullable().optional(),
  note: z.string().trim().max(1000).nullable().optional(),
  isActive: z.boolean().optional(),
});

export type CreateSupplierInput = z.infer<typeof createSupplierSchema>;
export type UpdateSupplierInput = z.infer<typeof updateSupplierSchema>;
