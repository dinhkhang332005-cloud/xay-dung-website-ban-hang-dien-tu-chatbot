import { NextRequest } from "next/server";
import { OrderController } from "@/controllers/order.controller";

// GET /api/admin/orders?adminId=...&status=... -> Lấy toàn bộ đơn hàng cho Admin/Support
export async function GET(req: NextRequest) {
  return OrderController.getAllOrdersForAdmin(req);
}
