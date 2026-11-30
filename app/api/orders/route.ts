import { NextRequest } from "next/server";
import { OrderController } from "@/controllers/order.controller";

// GET /api/orders?userId=... -> Lấy danh sách đơn hàng của người dùng
export async function GET(req: NextRequest) {
  return OrderController.getUserOrders(req);
}

// POST /api/orders -> Tạo đơn hàng mới từ giỏ hàng
export async function POST(req: NextRequest) {
  return OrderController.createOrder(req);
}
