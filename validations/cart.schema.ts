import { z } from "zod";

// 1. Schema khi thêm sản phẩm vào giỏ
export const addToCartSchema = z.object({
  userId: z.string().min(1, "Vui lòng đăng nhập để thêm sản phẩm vào giỏ!"),
  productId: z.string().min(1, "Mã sản phẩm không được để trống!"),
  quantity: z
    .number()
    .int("Số lượng phải là số nguyên")
    .min(1, "Số lượng mua tối thiểu là 1")
    .max(99, "Số lượng mua tối đa là 99")
    .default(1),
});

// 2. Schema khi cập nhật số lượng trong giỏ hàng (+/-)
export const updateCartItemSchema = z.object({
  userId: z.string().min(1, "Vui lòng đăng nhập để thao tác!"),
  quantity: z
    .number()
    .int("Số lượng phải là số nguyên")
    .min(1, "Số lượng tối thiểu là 1")
    .max(99, "Số lượng tối đa là 99"),
});

export type AddToCartInput = z.infer<typeof addToCartSchema>;
export type UpdateCartItemInput = z.infer<typeof updateCartItemSchema>;