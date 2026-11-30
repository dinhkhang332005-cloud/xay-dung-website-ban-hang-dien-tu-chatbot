import { NextRequest } from "next/server";
import { ProductController } from "@/controllers/product.controller";

// GET /api/admin/products?adminId=... -> Lấy toàn bộ kho hàng
export async function GET(req: NextRequest) {
  return ProductController.getAdminProducts(req);
}

// POST /api/admin/products -> Thêm sản phẩm mới
export async function POST(req: NextRequest) {
  return ProductController.createProductByAdmin(req);
}
