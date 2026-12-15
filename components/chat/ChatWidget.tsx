"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useAuthStore } from "@/stores/auth.store";
import { ChatSessionData, chatApi } from "@/app/api_Client/chat.api";
import {
  Bot,
  Headphones,
  Loader2,
  MessageCircle,
  Send,
  Sparkles,
  User as UserIcon,
  X,
} from "lucide-react";

const CHAT_SESSION_KEY = "electro_chat_session_id";

const QUICK_PROMPTS = [
  "Laptop gaming dưới 40 triệu",
  "Điện thoại chụp ảnh đẹp",
  "Chính sách bảo hành & VietQR",
];

// Render an toàn các link sản phẩm [Tên](/products/slug) và chữ đậm **text** trong tin nhắn
function renderFormattedContent(content: string) {
  const tokenRegex = /(\[[^\]]+\]\(\/products\/[a-zA-Z0-9_-]+\)|\*\*[^*]+\*\*)/g;
  const parts = content.split(tokenRegex);

  return parts.map((part, idx) => {
    const linkMatch = part.match(/^\[([^\]]+)\]\((\/products\/[a-zA-Z0-9_-]+)\)$/);
    if (linkMatch) {
      return (
        <Link
          key={idx}
          href={linkMatch[2]}
          className="font-semibold text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:text-blue-700"
        >
          {linkMatch[1]}
        </Link>
      );
    }

    const boldMatch = part.match(/^\*\*([^*]+)\*\*$/);
    if (boldMatch) {
      return (
        <strong key={idx} className="font-bold">
          {boldMatch[1]}
        </strong>
      );
    }

    return <span key={idx}>{part}</span>;
  });
}

