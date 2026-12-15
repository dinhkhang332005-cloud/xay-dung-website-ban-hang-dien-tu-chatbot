"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuthStore } from "@/stores/auth.store";
import { hasAdminPermission } from "@/lib/permissions";
import { StockImportData, importApi } from "@/app/api_Client/import.api";
import { formatPrice } from "@/lib/utils";
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  Eye,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
} from "lucide-react";

type StatusTab = "ALL" | "DRAFT" | "CONFIRMED" | "CANCELLED";

const IMPORT_STATUS_META: Record<
  StockImportData["status"],
  { label: string; badgeClass: string }
> = {
  DRAFT: {
    label: "Chờ xác nhận nhập",
    badgeClass: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  },
  CONFIRMED: {
    label: "Đã nhập kho",
    badgeClass: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
  },
  CANCELLED: {
    label: "Đã hủy",
    badgeClass: "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300",
  },
};

function extractError(err: unknown, fallback: string): string {
  const axiosErr = err as { response?: { data?: { message?: string } } };
  return axiosErr?.response?.data?.message || fallback;
}

const AdminImportListView = () => {
  const { user, isHydrated } = useAuthStore();
  const canAccessImports = hasAdminPermission(user, "IMPORTS");

  const [imports, setImports] = useState<StockImportData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<StatusTab>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const fetchImports = useCallback(async () => {
    if (!user || !canAccessImports) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setErrorMessage("");
      const res = await importApi.getImports(user.id);
      setImports(res.imports || []);
    } catch (err: unknown) {
      setErrorMessage(extractError(err, "Không thể tải danh sách phiếu nhập kho!"));
    } finally {
      setIsLoading(false);
    }
  }, [user, canAccessImports]);

  useEffect(() => {
    if (!isHydrated) return;
    fetchImports();
  }, [isHydrated, fetchImports]);

  const counts = useMemo(() => {
    const map: Record<StatusTab, number> = {
      ALL: imports.length,
      DRAFT: 0,
      CONFIRMED: 0,
      CANCELLED: 0,
    };
    for (const imp of imports) map[imp.status] += 1;
    return map;
  }, [imports]);

  const filteredImports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return imports.filter((imp) => {
      if (activeTab !== "ALL" && imp.status !== activeTab) return false;
      if (!q) return true;
      return (
        imp.code.toLowerCase().includes(q) ||
        imp.supplier.name.toLowerCase().includes(q) ||
        imp.supplier.code.toLowerCase().includes(q)
      );
    });
  }, [imports, activeTab, searchQuery]);

  if (!isHydrated || isLoading) {
    return (
      <div className="flex justify-center items-center py-32 text-zinc-500 text-sm">
        <Loader2 className="animate-spin mr-2" size={20} /> Đang tải danh sách phiếu nhập kho...
      </div>
    );
  }

  if (!canAccessImports) {
    return (
      <div className="max-w-xl mx-auto my-20 px-4 text-center">
        <div className="p-8 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-red-50 dark:bg-red-950/50 text-red-600 flex items-center justify-center">
            <ShieldAlert size={32} />
          </div>
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
            Bạn không có quyền Quản lý Phiếu nhập kho
          </h2>
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
            Vui lòng đăng nhập tài khoản có quyền <strong>IMPORTS</strong>.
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
            <ClipboardList className="text-blue-600" size={28} />
            <span>Quản lý Phiếu Nhập Kho</span>
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Theo dõi các phiếu nhập hàng từ nhà cung cấp, cập nhật chi tiết và xác nhận nhập kho.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={fetchImports}
            className="px-4 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-sm font-semibold flex items-center gap-2 transition cursor-pointer"
          >
            <RefreshCw size={15} /> Làm mới
          </button>
          <Link
            href="/admin/imports/create"
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center gap-2 shadow-sm transition"
          >
            <Plus size={16} /> Tạo phiếu nhập kho
          </Link>
        </div>
      </div>

      {/* Filter tabs + search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { key: "ALL", label: "Tất cả" },
              { key: "DRAFT", label: "Chờ xác nhận" },
              { key: "CONFIRMED", label: "Đã nhập kho" },
              { key: "CANCELLED", label: "Đã hủy" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold transition cursor-pointer ${
                activeTab === tab.key
                  ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-sm"
                  : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800"
              }`}
            >
              {tab.label} ({counts[tab.key]})
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm mã phiếu, nhà cung cấp..."
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
        </div>
      </div>

      {errorMessage && (
        <div className="mb-6 p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-sm text-red-600">
          {errorMessage}
        </div>
      )}

      {filteredImports.length === 0 ? (
        <div className="p-14 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-center space-y-3">
          <ClipboardList className="mx-auto text-zinc-400" size={38} />
          <p className="font-semibold text-zinc-700 dark:text-zinc-300">
            Chưa có phiếu nhập kho nào.
          </p>
          <Link
            href="/admin/imports/create"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition"
          >
            <Plus size={15} /> Tạo phiếu nhập kho đầu tiên
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredImports.map((imp) => {
            const meta = IMPORT_STATUS_META[imp.status];
            const totalUnits = imp.items.reduce((sum, i) => sum + i.quantity, 0);

            return (
              <div
                key={imp.id}
                className="p-5 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono font-bold text-base text-zinc-900 dark:text-zinc-100">
                      #{imp.code}
                    </span>
                    <span className={`px-3 py-0.5 rounded-full text-xs font-bold ${meta.badgeClass}`}>
                      {meta.label}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">
                    Nhà cung cấp: [{imp.supplier.code}] {imp.supplier.name}
                  </p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-500">
                    <span className="flex items-center gap-1">
                      <Clock size={13} /> Tạo lúc: {new Date(imp.createdAt).toLocaleString("vi-VN")}
                    </span>
                    <span>
                      Người lập: {imp.createdBy.name || imp.createdBy.email}
                    </span>
                    <span>
                      {imp.items.length} dòng hàng • Tổng SL: <strong>{totalUnits}</strong>
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <div className="text-right mr-2">
                    <p className="text-xs text-zinc-400">Tổng giá trị nhập</p>
                    <p className="text-lg font-extrabold text-blue-600">
                      {formatPrice(imp.totalCost)}
                    </p>
                  </div>

                  <Link
                    href={`/admin/imports/${imp.id}`}
                    className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition ${
                      imp.status === "DRAFT"
                        ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                        : "border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    }`}
                  >
                    {imp.status === "DRAFT" ? <CheckCircle2 size={15} /> : <Eye size={15} />}
                    <span>{imp.status === "DRAFT" ? "Kiểm tra & Xác nhận" : "Xem chi tiết"}</span>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AdminImportListView;
