import { NextRequest } from "next/server";
import { SupplierController } from "@/controllers/supplier.controller";

export async function GET(req: NextRequest) {
  return SupplierController.getSuppliers(req);
}

export async function POST(req: NextRequest) {
  return SupplierController.createSupplier(req);
}
