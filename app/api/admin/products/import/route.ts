import { NextRequest } from "next/server";
import { ProductController } from "@/controllers/product.controller";

// POST /api/admin/products/import -> Import hàng loạt sản phẩm từ file Excel (.xlsx)
export async function POST(req: NextRequest) {
  return ProductController.importProductsExcel(req);
}
