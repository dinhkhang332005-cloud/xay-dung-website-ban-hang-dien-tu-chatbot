import { ProductController } from "@/controllers/product.controller";

export async function GET() {
  return ProductController.getCategories();
}