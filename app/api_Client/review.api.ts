import { axiosClient } from "@/lib/axios";

export interface ReviewItem {
  id: string;
  rating: number;
  comment?: string | null;
  userId: string;
  productId: string;
  createdAt: string;
  user?: {
    id: string;
    name?: string | null;
  };
}

export const reviewApi = {
  // Gửi đánh giá mới: POST /api/reviews
  createReview: async (data: {
    userId: string;
    productId: string;
    rating: number;
    comment?: string;
  }): Promise<{ message: string; review: ReviewItem }> => {
    return await axiosClient.post("/api/reviews", data);
  },

  // Xóa đánh giá: DELETE /api/reviews/[reviewId]?userId=...
  deleteReview: async (
    reviewId: string,
    userId: string
  ): Promise<{ message: string }> => {
    return await axiosClient.delete(`/api/reviews/${reviewId}`, {
      params: { userId },
    });
  },
};
