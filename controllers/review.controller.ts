import { NextRequest, NextResponse } from "next/server";
import { reviewService } from "@/services/review.service";
import { createReviewSchema } from "@/validations/review.schema";

export const ReviewController = {
  // 1. POST /api/reviews: Gửi đánh giá sản phẩm
  createReview: async (req: NextRequest) => {
    try {
      const body = await req.json();
      const validation = createReviewSchema.safeParse(body);

      if (!validation.success) {
        return NextResponse.json(
          {
            message: "Dữ liệu đánh giá chưa hợp lệ!",
            errors: validation.error.flatten().fieldErrors,
          },
          { status: 400 }
        );
      }

      const review = await reviewService.createReview(validation.data);
      return NextResponse.json(
        { message: "Cảm ơn bạn đã gửi đánh giá sản phẩm!", review },
        { status: 201 }
      );
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "";

      if (message === "USER_NOT_FOUND" || message === "PRODUCT_NOT_FOUND") {
        return NextResponse.json(
          { message: "Không tìm thấy thông tin sản phẩm hoặc tài khoản!" },
          { status: 404 }
        );
      }
      if (message === "ALREADY_REVIEWED") {
        return NextResponse.json(
          { message: "Bạn đã đánh giá sản phẩm này rồi!" },
          { status: 409 }
        );
      }

      console.error("Lỗi Controller Tạo Đánh giá:", error);
      return NextResponse.json(
        { message: "Không thể gửi đánh giá lúc này. Vui lòng thử lại!" },
        { status: 500 }
      );
    }
  },

  // 2. DELETE /api/reviews/[reviewId]?userId=...: Xóa đánh giá
  deleteReview: async (req: NextRequest, reviewId: string) => {
    try {
      const userId = req.nextUrl.searchParams.get("userId");
      if (!userId) {
        return NextResponse.json(
          { message: "Vui lòng đăng nhập để xóa đánh giá!" },
          { status: 401 }
        );
      }

      await reviewService.deleteReview(reviewId, userId);
      return NextResponse.json(
        { message: "Đã xóa đánh giá thành công!" },
        { status: 200 }
      );
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "";

      if (message === "REVIEW_NOT_FOUND") {
        return NextResponse.json(
          { message: "Không tìm thấy đánh giá cần xóa!" },
          { status: 404 }
        );
      }
      if (message === "FORBIDDEN") {
        return NextResponse.json(
          { message: "Bạn không có quyền xóa đánh giá của người khác!" },
          { status: 403 }
        );
      }

      console.error("Lỗi Controller Xóa Đánh giá:", error);
      return NextResponse.json(
        { message: "Không thể xóa đánh giá lúc này!" },
        { status: 500 }
      );
    }
  },
};
