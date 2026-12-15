import { NextRequest } from "next/server";
import { ImportController } from "@/controllers/import.controller";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return ImportController.getImportDetail(req, id);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return ImportController.updateImport(req, id);
}
