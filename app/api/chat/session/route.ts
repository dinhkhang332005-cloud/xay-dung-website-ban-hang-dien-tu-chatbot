import { NextRequest } from "next/server";
import { ChatController } from "@/controllers/chat.controller";

// GET /api/chat/session?sessionId=...&userId=...
export async function GET(req: NextRequest) {
  return ChatController.getSession(req);
}
