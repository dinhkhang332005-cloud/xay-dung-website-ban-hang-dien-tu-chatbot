import { NextRequest } from "next/server";
import { ProductController } from "@/controllers/product.controller";

// POST /api/admin/products/upload -> Admin tải ảnh sản phẩm từ máy lên
export async function POST(req: NextRequest) {
  return ProductController.uploadProductImage(req);
}
