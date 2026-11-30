import prisma from "@/lib/prisma";
import { CreateReviewInput } from "@/validations/review.schema";

export class ReviewService {
  // 1. Tạo đánh giá mới cho sản phẩm
  async createReview(input: CreateReviewInput) {
    const { userId, productId, rating, comment } = input;

    const [user, product] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId }, select: { id: true } }),
      prisma.product.findUnique({
        where: { id: productId },
        select: { id: true, isActive: true },
      }),
    ]);

    if (!user) {
      throw new Error("USER_NOT_FOUND");
    }

    if (!product || !product.isActive) {
      throw new Error("PRODUCT_NOT_FOUND");
    }

    // Chống spam: mỗi người dùng chỉ được đánh giá 1 lần cho mỗi sản phẩm
    const existingReview = await prisma.review.findFirst({
      where: { userId, productId },
      select: { id: true },
    });

    if (existingReview) {
      throw new Error("ALREADY_REVIEWED");
    }

    return await prisma.review.create({
      data: {
        userId,
        productId,
        rating,
        comment: comment?.trim() || null,
      },
      include: {
        user: {
          select: { id: true, name: true },
        },
      },
    });
  }

  // 2. Xóa đánh giá (chỉ chính chủ hoặc ADMIN)
  async deleteReview(reviewId: string, userId: string) {
    const [review, user] = await Promise.all([
      prisma.review.findUnique({ where: { id: reviewId } }),
      prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, role: true },
      }),
    ]);

    if (!review) {
      throw new Error("REVIEW_NOT_FOUND");
    }

    if (!user || (review.userId !== user.id && user.role !== "ADMIN")) {
      throw new Error("FORBIDDEN");
    }

    await prisma.review.delete({ where: { id: reviewId } });
    return { id: reviewId };
  }
}

export const reviewService = new ReviewService();
