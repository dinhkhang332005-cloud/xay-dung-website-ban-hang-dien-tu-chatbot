"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuthStore } from "@/stores/auth.store";
import { OrderData, orderApi } from "@/app/api_Client/order.api";
import { formatPrice } from "@/lib/utils";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Eye,
  Loader2,
  Package,
  QrCode,
  ShoppingBag,
  Truck,
  XCircle,
} from "lucide-react";

type StatusFilter = "ALL" | OrderData["status"];

const STATUS_BADGE: Record<
  OrderData["status"],
  { label: string; className: string }
> = {
  PENDING: {
    label: "Chờ xác nhận",
    className: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  },
  CONFIRMED: {
    label: "Đã xác nhận",
    className: "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300",
  },
  PROCESSING: {
    label: "Đang đóng gói",
    className: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300",
  },
  SHIPPING: {
    label: "Đang giao hàng",
    className: "bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300",
  },
  DELIVERED: {
    label: "Đã giao thành công",
    className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
  },
  CANCELLED: {
    label: "Đã hủy",
    className: "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-400",
  },
};

const OrderHistoryView = () => {
  const { user, isHydrated } = useAuthStore();
  const [orders, setOrders] = useState<OrderData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [cancellingOrderNumber, setCancellingOrderNumber] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  const fetchOrders = useCallback(async () => {
    if (!user?.id) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setErrorMessage("");
      const res = await orderApi.getUserOrders(user.id);
      setOrders(res.orders || []);
    } catch (err: any) {
      setErrorMessage(
        err.response?.data?.message || "Không thể tải lịch sử đơn hàng!"
      );
    } finally {
      setIsLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    if (!isHydrated) return;
    fetchOrders();
  }, [isHydrated, fetchOrders]);

  const handleCancelOrder = async (orderNumber: string) => {
    if (!user) return;
    if (!confirm(`Bạn có chắc chắn muốn hủy đơn hàng ${orderNumber} không?`)) {
      return;
    }

    try {
      setCancellingOrderNumber(orderNumber);
      const res = await orderApi.cancelOrder(orderNumber, user.id);
      setOrders((prev) =>
        prev.map((o) => (o.orderNumber === orderNumber ? res.order : o))
      );
    } catch (err: any) {
      alert(err.response?.data?.message || "Không thể hủy đơn hàng!");
    } finally {
      setCancellingOrderNumber(null);
    }
  };

  if (!isHydrated || isLoading) {
    return (
      <div className="flex justify-center items-center py-32 text-zinc-500 text-sm">
        <Loader2 className="animate-spin mr-2" size={20} /> Đang tải lịch sử đơn hàng...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto my-16 px-4 text-center">
        <div className="p-8 sm:p-12 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
          <div className="w-16 h-16 mx-auto mb-5 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center">
            <Package size={32} />
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-zinc-900 dark:text-zinc-100">
            Vui lòng đăng nhập để xem đơn hàng
          </h2>
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
            Đăng nhập tài khoản để theo dõi trạng thái xử lý và lịch sử mua hàng của bạn.
          </p>
          <div className="mt-6">
            <Link
              href="/login"
              className="inline-flex px-6 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition"
            >
              Đăng nhập ngay
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const filteredOrders = orders.filter((o) =>
    statusFilter === "ALL" ? true : o.status === statusFilter
  );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-100">
            Đơn hàng của tôi
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Theo dõi trạng thái đơn hàng, nạp biên lai QR và lịch sử mua sắm.
          </p>
        </div>

        <Link
          href="/products"
          className="self-start sm:self-auto px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-1.5 transition"
        >
          <ShoppingBag size={16} /> Mua thêm sản phẩm
        </Link>
      </div>

      {/* Bộ lọc trạng thái */}
      <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6">
        {[
          { key: "ALL", label: `Tất cả (${orders.length})` },
          { key: "PENDING", label: "Chờ xác nhận" },
          { key: "CONFIRMED", label: "Đã xác nhận" },
          { key: "SHIPPING", label: "Đang giao" },
          { key: "DELIVERED", label: "Hoàn thành" },
          { key: "CANCELLED", label: "Đã hủy" },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setStatusFilter(tab.key as StatusFilter)}
            className={`px-4 py-1.5 rounded-full text-sm font-semibold whitespace-nowrap transition cursor-pointer ${
              statusFilter === tab.key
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

      {/* Danh sách đơn hàng */}
      {filteredOrders.length === 0 ? (
        <div className="p-12 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-400 flex items-center justify-center">
            <Truck size={28} />
          </div>
          <p className="text-zinc-500 text-sm">
            {orders.length === 0
              ? "Bạn chưa có đơn hàng nào."
              : "Không có đơn hàng nào ở trạng thái này."}
          </p>
          <Link
            href="/products"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold transition"
          >
            <span>Khám phá sản phẩm ngay</span>
            <ArrowRight size={16} />
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {filteredOrders.map((order) => {
            const badge = STATUS_BADGE[order.status];
            const isOnline = order.payment && order.payment.method !== "COD";
            const isPaid = order.payment?.status === "PAID";
            const reviewStatus = order.payment?.metadata?.reviewStatus;
            const canCancel = order.status === "PENDING" && !isPaid;

            return (
              <div
                key={order.id}
                className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-4"
              >
                {/* Dòng đầu: Mã đơn, Ngày đặt, Trạng thái */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-zinc-100 dark:border-zinc-800">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-extrabold text-sm text-blue-600 dark:text-blue-400">
                      {order.orderNumber}
                    </span>
                    <span className="text-xs text-zinc-400">
                      {new Date(order.createdAt).toLocaleString("vi-VN")}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${badge.className}`}>
                      {badge.label}
                    </span>

                    {isOnline && (
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 ${
                          isPaid
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                            : reviewStatus === "PENDING_REVIEW"
                            ? "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
                            : reviewStatus === "REJECTED"
                            ? "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300"
                            : "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300"
                        }`}
                      >
                        {isPaid ? (
                          <>
                            <CheckCircle2 size={12} /> Đã thanh toán QR
                          </>
                        ) : reviewStatus === "PENDING_REVIEW" ? (
                          <>
                            <Clock size={12} /> Chờ duyệt biên lai
                          </>
                        ) : reviewStatus === "REJECTED" ? (
                          <>
                            <XCircle size={12} /> Biên lai bị từ chối
                          </>
                        ) : (
                          <>
                            <QrCode size={12} /> Chưa nạp biên lai
                          </>
                        )}
                      </span>
                    )}
                  </div>
                </div>

                {/* Danh sách sản phẩm trong đơn */}
                <div className="space-y-3">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-3 text-sm">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={item.product.images[0] || "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800"}
                          alt={item.product.name}
                          className="w-12 h-12 rounded-xl object-cover border border-zinc-200 dark:border-zinc-700 shrink-0"
                        />
                        <div className="min-w-0">
                          <Link
                            href={`/products/${item.product.slug}`}
                            className="font-medium text-zinc-900 dark:text-zinc-100 hover:text-blue-600 truncate block"
                          >
                            {item.product.name}
                          </Link>
                          <p className="text-xs text-zinc-500">
                            {formatPrice(item.unitPrice)} × {item.quantity}
                          </p>
                        </div>
                      </div>
                      <span className="font-semibold text-zinc-800 dark:text-zinc-200 shrink-0">
                        {formatPrice(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Dòng cuối: Tổng tiền & Nút thao tác */}
                <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="text-sm">
                    <span className="text-zinc-500">Tổng thanh toán: </span>
                    <strong className="text-lg font-black text-red-600 dark:text-red-400">
                      {formatPrice(order.totalAmount)}
                    </strong>
                    <span className="text-xs text-zinc-400 ml-2">
                      ({order.payment?.method === "COD" ? "COD" : "VietQR"})
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {canCancel && (
                      <button
                        type="button"
                        disabled={cancellingOrderNumber === order.orderNumber}
                        onClick={() => handleCancelOrder(order.orderNumber)}
                        className="px-4 py-2 rounded-xl border border-red-300 dark:border-red-900 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 text-xs font-bold flex items-center gap-1.5 transition disabled:opacity-50 cursor-pointer"
                      >
                        {cancellingOrderNumber === order.orderNumber ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <XCircle size={14} />
                        )}
                        <span>Hủy đơn</span>
                      </button>
                    )}

                    <Link
                      href={`/checkout/success?orderNumber=${encodeURIComponent(order.orderNumber)}`}
                      className="px-4 py-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:opacity-90 text-xs font-bold flex items-center gap-1.5 transition"
                    >
                      <Eye size={14} />
                      <span>
                        {isOnline && !isPaid && order.status !== "CANCELLED"
                          ? "Mở mã QR / Nạp biên lai"
                          : "Xem chi tiết đơn"}
                      </span>
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default OrderHistoryView;
