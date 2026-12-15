import prisma from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { assertUserPermission } from "@/lib/server-permission";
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

  // 2. Xóa đánh giá (chính chủ hoặc người có quyền REVIEWS)
  async deleteReview(reviewId: string, userId: string) {
    const review = await prisma.review.findUnique({ where: { id: reviewId } });
    if (!review) {
      throw new Error("REVIEW_NOT_FOUND");
    }

    if (review.userId !== userId) {
      await assertUserPermission(userId, "REVIEWS");
    }

    await prisma.review.delete({ where: { id: reviewId } });
    return { id: reviewId };
  }

  // 3. Admin lấy toàn bộ đánh giá sản phẩm (lọc theo số sao hoặc từ khóa)
  async getAllReviewsForAdmin(
    actorId: string,
    options: { rating?: number; search?: string } = {}
  ) {
    await assertUserPermission(actorId, "REVIEWS");

    const where: Prisma.ReviewWhereInput = {
      ...(options.rating && options.rating >= 1 && options.rating <= 5
        ? { rating: options.rating }
        : {}),
      ...(options.search?.trim()
        ? {
            OR: [
              { comment: { contains: options.search.trim(), mode: "insensitive" } },
              {
                product: {
                  name: { contains: options.search.trim(), mode: "insensitive" },
                },
              },
              {
                user: {
                  name: { contains: options.search.trim(), mode: "insensitive" },
                },
              },
              {
                user: {
                  email: { contains: options.search.trim(), mode: "insensitive" },
                },
              },
            ],
          }
        : {}),
    };

    return await prisma.review.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        user: {
          select: { id: true, name: true, email: true },
        },
        product: {
          select: { id: true, name: true, slug: true, brand: true },
        },
      },
    });
  }
}

export const reviewService = new ReviewService();
