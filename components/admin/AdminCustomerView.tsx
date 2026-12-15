"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuthStore } from "@/stores/auth.store";
import { hasAdminPermission } from "@/lib/permissions";
import { CustomerAdminItem, customerApi } from "@/app/api_Client/customer.api";
import { formatPrice } from "@/lib/utils";
import {
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  ShieldAlert,
  ShoppingBag,
  Unlock,
  UserCheck,
  XCircle,
} from "lucide-react";

function extractError(err: unknown, fallback: string): string {
  const axiosErr = err as { response?: { data?: { message?: string } } };
  return axiosErr?.response?.data?.message || fallback;
}

const AdminCustomerView = () => {
  const { user, isHydrated } = useAuthStore();
  const canManageCustomers = hasAdminPermission(user, "CUSTOMERS");

  const [customers, setCustomers] = useState<CustomerAdminItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const fetchCustomers = useCallback(async () => {
    if (!user || !canManageCustomers) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      const res = await customerApi.getCustomers(user.id);
      setCustomers(res.customers || []);
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        text: extractError(err, "Không thể tải danh sách khách hàng!"),
      });
    } finally {
      setIsLoading(false);
    }
  }, [user, canManageCustomers]);

  useEffect(() => {
    if (!isHydrated) return;
    fetchCustomers();
  }, [isHydrated, fetchCustomers]);

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        (c.name || "").toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.phoneNumber || "").includes(q)
    );
  }, [customers, searchQuery]);

  const handleToggleLock = async (customer: CustomerAdminItem) => {
    if (!user) return;
    setBusyId(customer.id);
    setFeedback(null);

    try {
      const res = await customerApi.updateCustomerStatus(
        customer.id,
        user.id,
        !customer.isActive
      );
      setCustomers((prev) =>
        prev.map((c) => (c.id === customer.id ? { ...c, isActive: res.customer.isActive } : c))
      );
      setFeedback({ type: "success", text: res.message });
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        text: extractError(err, "Không thể cập nhật trạng thái khách hàng!"),
      });
    } finally {
      setBusyId(null);
    }
  };

  if (!isHydrated || isLoading) {
    return (
      <div className="flex justify-center items-center py-32 text-zinc-500 text-sm">
        <Loader2 className="animate-spin mr-2" size={20} /> Đang tải danh sách khách hàng...
      </div>
    );
  }

  if (!canManageCustomers) {
    return (
      <div className="max-w-xl mx-auto my-20 px-4 text-center">
        <div className="p-8 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-red-50 dark:bg-red-950/50 text-red-600 flex items-center justify-center">
            <ShieldAlert size={32} />
          </div>
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
            Bạn không có quyền Quản lý khách hàng
          </h2>
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
            Vui lòng đăng nhập tài khoản có quyền <strong>CUSTOMERS</strong>.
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
            <UserCheck className="text-blue-600" size={28} />
            <span>Quản lý Khách hàng</span>
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Tra cứu tài khoản khách hàng, lịch sử chi tiêu và khóa/mở khóa tài khoản vi phạm.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchCustomers}
          className="self-start px-4 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-sm font-semibold flex items-center gap-2 transition cursor-pointer"
        >
          <RefreshCw size={15} /> Làm mới
        </button>
      </div>

      <div className="relative w-full sm:w-96 mb-6">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Tìm theo tên, email, SĐT khách hàng..."
          className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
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

      {filteredCustomers.length === 0 ? (
        <div className="p-14 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-center text-sm text-zinc-500">
          Chưa có tài khoản khách hàng nào khớp điều kiện tìm kiếm.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredCustomers.map((customer) => {
            const isBusy = busyId === customer.id;
            return (
              <div
                key={customer.id}
                className="p-5 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-base text-zinc-900 dark:text-zinc-100">
                      {customer.name || "(Chưa cập nhật tên)"}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        customer.isActive
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                          : "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                      }`}
                    >
                      {customer.isActive ? "Đang hoạt động" : "Đã khóa"}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-600 dark:text-zinc-300">
                    <span className="flex items-center gap-1">
                      <Mail size={13} className="text-zinc-400" /> {customer.email}
                    </span>
                    {customer.phoneNumber && (
                      <span className="flex items-center gap-1">
                        <Phone size={13} className="text-zinc-400" /> {customer.phoneNumber}
                      </span>
                    )}
                    {customer.address && (
                      <span className="flex items-center gap-1">
                        <MapPin size={13} className="text-zinc-400" /> {customer.address}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-zinc-500">
                    <span className="flex items-center gap-1">
                      <ShoppingBag size={13} className="text-blue-600" />
                      <strong>{customer.orderCount}</strong> đơn hàng ({customer.validOrderCount} hợp lệ)
                    </span>
                    <span>
                      Tổng chi tiêu:{" "}
                      <strong className="text-blue-600">{formatPrice(customer.totalSpent)}</strong>
                    </span>
                    <span>Đánh giá: {customer.reviewCount}</span>
                    <span>Ngày tạo: {new Date(customer.createdAt).toLocaleDateString("vi-VN")}</span>
                  </div>
                </div>

                <div className="shrink-0">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleToggleLock(customer)}
                    className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 border cursor-pointer disabled:opacity-50 ${
                      customer.isActive
                        ? "border-red-300 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                        : "border-emerald-300 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                    }`}
                  >
                    {customer.isActive ? <Lock size={14} /> : <Unlock size={14} />}
                    <span>{customer.isActive ? "Khóa tài khoản" : "Mở khóa"}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AdminCustomerView;
