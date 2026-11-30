import { NextRequest } from "next/server";
import { ReviewController } from "@/controllers/review.controller";

// POST /api/reviews -> Gửi đánh giá sản phẩm mới
export async function POST(req: NextRequest) {
  return ReviewController.createReview(req);
}
