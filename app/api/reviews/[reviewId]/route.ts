import { NextRequest } from "next/server";
import { ReviewController } from "@/controllers/review.controller";

// DELETE /api/reviews/[reviewId]?userId=... -> Xóa đánh giá
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ reviewId: string }> }
) {
  const { reviewId } = await params;
  return ReviewController.deleteReview(req, reviewId);
}
