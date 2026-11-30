import { NextRequest } from "next/server";
import { ChatController } from "@/controllers/chat.controller";

// POST /api/chat/handover -> Chuyển phiên trò chuyện sang nhân viên CSKH
export async function POST(req: NextRequest) {
  return ChatController.requestHandover(req);
}
