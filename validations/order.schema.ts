import { z } from "zod";

// Schema khi khách hàng nhấn nút "Xác nhận đặt hàng"
export const createOrderSchema = z.object({
  userId: z.string().min(1, "Vui lòng đăng nhập để đặt hàng!"),

  recipientName: z
    .string()
    .min(2, "Họ và tên người nhận phải có ít nhất 2 ký tự")
    .max(50, "Họ và tên người nhận không được quá 50 ký tự"),

  recipientPhone: z
    .string()
    .regex(/^[0-9]{10}$/, "Số điện thoại nhận hàng phải gồm đúng 10 chữ số"),

  shippingAddress: z
    .string()
    .min(5, "Địa chỉ nhận hàng chi tiết ít nhất 5 ký tự (Số nhà, tên đường, phường/xã...)")
    .max(200, "Địa chỉ nhận hàng tối đa 200 ký tự"),

  note: z.string().max(300, "Ghi chú đơn hàng tối đa 300 ký tự").optional().or(z.literal("")),

  // Phương thức thanh toán: COD (Tiền mặt khi nhận) hoặc VNPAY (Thanh toán online)
  paymentMethod: z.enum(["COD", "VNPAY"], {
    message: "Phương thức thanh toán phải là COD hoặc VNPAY",
  }),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export const ORDER_STATUS_VALUES = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPING",
  "DELIVERED",
  "CANCELLED",
] as const;

export const updateOrderStatusSchema = z.object({
  adminId: z.string().min(1, "Vui lòng đăng nhập tài khoản quản trị!"),
  status: z.enum(ORDER_STATUS_VALUES, {
    message: "Trạng thái đơn hàng không hợp lệ!",
  }),
});

export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;