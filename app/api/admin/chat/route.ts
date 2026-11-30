import { NextRequest } from "next/server";
import { ChatController } from "@/controllers/chat.controller";

// GET /api/admin/chat?supportUserId=... -> Lấy danh sách phiên chat cho CSKH
export async function GET(req: NextRequest) {
  return ChatController.getAdminSessions(req);
}

// POST /api/admin/chat -> Nhân viên gửi tin nhắn hoặc đóng phiên
export async function POST(req: NextRequest) {
  return ChatController.handleSupportAction(req);
}
