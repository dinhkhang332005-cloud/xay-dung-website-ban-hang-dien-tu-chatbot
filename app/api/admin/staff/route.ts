import { NextRequest } from "next/server";
import { StaffController } from "@/controllers/staff.controller";

export async function GET(req: NextRequest) {
  return StaffController.getStaffList(req);
}

export async function POST(req: NextRequest) {
  return StaffController.createStaff(req);
}
