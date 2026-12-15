import { z } from "zod";

const categoryImageSchema = z
  .string()
  .trim()
  .refine(
    (val) =>
      val === "" ||
      val.startsWith("http://") ||
      val.startsWith("https://") ||
      val.startsWith("/api/uploads/products/"),
    "Đường dẫn ảnh phải là URL http/https hợp lệ"
  );

export const createCategorySchema = z.object({
  adminId: z.string().min(1, "Vui lòng đăng nhập tài khoản quản trị!"),
  name: z.string().trim().min(2, "Tên loại hàng tối thiểu 2 ký tự").max(80),
  description: z.string().trim().max(500).optional().or(z.literal("")),
  imageUrl: categoryImageSchema.optional().or(z.literal("")),
});

export const updateCategorySchema = z.object({
  adminId: z.string().min(1, "Vui lòng đăng nhập tài khoản quản trị!"),
  name: z.string().trim().min(2, "Tên loại hàng tối thiểu 2 ký tự").max(80).optional(),
  description: z.string().trim().max(500).nullable().optional(),
  imageUrl: categoryImageSchema.nullable().optional(),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
