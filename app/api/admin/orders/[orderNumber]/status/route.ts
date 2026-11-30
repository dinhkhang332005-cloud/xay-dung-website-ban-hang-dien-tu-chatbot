import { NextRequest } from "next/server";
import { OrderController } from "@/controllers/order.controller";

// PATCH /api/admin/orders/[orderNumber]/status -> Admin/Support cập nhật trạng thái đơn hàng
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ orderNumber: string }> }
) {
  const { orderNumber } = await params;
  return OrderController.updateOrderStatusByAdmin(req, orderNumber);
}
