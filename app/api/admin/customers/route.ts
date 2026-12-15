import { NextRequest } from "next/server";
import { CustomerController } from "@/controllers/customer.controller";

export async function GET(req: NextRequest) {
  return CustomerController.getCustomers(req);
}
