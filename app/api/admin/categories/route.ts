import { NextRequest } from "next/server";
import { ProductController } from "@/controllers/product.controller";

export async function POST(req: NextRequest) {
  return ProductController.createCategoryByAdmin(req);
}
