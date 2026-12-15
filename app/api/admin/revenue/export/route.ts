import { NextRequest } from "next/server";
import { RevenueController } from "@/controllers/revenue.controller";

export async function GET(req: NextRequest) {
  return RevenueController.exportRevenueExcel(req);
}
