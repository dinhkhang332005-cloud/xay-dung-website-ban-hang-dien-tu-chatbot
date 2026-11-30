import { NextRequest } from "next/server";
import { OrderController } from "@/controllers/order.controller";

// GET /api/orders/[orderNumber]?userId=... -> Xem chi tiết đơn hàng theo mã đơn
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ orderNumber: string }> }
) {
  const { orderNumber } = await params;
  return OrderController.getOrderByNumber(req, orderNumber);
}
