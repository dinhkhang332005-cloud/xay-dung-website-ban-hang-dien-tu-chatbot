import { NextRequest, NextResponse } from "next/server";
import { chatService } from "@/services/chat.service";
import {
  handoverSchema,
  logBehaviorSchema,
  sendMessageSchema,
  supportActionSchema,
} from "@/validations/chat.schema";

export const ChatController = {
  // 1. GET /api/chat/session?sessionId=...&userId=...
  getSession: async (req: NextRequest) => {
    try {
      const sessionId = req.nextUrl.searchParams.get("sessionId") || undefined;
      const userId = req.nextUrl.searchParams.get("userId") || undefined;

      const session = await chatService.getOrCreateSession(sessionId, userId);
      return NextResponse.json({ session }, { status: 200 });
    } catch (error) {
      console.error("Lỗi Controller Lấy Phiên Chat:", error);
      return NextResponse.json(
        { message: "Không thể khởi tạo phiên trò chuyện!" },
        { status: 500 }
      );
    }
  },

  // 2. POST /api/chat/message
  sendMessage: async (req: NextRequest) => {
    try {
      const body = await req.json();
      const validation = sendMessageSchema.safeParse(body);

      if (!validation.success) {
        return NextResponse.json(
          {
            message: "Nội dung tin nhắn không hợp lệ!",
            errors: validation.error.flatten().fieldErrors,
          },
          { status: 400 }
        );
      }

      const session = await chatService.sendMessage(validation.data);
      return NextResponse.json({ session }, { status: 200 });
    } catch (error) {
      console.error("Lỗi Controller Gửi Tin Nhắn:", error);
      return NextResponse.json(
        { message: "Trợ lý AI đang bận, vui lòng thử lại sau!" },
        { status: 500 }
      );
    }
  },

  // 3. POST /api/chat/handover
  requestHandover: async (req: NextRequest) => {
    try {
      const body = await req.json();
      const validation = handoverSchema.safeParse(body);

      if (!validation.success) {
        return NextResponse.json(
          {
            message: "Thiếu thông tin phiên trò chuyện!",
            errors: validation.error.flatten().fieldErrors,
          },
          { status: 400 }
        );
      }

      const session = await chatService.requestHandover(validation.data);
      return NextResponse.json({ session }, { status: 200 });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "";
      if (message === "SESSION_NOT_FOUND") {
        return NextResponse.json(
          { message: "Không tìm thấy phiên trò chuyện!" },
          { status: 404 }
        );
      }

      console.error("Lỗi Controller Chuyển Nhân Viên:", error);
      return NextResponse.json(
        { message: "Không thể chuyển cuộc trò chuyện lúc này!" },
        { status: 500 }
      );
    }
  },

  // 4. GET /api/admin/chat?supportUserId=...
  getAdminSessions: async (req: NextRequest) => {
    try {
      const supportUserId = req.nextUrl.searchParams.get("supportUserId");
      if (!supportUserId) {
        return NextResponse.json(
          { message: "Vui lòng đăng nhập tài khoản CSKH / Admin!" },
          { status: 401 }
        );
      }

      const sessions = await chatService.getAdminSessions(supportUserId);
      return NextResponse.json({ sessions }, { status: 200 });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "";
      if (message === "FORBIDDEN") {
        return NextResponse.json(
          { message: "Bạn không có quyền truy cập tổng đài CSKH!" },
          { status: 403 }
        );
      }

      console.error("Lỗi Controller Danh Sách Chat Admin:", error);
      return NextResponse.json(
        { message: "Không thể tải danh sách hội thoại!" },
        { status: 500 }
      );
    }
  },

  // 5. POST /api/admin/chat
  handleSupportAction: async (req: NextRequest) => {
    try {
      const body = await req.json();
      const validation = supportActionSchema.safeParse(body);

      if (!validation.success) {
        return NextResponse.json(
          {
            message: "Dữ liệu phản hồi không hợp lệ!",
            errors: validation.error.flatten().fieldErrors,
          },
          { status: 400 }
        );
      }

      const session = await chatService.handleSupportAction(validation.data);
      return NextResponse.json({ session }, { status: 200 });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "";

      if (message === "FORBIDDEN") {
        return NextResponse.json(
          { message: "Chỉ ADMIN hoặc SUPPORT mới có quyền trả lời tại đây!" },
          { status: 403 }
        );
      }
      if (message === "SESSION_NOT_FOUND") {
        return NextResponse.json(
          { message: "Không tìm thấy phiên trò chuyện!" },
          { status: 404 }
        );
      }
      if (message === "EMPTY_REPLY") {
        return NextResponse.json(
          { message: "Vui lòng nhập nội dung trả lời cho khách hàng!" },
          { status: 400 }
        );
      }

      console.error("Lỗi Controller Phản Hồi CSKH:", error);
      return NextResponse.json(
        { message: "Không thể gửi phản hồi lúc này!" },
        { status: 500 }
      );
    }
  },

  // 6. POST /api/behaviors
  logBehavior: async (req: NextRequest) => {
    try {
      const body = await req.json();
      const validation = logBehaviorSchema.safeParse(body);

      if (!validation.success) {
        return NextResponse.json(
          { message: "Dữ liệu hành vi không hợp lệ!" },
          { status: 400 }
        );
      }

      const log = await chatService.logBehavior(validation.data);
      return NextResponse.json({ log }, { status: 201 });
    } catch (error) {
      console.error("Lỗi Controller Lưu Hành Vi:", error);
      return NextResponse.json(
        { message: "Không thể ghi nhận hành vi!" },
        { status: 500 }
      );
    }
  },
};
