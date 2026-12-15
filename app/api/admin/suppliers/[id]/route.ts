import { NextRequest } from "next/server";
import { SupplierController } from "@/controllers/supplier.controller";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return SupplierController.updateSupplier(req, id);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return SupplierController.deleteSupplier(req, id);
}
