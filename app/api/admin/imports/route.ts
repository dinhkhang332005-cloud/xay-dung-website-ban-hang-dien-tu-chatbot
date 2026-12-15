import { NextRequest } from "next/server";
import { ImportController } from "@/controllers/import.controller";

export async function GET(req: NextRequest) {
  return ImportController.getImports(req);
}

export async function POST(req: NextRequest) {
  return ImportController.createImport(req);
}
