"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuthStore } from "@/stores/auth.store";
import { hasAdminPermission } from "@/lib/permissions";
import {
  RevenueMode,
  RevenueReportData,
  revenueApi,
} from "@/app/api_Client/revenue.api";
import { formatPrice } from "@/lib/utils";
import {
  BarChart3,
  Calendar,
  Download,
  Loader2,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";

type SeriesTab = "daily" | "weekly" | "monthly" | "yearly";

const SERIES_TABS: Array<{ key: SeriesTab; label: string }> = [
  { key: "daily", label: "Theo ngày (14 ngày)" },
  { key: "weekly", label: "Theo tuần (12 tuần)" },
  { key: "monthly", label: "Theo tháng (12 tháng)" },
  { key: "yearly", label: "Theo năm" },
];

function extractError(err: unknown, fallback: string): string {
  const axiosErr = err as { response?: { data?: { message?: string } } };
  return axiosErr?.response?.data?.message || fallback;
}

const AdminRevenueView = () => {
  const { user, isHydrated } = useAuthStore();
  const canViewRevenue = hasAdminPermission(user, "REVENUE");

  const [report, setReport] = useState<RevenueReportData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [mode, setMode] = useState<RevenueMode>("paid");
  const [seriesTab, setSeriesTab] = useState<SeriesTab>("daily");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const fetchReport = useCallback(async () => {
    if (!user || !canViewRevenue) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setErrorMessage("");
      const res = await revenueApi.getReport(user.id, {
        mode,
        from: fromDate || undefined,
        to: toDate || undefined,
      });
      setReport(res.report);
    } catch (err: unknown) {
      setErrorMessage(extractError(err, "Không thể tải báo cáo doanh thu!"));
    } finally {
      setIsLoading(false);
    }
  }, [user, canViewRevenue, mode, fromDate, toDate]);

  useEffect(() => {
    if (!isHydrated) return;
    fetchReport();
  }, [isHydrated, fetchReport]);

  const activeSeries = useMemo(() => {
    if (!report) return [];
    return report.series[seriesTab];
  }, [report, seriesTab]);

  const maxBarRevenue = useMemo(() => {
    const max = Math.max(...activeSeries.map((item) => item.revenue), 0);
    return max > 0 ? max : 1;
  }, [activeSeries]);

  if (!isHydrated || isLoading) {
    return (
      <div className="flex justify-center items-center py-32 text-zinc-500 text-sm">
        <Loader2 className="animate-spin mr-2" size={20} /> Đang tổng hợp số liệu doanh thu...
      </div>
    );
  }

  if (!canViewRevenue) {
    return (
      <div className="max-w-xl mx-auto my-20 px-4 text-center">
        <div className="p-8 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-red-50 dark:bg-red-950/50 text-red-600 flex items-center justify-center">
            <ShieldAlert size={32} />
          </div>
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
            Bạn không có quyền xem Doanh thu
          </h2>
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
            Vui lòng đăng nhập tài khoản có quyền <strong>REVENUE</strong>.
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

  const summary = report?.summary;
  const kpiCards = summary
    ? [
        {
          title: "Hôm nay",
          revenue: summary.today.revenue,
          orders: summary.today.orderCount,
          accent: "text-blue-600",
          sub: `Hôm qua: ${formatPrice(summary.yesterday.revenue)}`,
        },
        {
          title: "Tuần này",
          revenue: summary.thisWeek.revenue,
          orders: summary.thisWeek.orderCount,
          accent: "text-indigo-600",
          sub: "Từ Thứ 2 đến hiện tại",
        },
        {
          title: "Tháng này",
          revenue: summary.thisMonth.revenue,
          orders: summary.thisMonth.orderCount,
          accent: "text-purple-600",
          sub: "Tính từ ngày 01 đầu tháng",
        },
        {
          title: "Năm nay",
          revenue: summary.thisYear.revenue,
          orders: summary.thisYear.orderCount,
          accent: "text-emerald-600",
          sub: `Năm ${new Date().getFullYear()}`,
        },
        {
          title: "Tổng từ đầu đến giờ",
          revenue: summary.allTime.revenue,
          orders: summary.allTime.orderCount,
          accent: "text-amber-600",
          sub: `Đơn chờ thanh toán: ${summary.pendingPaymentOrders}`,
        },
      ]
    : [];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-2.5">
            <BarChart3 className="text-blue-600" size={28} />
            <span>Thống kê Doanh thu</span>
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Theo dõi doanh thu theo ngày, tuần, tháng, năm và tổng doanh thu toàn thời gian.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {user && (
            <a
              href={revenueApi.getExportUrl(user.id, mode)}
              download
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center gap-2 shadow-sm transition"
            >
              <Download size={15} /> Xuất Excel (.xlsx)
            </a>
          )}
          <button
            type="button"
            onClick={fetchReport}
            className="px-4 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-sm font-semibold flex items-center gap-2 transition cursor-pointer"
          >
            <RefreshCw size={15} /> Làm mới
          </button>
        </div>
      </div>

      {/* Bộ lọc chế độ tính + Khoảng ngày */}
      <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setMode("paid")}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
              mode === "paid"
                ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
            }`}
          >
            Doanh thu thực nhận (Đã thanh toán)
          </button>
          <button
            type="button"
            onClick={() => setMode("all_valid")}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
              mode === "all_valid"
                ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
            }`}
          >
            Tổng giá trị đơn hợp lệ (gồm COD chưa thu)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Calendar size={15} className="text-zinc-400" />
          <span>Từ:</span>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700"
          />
          <span>Đến:</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700"
          />
          {(fromDate || toDate) && (
            <button
              type="button"
              onClick={() => {
                setFromDate("");
                setToDate("");
              }}
              className="text-blue-600 font-semibold hover:underline cursor-pointer"
            >
              Xóa lọc
            </button>
          )}
        </div>
      </div>

      {errorMessage && (
        <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-sm text-red-600">
          {errorMessage}
        </div>
      )}

      {/* Kết quả lọc khoảng thời gian tùy chọn */}
      {(fromDate || toDate) && report && (
        <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-semibold text-blue-800 dark:text-blue-300">
            Doanh thu trong khoảng đã chọn ({fromDate || "đầu"} → {toDate || "nay"}):
          </span>
          <span className="font-extrabold text-blue-700 dark:text-blue-200">
            {formatPrice(report.customRange.revenue)} ({report.customRange.orderCount} đơn)
          </span>
        </div>
      )}

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {kpiCards.map((card) => (
          <div
            key={card.title}
            className="p-4 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-1.5"
          >
            <div className="flex items-center justify-between text-xs font-semibold text-zinc-500">
              <span>{card.title}</span>
              <TrendingUp size={14} className={card.accent} />
            </div>
            <p className={`text-xl font-extrabold ${card.accent}`}>{formatPrice(card.revenue)}</p>
            <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
              {card.orders} đơn hàng
            </p>
            <p className="text-[11px] text-zinc-400">{card.sub}</p>
          </div>
        ))}
      </div>

      {/* Biểu đồ doanh thu */}
      <div className="p-6 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
            Biểu đồ Doanh thu
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {SERIES_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSeriesTab(tab.key)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  seriesTab === tab.key
                    ? "bg-blue-600 text-white"
                    : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto pb-2">
          <div className="min-w-[560px] h-64 flex items-end gap-2 sm:gap-3 pt-6 px-2 border-b border-zinc-200 dark:border-zinc-800">
            {activeSeries.map((point) => {
              const heightPct =
                point.revenue > 0 ? Math.max(8, Math.round((point.revenue / maxBarRevenue) * 100)) : 2;
              return (
                <div
                  key={point.key}
                  className="flex-1 flex flex-col items-center justify-end h-full group relative"
                >
                  <div className="opacity-0 group-hover:opacity-100 transition pointer-events-none absolute -top-2 z-10 whitespace-nowrap px-2.5 py-1 rounded-lg bg-zinc-900 text-white text-[11px] font-semibold shadow-lg">
                    {point.label}: {formatPrice(point.revenue)} ({point.orderCount} đơn)
                  </div>
                  <div
                    style={{ height: `${heightPct}%` }}
                    className={`w-full max-w-[42px] rounded-t-xl transition-all ${
                      point.revenue > 0
                        ? "bg-gradient-to-t from-blue-600 to-indigo-500 group-hover:from-blue-500 group-hover:to-indigo-400"
                        : "bg-zinc-200 dark:bg-zinc-800"
                    }`}
                  />
                  <span className="mt-2 text-[10px] sm:text-[11px] font-medium text-zinc-500 truncate max-w-full">
                    {point.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Cơ cấu thanh toán + Top sản phẩm */}
      {report && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-6 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              Cơ cấu theo Phương thức thanh toán &amp; Đối soát
            </h3>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-100 dark:border-zinc-800">
                <p className="text-xs text-zinc-500">Tiền mặt (COD)</p>
                <p className="text-lg font-extrabold text-zinc-900 dark:text-zinc-100 mt-1">
                  {formatPrice(report.methodBreakdown.COD.revenue)}
                </p>
                <p className="text-xs text-zinc-500">{report.methodBreakdown.COD.orderCount} đơn</p>
              </div>
              <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-100 dark:border-zinc-800">
                <p className="text-xs text-zinc-500">Chuyển khoản VietQR</p>
                <p className="text-lg font-extrabold text-blue-600 mt-1">
                  {formatPrice(report.methodBreakdown.ONLINE.revenue)}
                </p>
                <p className="text-xs text-zinc-500">
                  {report.methodBreakdown.ONLINE.orderCount} đơn
                </p>
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-xs flex justify-between">
              <span className="text-amber-800 dark:text-amber-300 font-medium">
                Đơn hợp lệ chưa thu tiền ({report.summary.pendingPaymentOrders} đơn)
              </span>
              <strong className="text-amber-900 dark:text-amber-200">
                {formatPrice(report.summary.pendingPaymentAmount)}
              </strong>
            </div>
          </div>

          <div className="p-6 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              Top Sản phẩm mang lại doanh thu cao nhất
            </h3>
            {report.topProducts.length === 0 ? (
              <p className="text-sm text-zinc-500">Chưa có dữ liệu đơn hàng.</p>
            ) : (
              <div className="space-y-2.5">
                {report.topProducts.map((prod, idx) => (
                  <div
                    key={prod.productId}
                    className="flex items-center justify-between gap-3 text-sm pb-2 border-b last:border-b-0 border-zinc-100 dark:border-zinc-800"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/products/${prod.slug}`}
                        className="font-semibold text-zinc-800 dark:text-zinc-200 hover:text-blue-600 line-clamp-1"
                      >
                        #{idx + 1} {prod.name}
                      </Link>
                      <p className="text-xs text-zinc-400">
                        {prod.brand} • Đã bán: {prod.quantitySold}
                      </p>
                    </div>
                    <span className="font-bold text-blue-600 shrink-0">
                      {formatPrice(prod.revenue)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminRevenueView;
