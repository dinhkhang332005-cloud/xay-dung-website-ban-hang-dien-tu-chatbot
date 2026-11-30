import { NextRequest } from "next/server";
import { ProductController } from "@/controllers/product.controller";

// GET /api/admin/products/template -> Tải file Excel (.xlsx) mẫu (10 sản phẩm)
export async function GET(_req: NextRequest) {
  return ProductController.downloadProductTemplate();
}
