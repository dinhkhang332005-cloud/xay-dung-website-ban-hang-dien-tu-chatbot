import { NextRequest } from "next/server";
import { OrderController } from "@/controllers/order.controller";

// POST /api/orders/[orderNumber]/cancel -> Khách hàng hủy đơn hàng
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ orderNumber: string }> }
) {
  const { orderNumber } = await params;
  return OrderController.cancelOrder(req, orderNumber);
}
