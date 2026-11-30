import { NextRequest } from "next/server";
import { OrderController } from "@/controllers/order.controller";

// POST /api/orders/[orderNumber]/receipt -> Khách nạp ảnh biên lai chuyển khoản
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ orderNumber: string }> }
) {
  const { orderNumber } = await params;
  return OrderController.submitReceipt(req, orderNumber);
}
