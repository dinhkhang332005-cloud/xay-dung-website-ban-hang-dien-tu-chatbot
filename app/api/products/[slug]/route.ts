import { ProductController } from "@/controllers/product.controller";
import { NextRequest } from "next/server";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  return ProductController.getProductDetail(slug);
}