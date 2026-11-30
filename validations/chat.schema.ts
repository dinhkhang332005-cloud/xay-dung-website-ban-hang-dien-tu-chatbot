import { z } from "zod";

// 1. Schema khi khách hàng gửi tin nhắn trong Chatbox
export const sendMessageSchema = z.object({
  sessionId: z.string().optional(),
  userId: z.string().optional(),
  content: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập nội dung tin nhắn!")
    .max(1000, "Tin nhắn tối đa 1000 ký tự"),
});

// 2. Schema khi khách hàng bấm "Gặp nhân viên tư vấn"
export const handoverSchema = z.object({
  sessionId: z.string().min(1, "Thiếu mã phiên trò chuyện!"),
  userId: z.string().optional(),
});

// 3. Schema khi ADMIN / SUPPORT trả lời hoặc đổi trạng thái phiên chat
export const supportActionSchema = z.object({
  supportUserId: z.string().min(1, "Vui lòng đăng nhập tài khoản CSKH / Admin!"),
  sessionId: z.string().min(1, "Thiếu mã phiên trò chuyện!"),
  action: z.enum(["REPLY", "CLOSE", "RETURN_TO_BOT"]).default("REPLY"),
  content: z.string().trim().max(1000, "Tin nhắn tối đa 1000 ký tự").optional(),
});

// 4. Schema ghi nhận hành vi khách hàng cho AI
export const logBehaviorSchema = z.object({
  userId: z.string().optional(),
  action: z.string().min(1, "Thiếu loại hành vi!").max(50),
  details: z.record(z.string(), z.unknown()).optional(),
});

export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type HandoverInput = z.infer<typeof handoverSchema>;
export type SupportActionInput = z.infer<typeof supportActionSchema>;
export type LogBehaviorInput = z.infer<typeof logBehaviorSchema>;
