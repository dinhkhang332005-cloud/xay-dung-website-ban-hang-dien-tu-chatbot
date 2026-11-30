import { NextRequest } from "next/server";
import { ChatController } from "@/controllers/chat.controller";

// POST /api/behaviors -> Ghi nhận hành vi xem/tìm kiếm sản phẩm
export async function POST(req: NextRequest) {
  return ChatController.logBehavior(req);
}
