import { NextRequest } from "next/server";
import { ProductController } from "@/controllers/product.controller";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return ProductController.updateCategoryByAdmin(req, id);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return ProductController.deleteCategoryByAdmin(req, id);
}
