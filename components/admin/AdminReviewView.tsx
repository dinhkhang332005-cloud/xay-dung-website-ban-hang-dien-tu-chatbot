"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuthStore } from "@/stores/auth.store";
import { hasAdminPermission } from "@/lib/permissions";
import { ReviewItem, reviewApi } from "@/app/api_Client/review.api";
import {
  CheckCircle2,
  Loader2,
  MessageSquareText,
  RefreshCw,
  Search,
  ShieldAlert,
  Star,
  Trash2,
  XCircle,
} from "lucide-react";

function extractError(err: unknown, fallback: string): string {
  const axiosErr = err as { response?: { data?: { message?: string } } };
  return axiosErr?.response?.data?.message || fallback;
}

const AdminReviewView = () => {
  const { user, isHydrated } = useAuthStore();
  const canManageReviews = hasAdminPermission(user, "REVIEWS");

  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedRating, setSelectedRating] = useState<number | "ALL">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const fetchReviews = useCallback(async () => {
    if (!user || !canManageReviews) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      const res = await reviewApi.getAdminReviews(user.id);
      setReviews(res.reviews || []);
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        text: extractError(err, "Không thể tải danh sách đánh giá!"),
      });
    } finally {
      setIsLoading(false);
    }
  }, [user, canManageReviews]);

  useEffect(() => {
    if (!isHydrated) return;
    fetchReviews();
  }, [isHydrated, fetchReviews]);

  const filteredReviews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reviews.filter((rev) => {
      if (selectedRating !== "ALL" && rev.rating !== selectedRating) return false;
      if (!q) return true;
      return (
        (rev.comment || "").toLowerCase().includes(q) ||
        (rev.product?.name || "").toLowerCase().includes(q) ||
        (rev.user?.name || "").toLowerCase().includes(q) ||
        (rev.user?.email || "").toLowerCase().includes(q)
      );
    });
  }, [reviews, selectedRating, searchQuery]);

  const avgRating = useMemo(() => {
    if (reviews.length === 0) return "0.0";
    const total = reviews.reduce((sum, r) => sum + r.rating, 0);
    return (total / reviews.length).toFixed(1);
  }, [reviews]);

  const handleDelete = async (review: ReviewItem) => {
    if (!user) return;
    if (!window.confirm("Bạn chắc chắn muốn xóa đánh giá này?")) return;

    setBusyId(review.id);
    setFeedback(null);
    try {
      const res = await reviewApi.deleteReview(review.id, user.id);
      setReviews((prev) => prev.filter((r) => r.id !== review.id));
      setFeedback({ type: "success", text: res.message });
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        text: extractError(err, "Không thể xóa đánh giá!"),
      });
    } finally {
      setBusyId(null);
    }
  };

  if (!isHydrated || isLoading) {
    return (
      <div className="flex justify-center items-center py-32 text-zinc-500 text-sm">
        <Loader2 className="animate-spin mr-2" size={20} /> Đang tải danh sách đánh giá...
      </div>
    );
  }

  if (!canManageReviews) {
    return (
      <div className="max-w-xl mx-auto my-20 px-4 text-center">
        <div className="p-8 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-red-50 dark:bg-red-950/50 text-red-600 flex items-center justify-center">
            <ShieldAlert size={32} />
          </div>
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
            Bạn không có quyền Quản lý đánh giá
          </h2>
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
            Vui lòng đăng nhập tài khoản có quyền <strong>REVIEWS</strong>.
          </p>
          <div className="mt-6">
            <Link
              href="/login"
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition"
            >
              Đăng nhập lại
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-2.5">
            <MessageSquareText className="text-blue-600" size={28} />
            <span>Quản lý Đánh giá Sản phẩm</span>
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Tổng {reviews.length} đánh giá • Điểm trung bình toàn shop:{" "}
            <strong className="text-amber-500">{avgRating} ★</strong>
          </p>
        </div>

        <button
          type="button"
          onClick={fetchReviews}
          className="self-start px-4 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-sm font-semibold flex items-center gap-2 transition cursor-pointer"
        >
          <RefreshCw size={15} /> Làm mới
        </button>
      </div>

      {/* Bộ lọc số sao + Tìm kiếm */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div className="flex flex-wrap gap-2">
          {(["ALL", 5, 4, 3, 2, 1] as const).map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setSelectedRating(star)}
              className={`px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold transition cursor-pointer ${
                selectedRating === star
                  ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-sm"
                  : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800"
              }`}
            >
              {star === "ALL" ? `Tất cả (${reviews.length})` : `${star} ★`}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm sản phẩm, khách, nội dung..."
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
        </div>
      </div>

      {feedback && (
        <div
          className={`mb-6 p-4 rounded-2xl border text-sm flex items-center gap-2 ${
            feedback.type === "success"
              ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300"
              : "bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900 text-red-600 dark:text-red-400"
          }`}
        >
          {feedback.type === "success" ? <CheckCircle2 size={17} /> : <XCircle size={17} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {filteredReviews.length === 0 ? (
        <div className="p-14 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-center text-sm text-zinc-500">
          Chưa có đánh giá nào khớp bộ lọc hiện tại.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredReviews.map((rev) => {
            const isBusy = busyId === rev.id;
            return (
              <div
                key={rev.id}
                className="p-5 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="flex items-center gap-0.5 text-amber-500">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          size={14}
                          className={i < rev.rating ? "fill-amber-400 text-amber-400" : "text-zinc-300"}
                        />
                      ))}
                    </div>
                    <span className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
                      {rev.user?.name || rev.user?.email || "Khách hàng"}
                    </span>
                    {rev.user?.email && (
                      <span className="text-xs text-zinc-400">({rev.user.email})</span>
                    )}
                    <span className="text-xs text-zinc-400">
                      • {new Date(rev.createdAt).toLocaleString("vi-VN")}
                    </span>
                  </div>

                  {rev.product && (
                    <p className="text-xs text-zinc-500">
                      Sản phẩm:{" "}
                      <Link
                        href={`/products/${rev.product.slug}`}
                        className="font-semibold text-blue-600 hover:underline"
                      >
                        {rev.product.name}
                      </Link>
                    </p>
                  )}

                  <p className="text-sm text-zinc-700 dark:text-zinc-200 pt-1">
                    {rev.comment || <span className="italic text-zinc-400">(Không có bình luận chữ)</span>}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleDelete(rev)}
                  className="self-start px-3.5 py-2 rounded-xl border border-red-300 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <Trash2 size={14} /> Xóa
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AdminReviewView;
