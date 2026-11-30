"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuthStore } from "@/stores/auth.store";
import { OrderData, orderApi } from "@/app/api_Client/order.api";
import { formatPrice } from "@/lib/utils";
import {
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Package,
  Phone,
  RefreshCw,
  Search,
  ShieldAlert,
  Truck,
  User as UserIcon,
  XCircle,
} from "lucide-react";

type OrderStatus = OrderData["status"];
type FilterTab = "ALL" | OrderStatus;

const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; badgeClass: string }
> = {
  PENDING: {
    label: "Chờ xác nhận",
    badgeClass: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  },
  CONFIRMED: {
    label: "Đã xác nhận",
    badgeClass: "bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300",
  },
  PROCESSING: {
    label: "Đang đóng gói",
    badgeClass: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300",
  },
  SHIPPING: {
    label: "Đang giao hàng",
    badgeClass: "bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300",
  },
  DELIVERED: {
    label: "Đã giao thành công",
    badgeClass: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
  },
  CANCELLED: {
    label: "Đã hủy",
    badgeClass: "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300",
  },
};

const PAYMENT_STATUS_META: Record<
  NonNullable<OrderData["payment"]>["status"],
  { label: string; className: string }
> = {
  UNPAID: {
    label: "Chưa thanh toán",
    className: "text-amber-600 dark:text-amber-400",
  },
  PAID: {
    label: "Đã thanh toán",
    className: "text-emerald-600 dark:text-emerald-400",
  },
  REFUNDED: {
    label: "Đã hoàn tiền",
    className: "text-sky-600 dark:text-sky-400",
  },
  FAILED: {
    label: "Từ chối / Lỗi",
    className: "text-red-600 dark:text-red-400",
  },
};

const NEXT_ACTIONS_BY_STATUS: Record<
  OrderStatus,
  Array<{ target: OrderStatus; label: string; buttonClass: string }>
> = {
  PENDING: [
    {
      target: "CONFIRMED",
      label: "Xác nhận đơn",
      buttonClass: "bg-blue-600 hover:bg-blue-700 text-white",
    },
    {
      target: "CANCELLED",
      label: "Hủy đơn",
      buttonClass:
        "border border-red-300 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40",
    },
  ],
  CONFIRMED: [
    {
      target: "PROCESSING",
      label: "Bắt đầu đóng gói",
      buttonClass: "bg-indigo-600 hover:bg-indigo-700 text-white",
    },
    {
      target: "SHIPPING",
      label: "Giao cho Shipper",
      buttonClass: "bg-purple-600 hover:bg-purple-700 text-white",
    },
    {
      target: "CANCELLED",
      label: "Hủy đơn",
      buttonClass:
        "border border-red-300 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40",
    },
  ],
  PROCESSING: [
    {
      target: "SHIPPING",
      label: "Giao cho Shipper",
      buttonClass: "bg-purple-600 hover:bg-purple-700 text-white",
    },
    {
      target: "CANCELLED",
      label: "Hủy đơn",
      buttonClass:
        "border border-red-300 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40",
    },
  ],
  SHIPPING: [
    {
      target: "DELIVERED",
      label: "Xác nhận đã giao",
      buttonClass: "bg-emerald-600 hover:bg-emerald-700 text-white",
    },
  ],
  DELIVERED: [],
  CANCELLED: [],
};

const FILTER_TABS: Array<{ key: FilterTab; label: string }> = [
  { key: "ALL", label: "Tất cả" },
  { key: "PENDING", label: "Chờ xác nhận" },
  { key: "CONFIRMED", label: "Đã xác nhận" },
  { key: "PROCESSING", label: "Đang đóng gói" },
  { key: "SHIPPING", label: "Đang giao" },
  { key: "DELIVERED", label: "Đã giao" },
  { key: "CANCELLED", label: "Đã hủy" },
];

function extractErrorMessage(err: unknown, fallback: string): string {
  const axiosErr = err as { response?: { data?: { message?: string } } };
  return axiosErr?.response?.data?.message || fallback;
}

