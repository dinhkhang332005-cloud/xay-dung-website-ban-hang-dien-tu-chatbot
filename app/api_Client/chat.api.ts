import { axiosClient } from "@/lib/axios";

export type ChatSessionStatus =
  | "BOT_ACTIVE"
  | "HANDOVER_PENDING"
  | "SUPPORT_ACTIVE"
  | "CLOSED";

export type ChatSender = "USER" | "AI" | "SUPPORT_AGENT";

export interface ChatMessageData {
  id: string;
  sessionId: string;
  sender: ChatSender;
  content: string;
  createdAt: string;
}

export interface ChatSessionData {
  id: string;
  userId?: string | null;
  status: ChatSessionStatus;
  assignedSupportId?: string | null;
  user?: {
    id: string;
    name?: string | null;
    email: string;
  } | null;
  messages: ChatMessageData[];
  createdAt: string;
  updatedAt: string;
}

export const chatApi = {
  // Lấy hoặc tạo phiên chat: GET /api/chat/session
  getSession: async (
    sessionId?: string,
    userId?: string
  ): Promise<{ session: ChatSessionData }> => {
    return await axiosClient.get("/api/chat/session", {
      params: {
        sessionId: sessionId || undefined,
        userId: userId || undefined,
      },
    });
  },

  // Gửi tin nhắn tới AI / CSKH: POST /api/chat/message
  sendMessage: async (data: {
    sessionId?: string;
    userId?: string;
    content: string;
  }): Promise<{ session: ChatSessionData }> => {
    return await axiosClient.post("/api/chat/message", data, {
      timeout: 30000,
    });
  },

  // Yêu cầu gặp nhân viên tư vấn: POST /api/chat/handover
  requestHandover: async (data: {
    sessionId: string;
    userId?: string;
  }): Promise<{ session: ChatSessionData }> => {
    return await axiosClient.post("/api/chat/handover", data);
  },

  // Admin / Support lấy danh sách hội thoại: GET /api/admin/chat
  getAdminSessions: async (
    supportUserId: string
  ): Promise<{ sessions: ChatSessionData[] }> => {
    return await axiosClient.get("/api/admin/chat", {
      params: { supportUserId },
    });
  },

  // Admin / Support gửi trả lời hoặc đổi trạng thái: POST /api/admin/chat
  sendSupportAction: async (data: {
    supportUserId: string;
    sessionId: string;
    action: "REPLY" | "CLOSE" | "RETURN_TO_BOT";
    content?: string;
  }): Promise<{ session: ChatSessionData }> => {
    return await axiosClient.post("/api/admin/chat", data);
  },

  // Ghi nhận hành vi xem/tìm kiếm sản phẩm: POST /api/behaviors
  logBehavior: async (data: {
    userId?: string;
    action: string;
    details?: Record<string, unknown>;
  }): Promise<void> => {
    await axiosClient.post("/api/behaviors", data);
  },
};
