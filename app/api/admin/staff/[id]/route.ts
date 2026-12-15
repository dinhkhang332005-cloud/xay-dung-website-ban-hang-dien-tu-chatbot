import { NextRequest } from "next/server";
import { StaffController } from "@/controllers/staff.controller";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return StaffController.updateStaff(req, id);
}
