import { z } from "zod";

export const productSpecSchema = z.object({
  specKey: z.string().trim().min(1, "Tên thông số không được trống").max(80),
  specValue: z.string().trim().min(1, "Giá trị thông số không được trống").max(200),
});

const productImageSchema = z
  .string()
  .trim()
  .min(1)
  .refine(
    (val) => val.startsWith("http://") || val.startsWith("https://") || val.startsWith("/api/uploads/products/"),
    "Đường dẫn ảnh phải là URL http/https hoặc ảnh đã tải lên hệ thống"
  );

export const createProductSchema = z.object({
  adminId: z.string().min(1, "Vui lòng đăng nhập tài khoản quản trị!"),
  name: z.string().trim().min(3, "Tên sản phẩm tối thiểu 3 ký tự").max(160),
  categoryId: z.string().min(1, "Vui lòng chọn danh mục sản phẩm"),
  supplierId: z.string().nullable().optional(),
  brand: z.string().trim().min(1, "Vui lòng nhập thương hiệu").max(60),
  description: z.string().trim().min(10, "Mô tả sản phẩm tối thiểu 10 ký tự").max(5000),
  price: z.coerce.number().positive("Giá bán phải lớn hơn 0"),
  originalPrice: z.coerce.number().positive("Giá gốc phải lớn hơn 0").nullable().optional(),
  stockQuantity: z.coerce.number().int("Số lượng tồn kho phải là số nguyên").min(0, "Tồn kho không được âm"),
  warrantyMonths: z.coerce.number().int().min(0, "Bảo hành không được âm").max(120).default(12),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  images: z.array(productImageSchema).min(1, "Cần ít nhất 1 hình ảnh sản phẩm").max(8),
  specifications: z.array(productSpecSchema).max(20).default([]),
});

export const updateProductSchema = z.object({
  adminId: z.string().min(1, "Vui lòng đăng nhập tài khoản quản trị!"),
  name: z.string().trim().min(3, "Tên sản phẩm tối thiểu 3 ký tự").max(160).optional(),
  categoryId: z.string().min(1).optional(),
  supplierId: z.string().nullable().optional(),
  brand: z.string().trim().min(1).max(60).optional(),
  description: z.string().trim().min(10, "Mô tả sản phẩm tối thiểu 10 ký tự").max(5000).optional(),
  price: z.coerce.number().positive("Giá bán phải lớn hơn 0").optional(),
  originalPrice: z.coerce.number().positive("Giá gốc phải lớn hơn 0").nullable().optional(),
  stockQuantity: z.coerce.number().int().min(0, "Tồn kho không được âm").optional(),
  stockDelta: z.coerce.number().int().optional(),
  warrantyMonths: z.coerce.number().int().min(0).max(120).optional(),
  isFeatured: z.boolean().optional(),
  isActive: z.boolean().optional(),
  images: z.array(productImageSchema).min(1, "Cần ít nhất 1 hình ảnh sản phẩm").max(8).optional(),
  specifications: z.array(productSpecSchema).max(20).optional(),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
