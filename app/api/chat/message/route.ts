import { NextRequest } from "next/server";
import { ChatController } from "@/controllers/chat.controller";

// POST /api/chat/message -> Khách hàng gửi tin nhắn & nhận phản hồi AI
export async function POST(req: NextRequest) {
  return ChatController.sendMessage(req);
}
