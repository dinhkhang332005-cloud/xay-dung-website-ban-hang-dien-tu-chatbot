import { z } from "zod";

// Schema khi khách hàng gửi đánh giá sản phẩm
export const createReviewSchema = z.object({
  userId: z.string().min(1, "Vui lòng đăng nhập để đánh giá sản phẩm!"),
  productId: z.string().min(1, "Thiếu mã sản phẩm!"),
  rating: z
    .number()
    .int("Điểm đánh giá phải là số nguyên")
    .min(1, "Điểm đánh giá tối thiểu là 1 sao")
    .max(5, "Điểm đánh giá tối đa là 5 sao"),
  comment: z
    .string()
    .max(500, "Nội dung đánh giá tối đa 500 ký tự")
    .optional()
    .or(z.literal("")),
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>;
