import { z } from "zod";

export const importItemSchema = z.object({
  productId: z.string().min(1, "Vui lòng chọn sản phẩm"),
  quantity: z.coerce.number().int("Số lượng nhập phải là số nguyên").min(1, "Số lượng nhập tối thiểu 1"),
  importPrice: z.coerce.number().positive("Đơn giá nhập phải lớn hơn 0"),
});

export const createStockImportSchema = z.object({
  adminId: z.string().min(1, "Vui lòng đăng nhập!"),
  supplierId: z.string().min(1, "Vui lòng chọn nhà cung cấp"),
  note: z.string().trim().max(1000).optional().or(z.literal("")),
  items: z.array(importItemSchema).min(1, "Phiếu nhập kho cần ít nhất 1 mặt hàng"),
});

export const updateStockImportSchema = z.object({
  adminId: z.string().min(1, "Vui lòng đăng nhập!"),
  supplierId: z.string().min(1).optional(),
  note: z.string().trim().max(1000).nullable().optional(),
  items: z.array(importItemSchema).min(1, "Phiếu nhập kho cần ít nhất 1 mặt hàng").optional(),
});

export type CreateStockImportInput = z.infer<typeof createStockImportSchema>;
export type UpdateStockImportInput = z.infer<typeof updateStockImportSchema>;
