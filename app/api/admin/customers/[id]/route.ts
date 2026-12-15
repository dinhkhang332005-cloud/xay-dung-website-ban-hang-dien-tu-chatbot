import { NextRequest } from "next/server";
import { CustomerController } from "@/controllers/customer.controller";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return CustomerController.updateCustomerStatus(req, id);
}
