"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuthStore } from "@/stores/auth.store";
import { OrderData, orderApi } from "@/app/api_Client/order.api";
import { formatPrice } from "@/lib/utils";
import {
  CheckCircle2,
  Clock,
  Eye,
  Loader2,
  RefreshCw,
  ShieldAlert,
  X,
  XCircle,
} from "lucide-react";

type FilterTab = "PENDING_REVIEW" | "APPROVED" | "REJECTED" | "ALL";

const PaymentReviewView = () => {
  const { user, isHydrated } = useAuthStore();

  const [orders, setOrders] = useState<OrderData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [activeTab, setActiveTab] = useState<FilterTab>("PENDING_REVIEW");

  // Modal phóng to ảnh biên lai
  const [zoomedImageUrl, setZoomedImageUrl] = useState<string | null>(null);

  // State xử lý Duyệt / Từ chối từng đơn
  const [processingOrderNumber, setProcessingOrderNumber] = useState<string | null>(null);
  const [rejectingOrderNumber, setRejectingOrderNumber] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const isReviewer = user && (user.role === "ADMIN" || user.role === "SUPPORT");

  const fetchReviews = useCallback(async () => {
    if (!user || !isReviewer) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setErrorMessage("");
      const res = await orderApi.getPaymentReviews(user.id);
      setOrders(res.orders || []);
    } catch (err: any) {
      setErrorMessage(
        err.response?.data?.message || "Không thể tải danh sách kiểm duyệt thanh toán!"
      );
    } finally {
      setIsLoading(false);
    }
  }, [user, isReviewer]);

  useEffect(() => {
    if (!isHydrated) return;
    fetchReviews();
  }, [isHydrated, fetchReviews]);

  const handleReviewAction = async (
    orderNumber: string,
    action: "APPROVE" | "REJECT"
  ) => {
    if (!user) return;
    setProcessingOrderNumber(orderNumber);

    try {
      const res = await orderApi.reviewPayment(orderNumber, {
        reviewerId: user.id,
        action,
        rejectReason: action === "REJECT" ? rejectReason : undefined,
      });

      setOrders((prev) =>
        prev.map((o) => (o.orderNumber === orderNumber ? res.order : o))
      );
      setRejectingOrderNumber(null);
      setRejectReason("");
    } catch (err: any) {
      alert(err.response?.data?.message || "Thao tác kiểm duyệt thất bại!");
    } finally {
      setProcessingOrderNumber(null);
    }
  };

  if (!isHydrated || isLoading) {
    return (
      <div className="flex justify-center items-center py-32 text-zinc-500 text-sm">
        <Loader2 className="animate-spin mr-2" size={20} /> Đang tải danh sách kiểm duyệt...
      </div>
    );
  }

  if (!isReviewer) {
    return (
      <div className="max-w-xl mx-auto my-20 px-4 text-center">
        <div className="p-8 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-red-50 dark:bg-red-950/50 text-red-600 flex items-center justify-center">
            <ShieldAlert size={32} />
          </div>
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
            Khu vực dành riêng cho Người kiểm tra
          </h2>
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
            Vui lòng đăng nhập bằng tài khoản <strong>ADMIN</strong> (VD:{" "}
            <code>admin@electrostore.com</code>) hoặc <strong>SUPPORT</strong> để duyệt biên lai thanh toán.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/login"
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition"
            >
              Đăng nhập tài khoản kiểm tra
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const filteredOrders = orders.filter((order) => {
    const status = order.payment?.metadata?.reviewStatus;
    if (activeTab === "ALL") return true;
    if (activeTab === "PENDING_REVIEW") return status === "PENDING_REVIEW";
    if (activeTab === "APPROVED") return order.payment?.status === "PAID";
    if (activeTab === "REJECTED") return status === "REJECTED";
    return true;
  });

  const pendingCount = orders.filter(
    (o) => o.payment?.metadata?.reviewStatus === "PENDING_REVIEW"
  ).length;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-100">
            Kiểm duyệt thanh toán QR
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Đối chiếu ảnh biên lai chuyển khoản của khách với số tiền và mã đơn hàng.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchReviews}
          className="self-start sm:self-auto px-4 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-sm font-semibold flex items-center gap-2 transition cursor-pointer"
        >
          <RefreshCw size={15} /> Làm mới
        </button>
      </div>

      {/* Bộ lọc trạng thái */}
      <div className="flex flex-wrap gap-2 mb-6">
        {[
          { key: "PENDING_REVIEW", label: `Chờ kiểm tra (${pendingCount})` },
          { key: "APPROVED", label: "Đã duyệt hợp lệ" },
          { key: "REJECTED", label: "Đã từ chối" },
          { key: "ALL", label: `Tất cả (${orders.length})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key as FilterTab)}
            className={`px-4 py-2 rounded-full text-sm font-semibold transition cursor-pointer ${
              activeTab === tab.key
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800 hover:border-blue-500"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {errorMessage && (
        <div className="mb-6 p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 text-red-600 text-sm">
          {errorMessage}
        </div>
      )}

      {/* Danh sách đơn */}
      {filteredOrders.length === 0 ? (
        <div className="p-12 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-center text-sm text-zinc-500">
          Không có đơn hàng nào trong mục này.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const meta = order.payment?.metadata;
            const receiptUrl = meta?.receiptUrl;
            const reviewStatus = meta?.reviewStatus;
            const isPaid = order.payment?.status === "PAID";
            const isProcessing = processingOrderNumber === order.orderNumber;

            return (
              <div
                key={order.id}
                className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
              >
                {/* Cột ảnh biên lai */}
                <div className="lg:col-span-3">
                  {receiptUrl ? (
                    <button
                      type="button"
                      onClick={() => setZoomedImageUrl(receiptUrl)}
                      className="group relative w-full h-44 rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-950 cursor-pointer"
                    >
                      <img
                        src={receiptUrl}
                        alt={`Biên lai ${order.orderNumber}`}
                        className="w-full h-full object-contain"
                      />
                      <span className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-xs font-semibold gap-1.5">
                        <Eye size={16} /> Phóng to ảnh
                      </span>
                    </button>
                  ) : (
                    <div className="w-full h-44 rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-700 flex items-center justify-center text-xs text-zinc-400 text-center px-4">
                      Khách chưa nạp ảnh biên lai
                    </div>
                  )}
                </div>

                {/* Cột thông tin đối chiếu */}
                <div className="lg:col-span-6 space-y-2 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-bold text-xs">
                      {order.orderNumber}
                    </span>

                    {isPaid ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold flex items-center gap-1">
                        <CheckCircle2 size={12} /> Đã duyệt hợp lệ
                      </span>
                    ) : reviewStatus === "PENDING_REVIEW" ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-700 text-xs font-bold flex items-center gap-1">
                        <Clock size={12} /> Chờ kiểm tra
                      </span>
                    ) : reviewStatus === "REJECTED" ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 text-xs font-bold flex items-center gap-1">
                        <XCircle size={12} /> Đã từ chối
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full bg-zinc-100 text-zinc-600 text-xs font-semibold">
                        Chưa gửi biên lai
                      </span>
                    )}
                  </div>

                  <p className="text-zinc-600 dark:text-zinc-400">
                    Khách hàng:{" "}
                    <strong className="text-zinc-900 dark:text-zinc-100">
                      {order.recipientName}
                    </strong>{" "}
                    ({order.recipientPhone}) — {order.user?.email}
                  </p>

                  <p className="text-zinc-600 dark:text-zinc-400">
                    Số tiền cần khớp:{" "}
                    <strong className="text-lg text-red-600 dark:text-red-400">
                      {formatPrice(order.totalAmount)}
                    </strong>
                  </p>

                  <p className="text-xs text-zinc-500">
                    Ngày đặt: {new Date(order.createdAt).toLocaleString("vi-VN")}
                    {meta?.submittedAt &&
                      ` • Nạp biên lai lúc: ${new Date(meta.submittedAt).toLocaleString("vi-VN")}`}
                  </p>

                  {meta?.rejectReason && (
                    <p className="text-xs text-red-600 italic">
                      Lý do từ chối: {meta.rejectReason}
                    </p>
                  )}
                </div>

                {/* Cột nút hành động của Người kiểm tra */}
                <div className="lg:col-span-3 flex flex-col gap-2.5">
                  {!isPaid && receiptUrl && (
                    <>
                      <button
                        type="button"
                        disabled={isProcessing}
                        onClick={() => handleReviewAction(order.orderNumber, "APPROVE")}
                        className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center justify-center gap-1.5 shadow-sm transition disabled:opacity-60 cursor-pointer"
                      >
                        {isProcessing ? (
                          <Loader2 size={16} className="animate-spin" />
                        ) : (
                          <CheckCircle2 size={16} />
                        )}
                        <span>Duyệt hợp lệ</span>
                      </button>

                      {rejectingOrderNumber === order.orderNumber ? (
                        <div className="space-y-2 p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900">
                          <input
                            type="text"
                            value={rejectReason}
                            onChange={(e) => setRejectReason(e.target.value)}
                            placeholder="Nhập lý do (VD: Thiếu tiền, ảnh mờ...)"
                            className="w-full px-3 py-1.5 rounded-lg border border-red-300 bg-white dark:bg-zinc-900 text-xs focus:outline-none"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={isProcessing}
                              onClick={() => handleReviewAction(order.orderNumber, "REJECT")}
                              className="flex-1 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
                            >
                              Xác nhận từ chối
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRejectingOrderNumber(null);
                                setRejectReason("");
                              }}
                              className="px-3 py-1.5 rounded-lg border border-zinc-300 text-xs cursor-pointer"
                            >
                              Hủy
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isProcessing}
                          onClick={() => setRejectingOrderNumber(order.orderNumber)}
                          className="w-full py-2.5 px-4 rounded-xl border border-red-300 dark:border-red-900 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 text-sm font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                        >
                          <XCircle size={16} />
                          <span>Từ chối</span>
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal xem ảnh phóng to */}
      {zoomedImageUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setZoomedImageUrl(null)}
        >
          <div className="relative max-w-2xl max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setZoomedImageUrl(null)}
              className="absolute -top-10 right-0 text-white hover:text-zinc-300 flex items-center gap-1 text-sm cursor-pointer"
            >
              <X size={20} /> Đóng
            </button>
            <img
              src={zoomedImageUrl}
              alt="Ảnh biên lai phóng to"
              className="max-h-[85vh] rounded-2xl object-contain bg-white"
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentReviewView;
