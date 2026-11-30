import { NextRequest } from "next/server";
import { ProductController } from "@/controllers/product.controller";

// PATCH /api/admin/products/[id] -> Sửa sản phẩm hoặc nhập thêm tồn kho
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return ProductController.updateProductByAdmin(req, id);
}
