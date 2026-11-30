import { NextRequest } from "next/server";
import { OrderController } from "@/controllers/order.controller";

// POST /api/admin/payments/[orderNumber]/review -> Người kiểm tra Duyệt / Từ chối
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ orderNumber: string }> }
) {
  const { orderNumber } = await params;
  return OrderController.reviewPayment(req, orderNumber);
}