const ChatWidget = () => {
  const { user } = useAuthStore();
  const [isOpen, setIsOpen] = useState(false);
  const [session, setSession] = useState<ChatSessionData | null>(null);
  const [input, setInput] = useState("");
  const [isLoadingSession, setIsLoadingSession] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isHandingOver, setIsHandingOver] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Tải phiên chat khi mở widget
  useEffect(() => {
    if (!isOpen || session) return;
    let cancelled = false;

    const initSession = async () => {
      try {
        const storedSessionId =
          typeof window !== "undefined"
            ? localStorage.getItem(CHAT_SESSION_KEY) || undefined
            : undefined;

        const res = await chatApi.getSession(storedSessionId, user?.id);
        if (cancelled) return;

        setSession(res.session);
        if (typeof window !== "undefined" && res.session?.id) {
          localStorage.setItem(CHAT_SESSION_KEY, res.session.id);
        }
      } catch (error) {
        console.error("Lỗi tải phiên chat:", error);
      } finally {
        if (!cancelled) {
          setIsLoadingSession(false);
        }
      }
    };

    void initSession();
    return () => {
      cancelled = true;
    };
  }, [isOpen, session, user?.id]);

  // Tự cuộn xuống tin nhắn mới nhất
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [isOpen, session?.messages?.length]);

  // Conditional Short-Polling: Chỉ kiểm tra tin nhắn mới mỗi 3s khi đang chờ/chat với Nhân viên
  useEffect(() => {
    if (
      !isOpen ||
      !session ||
      (session.status !== "HANDOVER_PENDING" && session.status !== "SUPPORT_ACTIVE")
    ) {
      return;
    }

    const timer = setInterval(async () => {
      try {
        const res = await chatApi.getSession(session.id, user?.id);
        setSession(res.session);
      } catch {
        // Bỏ qua lỗi tạm thời khi polling
      }
    }, 3000);

    return () => clearInterval(timer);
  }, [isOpen, session, user?.id]);

  const handleSend = async (customText?: string) => {
    const text = (customText ?? input).trim();
    if (!text || isSending) return;

    if (!customText) setInput("");
    setErrorMessage(null);
    setIsSending(true);

    try {
      const res = await chatApi.sendMessage({
        sessionId: session?.id,
        userId: user?.id,
        content: text,
      });

      setSession(res.session);
      if (typeof window !== "undefined" && res.session?.id) {
        localStorage.setItem(CHAT_SESSION_KEY, res.session.id);
      }
    } catch (error: unknown) {
      console.error("Lỗi gửi tin nhắn:", error);
      if (!customText) setInput(text);

      const err = error as {
        code?: string;
        response?: { data?: { error?: string } };
      };
      if (err?.code === "ECONNABORTED") {
        setErrorMessage("Trợ lý AI phản hồi quá lâu (hết thời gian chờ). Vui lòng thử gửi lại nhé!");
      } else {
        setErrorMessage(
          err?.response?.data?.error ||
            "Không thể gửi tin nhắn lúc này. Vui lòng kiểm tra kết nối và thử lại."
        );
      }
    } finally {
      setIsSending(false);
    }
  };

  const handleHandover = async () => {
    if (!session || isHandingOver) return;
    setIsHandingOver(true);

    try {
      const res = await chatApi.requestHandover({
        sessionId: session.id,
        userId: user?.id,
      });
      setSession(res.session);
    } catch (error) {
      console.error("Lỗi chuyển nhân viên:", error);
    } finally {
      setIsHandingOver(false);
    }
  };

  const statusBadgeText =
    session?.status === "SUPPORT_ACTIVE"
      ? "Nhân viên CSKH đang hỗ trợ"
      : session?.status === "HANDOVER_PENDING"
      ? "Đang chờ nhân viên tiếp nhận..."
      : session?.status === "CLOSED"
      ? "Phiên hỗ trợ đã kết thúc"
      : "Trợ lý AI ElectroStore • Trực tuyến";

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {/* Cửa sổ Chatbox */}
      {isOpen && (
        <div className="mb-3 w-[calc(100vw-2rem)] sm:w-[390px] h-[540px] max-h-[82vh] rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200">
          {/* Header Chatbox */}
          <div className="px-4 py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
                {session?.status === "SUPPORT_ACTIVE" ? <Headphones size={18} /> : <Bot size={19} />}
              </div>
              <div className="min-w-0">
                <p className="font-bold text-sm truncate">Tư vấn ElectroStore</p>
                <p className="text-[11px] text-blue-100 truncate">{statusBadgeText}</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {session?.status === "BOT_ACTIVE" && (
                <button
                  type="button"
                  disabled={isHandingOver}
                  onClick={handleHandover}
                  title="Chuyển gặp nhân viên tư vấn thật"
                  className="px-2.5 py-1 rounded-full bg-white/15 hover:bg-white/25 text-[11px] font-semibold flex items-center gap-1 transition cursor-pointer disabled:opacity-60"
                >
                  <Headphones size={12} />
                  <span>Gặp nhân viên</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-full hover:bg-white/15 transition cursor-pointer"
                title="Thu gọn"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Nội dung tin nhắn */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-zinc-50 dark:bg-zinc-950/60">
            {isLoadingSession ? (
              <div className="flex justify-center items-center h-full text-zinc-400 text-xs">
                <Loader2 size={16} className="animate-spin mr-2" /> Đang kết nối trợ lý...
              </div>
            ) : (
              <>
                {session?.messages.map((msg) => {
                  const isUser = msg.sender === "USER";
                  const isAgent = msg.sender === "SUPPORT_AGENT";

                  return (
                    <div
                      key={msg.id}
                      className={`flex items-end gap-2 ${isUser ? "justify-end" : "justify-start"}`}
                    >
                      {!isUser && (
                        <div
                          className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-white ${
                            isAgent ? "bg-emerald-600" : "bg-blue-600"
                          }`}
                          title={isAgent ? "Nhân viên CSKH" : "Trợ lý AI"}
                        >
                          {isAgent ? <Headphones size={13} /> : <Bot size={14} />}
                        </div>
                      )}

                      <div
                        className={`max-w-[80%] px-3.5 py-2.5 rounded-2xl text-[13px] leading-relaxed whitespace-pre-line shadow-xs ${
                          isUser
                            ? "bg-blue-600 text-white rounded-br-sm"
                            : isAgent
                            ? "bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-zinc-800 dark:text-zinc-100 rounded-bl-sm"
                            : "bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-100 rounded-bl-sm"
                        }`}
                      >
                        {isAgent && (
                          <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 mb-0.5">
                            Nhân viên hỗ trợ
                          </p>
                        )}
                        {isUser ? msg.content : renderFormattedContent(msg.content)}
                      </div>

                      {isUser && (
                        <div className="w-7 h-7 rounded-full bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 flex items-center justify-center shrink-0">
                          <UserIcon size={13} />
                        </div>
                      )}
                    </div>
                  );
                })}

                {isSending && (
                  <div className="flex items-center gap-2 text-xs text-zinc-400">
                    <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center">
                      <Bot size={14} />
                    </div>
                    <span className="px-3 py-2 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center gap-1.5">
                      <Loader2 size={12} className="animate-spin" /> Đang suy nghĩ...
                    </span>
                  </div>
                )}

                {/* Gợi ý nhanh khi mới mở */}
                {session && session.messages.length <= 2 && session.status === "BOT_ACTIVE" && (
                  <div className="pt-2 flex flex-wrap gap-1.5">
                    {QUICK_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => handleSend(prompt)}
                        className="text-[11px] font-medium px-3 py-1.5 rounded-full bg-white dark:bg-zinc-900 border border-blue-200 dark:border-blue-900 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition flex items-center gap-1 cursor-pointer"
                      >
                        <Sparkles size={11} />
                        <span>{prompt}</span>
                      </button>
                    ))}
                  </div>
                )}

                <div ref={messagesEndRef} />
              </>
            )}
          </div>

          {/* Thông báo lỗi khi gửi tin nhắn */}
          {errorMessage && (
            <div className="px-3.5 py-2 bg-red-50 dark:bg-red-950/50 border-t border-red-200 dark:border-red-900 text-xs text-red-600 dark:text-red-400 flex items-center justify-between gap-2 shrink-0">
              <span>{errorMessage}</span>
              <button
                type="button"
                onClick={() => setErrorMessage(null)}
                className="font-semibold hover:underline shrink-0 cursor-pointer"
              >
                Đóng
              </button>
            </div>
          )}

          {/* Ô nhập tin nhắn */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-3 bg-white dark:bg-zinc-900 border-t border-zinc-200 dark:border-zinc-800 flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                session?.status === "HANDOVER_PENDING"
                  ? "Nhắn thêm cho nhân viên CSKH..."
                  : "Hỏi cấu hình, tầm giá, bảo hành..."
              }
              className="flex-1 px-3.5 py-2 rounded-full bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              disabled={!input.trim() || isSending}
              className="p-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white transition disabled:opacity-50 cursor-pointer shrink-0"
              title="Gửi tin nhắn"
            >
              <Send size={16} />
            </button>
          </form>
        </div>
      )}

      {/* Nút bong bóng mở Chatbox */}
      <button
        type="button"
        onClick={() => {
          if (!isOpen && !session) {
            setIsLoadingSession(true);
          }
          setIsOpen((prev) => !prev);
        }}
        className="ml-auto flex items-center gap-2 px-4 py-3.5 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-95 text-white shadow-xl shadow-blue-600/30 transition-transform hover:scale-105 cursor-pointer"
        title="Mở Trợ lý AI ElectroStore"
      >
        {isOpen ? <X size={22} /> : <MessageCircle size={22} />}
        {!isOpen && <span className="text-sm font-bold hidden sm:inline">Tư vấn AI</span>}
      </button>
    </div>
  );
};

export default ChatWidget;
