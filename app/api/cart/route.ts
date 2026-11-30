import { NextRequest } from "next/server";
import { CartController } from "@/controllers/cart.controller";

// 1. GET /api/cart?userId=... -> Xem giỏ hàng
export async function GET(req: NextRequest) {
  return CartController.getCart(req);
}

// 2. POST /api/cart -> Thêm sản phẩm vào giỏ
export async function POST(req: NextRequest) {
  return CartController.addToCart(req);
}

// 3. DELETE /api/cart?userId=... -> Xóa sạch giỏ hàng
export async function DELETE(req: NextRequest) {
  return CartController.clearCart(req);
}