const AdminOrderView = () => {
  const { user, isHydrated } = useAuthStore();

  const [orders, setOrders] = useState<OrderData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );
  const [activeTab, setActiveTab] = useState<FilterTab>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [updatingOrderNumber, setUpdatingOrderNumber] = useState<string | null>(null);

  const isManager = Boolean(user && (user.role === "ADMIN" || user.role === "SUPPORT"));

  const fetchOrders = useCallback(async () => {
    if (!user || !isManager) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setErrorMessage("");
      const res = await orderApi.getAdminOrders(user.id);
      setOrders(res.orders || []);
    } catch (err: unknown) {
      setErrorMessage(extractErrorMessage(err, "Không thể tải danh sách đơn hàng!"));
    } finally {
      setIsLoading(false);
    }
  }, [user, isManager]);

  useEffect(() => {
    if (!isHydrated) return;
    fetchOrders();
  }, [isHydrated, fetchOrders]);

  const handleUpdateStatus = async (orderNumber: string, targetStatus: OrderStatus) => {
    if (!user) return;
    if (
      targetStatus === "CANCELLED" &&
      !window.confirm(`Bạn chắc chắn muốn hủy đơn ${orderNumber} và hoàn lại tồn kho?`)
    ) {
      return;
    }

    setUpdatingOrderNumber(orderNumber);
    setFeedback(null);

    try {
      const res = await orderApi.updateAdminOrderStatus(orderNumber, {
        adminId: user.id,
        status: targetStatus,
      });

      setOrders((prev) =>
        prev.map((order) => (order.orderNumber === orderNumber ? res.order : order))
      );
      setFeedback({
        type: "success",
        text: `Đơn ${orderNumber} đã chuyển sang "${ORDER_STATUS_META[targetStatus].label}".`,
      });
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        text: extractErrorMessage(err, "Không thể cập nhật trạng thái đơn hàng!"),
      });
    } finally {
      setUpdatingOrderNumber(null);
    }
  };

  const countByStatus = useMemo(() => {
    const counts: Record<FilterTab, number> = {
      ALL: orders.length,
      PENDING: 0,
      CONFIRMED: 0,
      PROCESSING: 0,
      SHIPPING: 0,
      DELIVERED: 0,
      CANCELLED: 0,
    };
    for (const order of orders) {
      counts[order.status] += 1;
    }
    return counts;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      if (activeTab !== "ALL" && order.status !== activeTab) return false;
      if (!q) return true;

      return (
        order.orderNumber.toLowerCase().includes(q) ||
        order.recipientName.toLowerCase().includes(q) ||
        order.recipientPhone.includes(q) ||
        (order.user?.email || "").toLowerCase().includes(q)
      );
    });
  }, [orders, activeTab, searchQuery]);

  if (!isHydrated || isLoading) {
    return (
      <div className="flex justify-center items-center py-32 text-zinc-500 text-sm">
        <Loader2 className="animate-spin mr-2" size={20} /> Đang tải danh sách đơn hàng...
      </div>
    );
  }

  if (!isManager) {
    return (
      <div className="max-w-xl mx-auto my-20 px-4 text-center">
        <div className="p-8 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-red-50 dark:bg-red-950/50 text-red-600 flex items-center justify-center">
            <ShieldAlert size={32} />
          </div>
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
            Khu vực dành riêng cho Quản trị viên
          </h2>
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
            Vui lòng đăng nhập bằng tài khoản <strong>ADMIN</strong> hoặc{" "}
            <strong>SUPPORT</strong> để quản lý đơn hàng.
          </p>
          <div className="mt-6 flex justify-center">
            <Link
              href="/login"
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition"
            >
              Đăng nhập tài khoản quản trị
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-2.5">
            <Truck className="text-blue-600" size={28} />
            <span>Quản lý đơn hàng</span>
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Theo dõi toàn bộ đơn COD &amp; VietQR, xác nhận đóng gói và cập nhật giao vận.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchOrders}
          className="self-start sm:self-auto px-4 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-sm font-semibold flex items-center gap-2 transition cursor-pointer"
        >
          <RefreshCw size={15} /> Làm mới
        </button>
      </div>

      {/* Bộ lọc trạng thái & Tìm kiếm */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div className="flex flex-wrap gap-2">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold transition cursor-pointer ${
                activeTab === tab.key
                  ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-sm"
                  : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              }`}
            >
              {tab.label} ({countByStatus[tab.key]})
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72 shrink-0">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm mã đơn, tên, SĐT, email..."
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
        </div>
      </div>

      {/* Thông báo thao tác */}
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

      {errorMessage && (
        <div className="mb-6 p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-600 text-sm">
          {errorMessage}
        </div>
      )}

      {filteredOrders.length === 0 ? (
        <div className="p-14 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-center">
          <Package className="mx-auto text-zinc-400 mb-3" size={36} />
          <p className="font-semibold text-zinc-700 dark:text-zinc-300">
            Không có đơn hàng nào khớp bộ lọc hiện tại.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const statusMeta = ORDER_STATUS_META[order.status];
            const paymentMeta = order.payment
              ? PAYMENT_STATUS_META[order.payment.status]
              : null;
            const actions = NEXT_ACTIONS_BY_STATUS[order.status];
            const isUpdating = updatingOrderNumber === order.orderNumber;
            const waitingPaymentReview =
              order.payment &&
              order.payment.method !== "COD" &&
              order.payment.status !== "PAID";

            return (
              <div
                key={order.id}
                className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-4"
              >
                {/* Hàng đầu: Mã đơn + trạng thái + tổng tiền */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-100 dark:border-zinc-800">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono font-bold text-base text-zinc-900 dark:text-zinc-100">
                      #{order.orderNumber}
                    </span>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold ${statusMeta.badgeClass}`}
                    >
                      {statusMeta.label}
                    </span>
                    {order.payment && (
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                        {order.payment.method === "COD" ? "COD" : "VietQR"}
                        {paymentMeta && (
                          <span className={`ml-1.5 font-bold ${paymentMeta.className}`}>
                            • {paymentMeta.label}
                          </span>
                        )}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-4 text-sm">
                    <span className="text-xs text-zinc-400 flex items-center gap-1">
                      <Clock size={13} />
                      {new Date(order.createdAt).toLocaleString("vi-VN")}
                    </span>
                    <span className="text-lg font-extrabold text-blue-600">
                      {formatPrice(order.totalAmount)}
                    </span>
                  </div>
                </div>

                {/* Thông tin khách + Danh sách sản phẩm */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-sm">
                  <div className="space-y-1.5 text-zinc-600 dark:text-zinc-300">
                    <p className="font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                      <UserIcon size={15} className="text-zinc-400" />
                      <span>{order.recipientName}</span>
                      {order.user?.email && (
                        <span className="text-xs font-normal text-zinc-400">
                          ({order.user.email})
                        </span>
                      )}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Phone size={14} className="text-zinc-400" />
                      <span>{order.recipientPhone}</span>
                    </p>
                    <p className="flex items-start gap-1.5">
                      <MapPin size={14} className="text-zinc-400 shrink-0 mt-0.5" />
                      <span>{order.shippingAddress}</span>
                    </p>
                    {order.note && (
                      <p className="text-xs italic text-zinc-500 dark:text-zinc-400 pt-1">
                        Ghi chú khách: &ldquo;{order.note}&rdquo;
                      </p>
                    )}
                  </div>

                  <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-100 dark:border-zinc-800 space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                      Sản phẩm ({order.items.length})
                    </p>
                    {order.items.map((item) => (
                      <div key={item.id} className="flex items-center justify-between gap-2 text-xs">
                        <Link
                          href={`/products/${item.product.slug}`}
                          className="font-medium text-zinc-800 dark:text-zinc-200 hover:text-blue-600 line-clamp-1"
                        >
                          {item.product.name} × {item.quantity}
                        </Link>
                        <span className="font-semibold text-zinc-700 dark:text-zinc-300 shrink-0">
                          {formatPrice(item.unitPrice * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Thanh hành động chuyển trạng thái */}
                <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    {waitingPaymentReview && order.status !== "CANCELLED" && (
                      <Link
                        href="/admin/payments"
                        className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline"
                      >
                        Đơn VietQR chưa thanh toán — Xem bên mục Duyệt thanh toán →
                      </Link>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {actions.length === 0 ? (
                      <span className="text-xs text-zinc-400 italic">
                        Đơn hàng đã ở trạng thái cuối
                      </span>
                    ) : (
                      actions.map((act) => (
                        <button
                          key={act.target}
                          type="button"
                          disabled={isUpdating}
                          onClick={() => handleUpdateStatus(order.orderNumber, act.target)}
                          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition flex items-center gap-1.5 disabled:opacity-50 cursor-pointer ${act.buttonClass}`}
                        >
                          {isUpdating && <Loader2 size={14} className="animate-spin" />}
                          <span>{act.label}</span>
                        </button>
                      ))
                    )}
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

export default AdminOrderView;
