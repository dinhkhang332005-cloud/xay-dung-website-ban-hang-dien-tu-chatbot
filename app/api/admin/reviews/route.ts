import { NextRequest } from "next/server";
import { ReviewController } from "@/controllers/review.controller";

export async function GET(req: NextRequest) {
  return ReviewController.getAllReviewsForAdmin(req);
}
