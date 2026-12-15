import { NextRequest } from "next/server";
import { StaffController } from "@/controllers/staff.controller";

export async function GET(req: NextRequest) {
  return StaffController.getPermissions(req);
}

export async function PUT(req: NextRequest) {
  return StaffController.updateRolePermissions(req);
}
