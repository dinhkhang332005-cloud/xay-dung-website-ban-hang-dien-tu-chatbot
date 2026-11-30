import { NextRequest } from "next/server";
import { CartController } from "@/controllers/cart.controller";

// 1. PUT /api/cart/[itemId] -> Sửa số lượng của 1 món hàng
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ itemId: string }> }
) {
  const { itemId } = await params;
  return CartController.updateItemQuantity(req, itemId);
}

// 2. DELETE /api/cart/[itemId]?userId=... -> Xóa 1 món hàng khỏi giỏ
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ itemId: string }> }
) {
  const { itemId } = await params;
  return CartController.removeItem(req, itemId);
}