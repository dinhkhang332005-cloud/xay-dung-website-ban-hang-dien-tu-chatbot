import { NextRequest } from "next/server";
import { OrderController } from "@/controllers/order.controller";

// GET /api/admin/payments?reviewerId=... -> Danh sách đơn cần kiểm tra biên lai
export async function GET(req: NextRequest) {
  return OrderController.getPaymentReviews(req);
}
