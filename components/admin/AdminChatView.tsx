"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuthStore } from "@/stores/auth.store";
import { ChatSessionData, ChatSessionStatus, chatApi } from "@/app/api_Client/chat.api";
import {
  Bot,
  Headphones,
  Loader2,
  MessageSquare,
  RefreshCw,
  Send,
  ShieldAlert,
  User as UserIcon,
  XCircle,
} from "lucide-react";

const STATUS_META: Record<ChatSessionStatus, { label: string; className: string }> = {
  BOT_ACTIVE: {
    label: "AI đang trực",
    className: "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300",
  },
  HANDOVER_PENDING: {
    label: "Chờ nhân viên",
    className: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  },
  SUPPORT_ACTIVE: {
    label: "Đang hỗ trợ",
    className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
  },
  CLOSED: {
    label: "Đã đóng",
    className: "bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400",
  },
};

const AdminChatView = () => {
  const { user, isHydrated } = useAuthStore();
  const [sessions, setSessions] = useState<ChatSessionData[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const isSupport = user && (user.role === "ADMIN" || user.role === "SUPPORT");

  const fetchSessions = useCallback(
    async (silent = false) => {
      if (!user || !isSupport) {
        setIsLoading(false);
        return;
      }

      try {
        if (!silent) setIsLoading(true);
        setErrorMessage("");
        const res = await chatApi.getAdminSessions(user.id);
        const list = res.sessions || [];
        setSessions(list);
        setSelectedSessionId((prev) => prev || list[0]?.id || null);
      } catch (err: any) {
        setErrorMessage(
          err.response?.data?.message || "Không thể tải danh sách hội thoại!"
        );
      } finally {
        if (!silent) setIsLoading(false);
      }
    },
    [user, isSupport]
  );

  useEffect(() => {
    if (!isHydrated) return;
    fetchSessions(false);
  }, [isHydrated, fetchSessions]);

  // Tự động làm mới danh sách & tin nhắn mới từ khách hàng mỗi 4 giây
  useEffect(() => {
    if (!isSupport) return;
    const timer = setInterval(() => {
      fetchSessions(true);
    }, 4000);
    return () => clearInterval(timer);
  }, [isSupport, fetchSessions]);

  const selectedSession = sessions.find((s) => s.id === selectedSessionId) || null;

  const handleAction = async (
    action: "REPLY" | "CLOSE" | "RETURN_TO_BOT",
    e?: React.FormEvent
  ) => {
    if (e) e.preventDefault();
    if (!user || !selectedSession) return;
    if (action === "REPLY" && !replyText.trim()) return;

    setIsSending(true);
    try {
      const res = await chatApi.sendSupportAction({
        supportUserId: user.id,
        sessionId: selectedSession.id,
        action,
        content: action === "REPLY" ? replyText.trim() : undefined,
      });

      setSessions((prev) =>
        prev.map((s) => (s.id === selectedSession.id ? res.session : s))
      );
      if (action === "REPLY") setReplyText("");
    } catch (err: any) {
      alert(err.response?.data?.message || "Thao tác thất bại!");
    } finally {
      setIsSending(false);
    }
  };

  if (!isHydrated || isLoading) {
    return (
      <div className="flex justify-center items-center py-32 text-zinc-500 text-sm">
        <Loader2 className="animate-spin mr-2" size={20} /> Đang tải tổng đài CSKH...
      </div>
    );
  }

  if (!isSupport) {
    return (
      <div className="max-w-xl mx-auto my-20 px-4 text-center">
        <div className="p-8 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-red-50 dark:bg-red-950/50 text-red-600 flex items-center justify-center">
            <ShieldAlert size={32} />
          </div>
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
            Khu vực Tổng đài CSKH
          </h2>
          <p className="mt-2 text-sm text-zinc-500">
            Vui lòng đăng nhập tài khoản <strong>ADMIN</strong> hoặc <strong>SUPPORT</strong> để hỗ trợ khách hàng.
          </p>
          <div className="mt-6">
            <Link
              href="/login"
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition"
            >
              Đăng nhập ngay
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const pendingCount = sessions.filter((s) => s.status === "HANDOVER_PENDING").length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Headphones className="text-blue-600" size={24} />
            <span>Tổng đài Chăm sóc Khách hàng</span>
            {pendingCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500 text-white text-xs font-bold">
                {pendingCount} đang chờ
              </span>
            )}
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Theo dõi hội thoại AI và tiếp nhận hỗ trợ trực tiếp khi khách yêu cầu.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchSessions(false)}
          className="self-start sm:self-auto px-4 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 text-sm font-semibold flex items-center gap-2 cursor-pointer"
        >
          <RefreshCw size={15} /> Làm mới
        </button>
      </div>

      {errorMessage && (
        <div className="mb-4 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-600 text-sm">
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[620px]">
        {/* Cột trái: Danh sách phiên chat */}
        <div className="lg:col-span-4 bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 overflow-hidden flex flex-col">
          <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 font-bold text-sm text-zinc-800 dark:text-zinc-200">
            Danh sách hội thoại ({sessions.length})
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800">
            {sessions.length === 0 ? (
              <div className="p-8 text-center text-sm text-zinc-400">
                Chưa có cuộc trò chuyện nào.
              </div>
            ) : (
              sessions.map((s) => {
                const meta = STATUS_META[s.status];
                const lastMsg = s.messages[s.messages.length - 1];
                const isSelected = s.id === selectedSessionId;

                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedSessionId(s.id)}
                    className={`w-full text-left p-4 transition cursor-pointer ${
                      isSelected
                        ? "bg-blue-50/70 dark:bg-blue-950/30"
                        : "hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-bold text-sm text-zinc-900 dark:text-zinc-100 truncate">
                        {s.user?.name || s.user?.email || `Khách #${s.id.slice(-5)}`}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${meta.className}`}>
                        {meta.label}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-500 truncate">
                      {lastMsg ? lastMsg.content : "Chưa có tin nhắn"}
                    </p>
                    <p className="text-[10px] text-zinc-400 mt-1">
                      {new Date(s.updatedAt).toLocaleString("vi-VN")}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Cột phải: Nội dung chi tiết cuộc trò chuyện */}
        <div className="lg:col-span-8 bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 overflow-hidden flex flex-col">
          {!selectedSession ? (
            <div className="flex-1 flex flex-col items-center justify-center text-zinc-400 text-sm gap-2">
              <MessageSquare size={32} />
              <span>Chọn một cuộc trò chuyện bên trái để xem chi tiết</span>
            </div>
          ) : (
            <>
              {/* Header khung chat */}
              <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
                    {selectedSession.user?.name ||
                      selectedSession.user?.email ||
                      `Khách vãng lai #${selectedSession.id.slice(-5)}`}
                  </p>
                  <p className="text-xs text-zinc-500">
                    Trạng thái: <strong>{STATUS_META[selectedSession.status].label}</strong>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {selectedSession.status !== "BOT_ACTIVE" && selectedSession.status !== "CLOSED" && (
                    <button
                      type="button"
                      disabled={isSending}
                      onClick={() => handleAction("RETURN_TO_BOT")}
                      className="px-3 py-1.5 rounded-xl border border-blue-300 text-blue-600 hover:bg-blue-50 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Bot size={14} /> Trả lại cho AI
                    </button>
                  )}
                  {selectedSession.status !== "CLOSED" && (
                    <button
                      type="button"
                      disabled={isSending}
                      onClick={() => handleAction("CLOSE")}
                      className="px-3 py-1.5 rounded-xl border border-zinc-300 text-zinc-600 hover:bg-zinc-100 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <XCircle size={14} /> Đóng phiên
                    </button>
                  )}
                </div>
              </div>

              {/* Lịch sử tin nhắn */}
              <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-zinc-50 dark:bg-zinc-950/60">
                {selectedSession.messages.map((msg) => {
                  const isStaff = msg.sender === "SUPPORT_AGENT";
                  const isCustomer = msg.sender === "USER";

                  return (
                    <div
                      key={msg.id}
                      className={`flex items-end gap-2 ${isStaff ? "justify-end" : "justify-start"}`}
                    >
                      {!isStaff && (
                        <div
                          className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-white ${
                            isCustomer ? "bg-zinc-600" : "bg-blue-600"
                          }`}
                        >
                          {isCustomer ? <UserIcon size={13} /> : <Bot size={14} />}
                        </div>
                      )}

                      <div
                        className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm whitespace-pre-line ${
                          isStaff
                            ? "bg-emerald-600 text-white rounded-br-sm"
                            : isCustomer
                            ? "bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 rounded-bl-sm"
                            : "bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 text-zinc-800 dark:text-zinc-200 rounded-bl-sm"
                        }`}
                      >
                        <p className="text-[10px] font-bold opacity-75 mb-0.5">
                          {isStaff ? "Nhân viên CSKH" : isCustomer ? "Khách hàng" : "Trợ lý AI"}
                        </p>
                        {msg.content}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Ô nhập trả lời */}
              <form
                onSubmit={(e) => handleAction("REPLY", e)}
                className="p-4 border-t border-zinc-200 dark:border-zinc-800 flex items-center gap-3"
              >
                <input
                  type="text"
                  disabled={selectedSession.status === "CLOSED" || isSending}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={
                    selectedSession.status === "CLOSED"
                      ? "Phiên trò chuyện đã đóng."
                      : "Nhập tin nhắn hỗ trợ khách hàng..."
                  }
                  className="flex-1 px-4 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={selectedSession.status === "CLOSED" || !replyText.trim() || isSending}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center gap-1.5 transition disabled:opacity-50 cursor-pointer"
                >
                  {isSending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                  <span>Gửi</span>
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminChatView;
