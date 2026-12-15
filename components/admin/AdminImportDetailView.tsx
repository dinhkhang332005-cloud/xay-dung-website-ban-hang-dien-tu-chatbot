"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useAuthStore } from "@/stores/auth.store";
import { hasAdminPermission } from "@/lib/permissions";
import { StockImportData, importApi } from "@/app/api_Client/import.api";
import { formatPrice } from "@/lib/utils";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  Loader2,
  ShieldAlert,
  XCircle,
} from "lucide-react";

function extractError(err: unknown, fallback: string): string {
  const axiosErr = err as { response?: { data?: { message?: string } } };
  return axiosErr?.response?.data?.message || fallback;
}

const AdminImportDetailView = () => {
  const params = useParams<{ id: string }>();
  const importId = params?.id || "";

  const { user, isHydrated } = useAuthStore();
  const canAccessImports = hasAdminPermission(user, "IMPORTS");

  const [stockImport, setStockImport] = useState<StockImportData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const fetchDetail = useCallback(async () => {
    if (!user || !canAccessImports || !importId) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      const res = await importApi.getImportById(importId, user.id);
      setStockImport(res.stockImport);
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        text: extractError(err, "Không thể tải thông tin phiếu nhập kho!"),
      });
    } finally {
      setIsLoading(false);
    }
  }, [user, canAccessImports, importId]);

  useEffect(() => {
    if (!isHydrated) return;
    fetchDetail();
  }, [isHydrated, fetchDetail]);

  const handleAction = async (action: "CONFIRM" | "CANCEL") => {
    if (!user || !stockImport) return;
    const confirmMsg =
      action === "CONFIRM"
        ? `Xác nhận nhập hàng cho phiếu #${stockImport.code}? Số lượng các sản phẩm sẽ được cộng trực tiếp vào tồn kho.`
        : `Bạn chắc chắn muốn hủy phiếu #${stockImport.code}?`;
    if (!window.confirm(confirmMsg)) return;

    setIsProcessing(true);
    setFeedback(null);
    try {
      const res = await importApi.confirmImport(stockImport.id, user.id, action);
      setStockImport(res.stockImport);
      setFeedback({ type: "success", text: res.message });
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        text: extractError(err, "Không thể xử lý xác nhận nhập kho!"),
      });
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isHydrated || isLoading) {
    return (
      <div className="flex justify-center items-center py-32 text-zinc-500 text-sm">
        <Loader2 className="animate-spin mr-2" size={20} /> Đang tải chi tiết phiếu nhập kho...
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
            Bạn không có quyền Xác nhận nhập hàng
          </h2>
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

  if (!stockImport) {
    return (
      <div className="max-w-3xl mx-auto my-16 px-4 text-center space-y-4">
        <p className="text-red-600 font-semibold">
          {feedback?.text || "Không tìm thấy phiếu nhập kho!"}
        </p>
        <Link href="/admin/imports" className="text-sm text-blue-600 hover:underline">
          ← Quay lại danh sách phiếu nhập kho
        </Link>
      </div>
    );
  }

  const isDraft = stockImport.status === "DRAFT";

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6">
      <Link
        href="/admin/imports"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-500 hover:text-blue-600"
      >
        <ArrowLeft size={15} /> Quay lại Danh sách phiếu nhập kho
      </Link>

      {feedback && (
        <div
          className={`p-4 rounded-2xl border text-sm flex items-center gap-2 ${
            feedback.type === "success"
              ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300"
              : "bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900 text-red-600 dark:text-red-400"
          }`}
        >
          {feedback.type === "success" ? <CheckCircle2 size={17} /> : <XCircle size={17} />}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-zinc-100 dark:border-zinc-800">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <ClipboardCheck className="text-blue-600" size={24} />
              <h1 className="text-2xl font-extrabold font-mono text-zinc-900 dark:text-zinc-100">
                #{stockImport.code}
              </h1>
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold ${
                  stockImport.status === "CONFIRMED"
                    ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                    : stockImport.status === "CANCELLED"
                    ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                    : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                }`}
              >
                {stockImport.status === "CONFIRMED"
                  ? "Đã xác nhận nhập kho"
                  : stockImport.status === "CANCELLED"
                  ? "Đã hủy phiếu"
                  : "Chờ xác nhận nhập hàng"}
              </span>
            </div>
            <p className="text-xs text-zinc-500 mt-1.5">
              Ngày lập: {new Date(stockImport.createdAt).toLocaleString("vi-VN")} • Người lập:{" "}
              {stockImport.createdBy.name || stockImport.createdBy.email}
            </p>
            {stockImport.confirmedBy && stockImport.confirmedAt && (
              <p className="text-xs text-emerald-600 mt-1">
                Người xử lý: {stockImport.confirmedBy.name || stockImport.confirmedBy.email} (
                {new Date(stockImport.confirmedAt).toLocaleString("vi-VN")})
              </p>
            )}
          </div>

          <div className="text-left sm:text-right">
            <p className="text-xs text-zinc-500">Tổng giá trị nhập</p>
            <p className="text-2xl font-extrabold text-blue-600">
              {formatPrice(stockImport.totalCost)}
            </p>
          </div>
        </div>

        {/* Thông tin nhà cung cấp */}
        <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-sm space-y-1">
          <p className="font-bold text-zinc-900 dark:text-zinc-100">
            Nhà cung cấp: [{stockImport.supplier.code}] {stockImport.supplier.name}
          </p>
          {stockImport.supplier.phone && (
            <p className="text-xs text-zinc-500">SĐT: {stockImport.supplier.phone}</p>
          )}
          {stockImport.note && (
            <p className="text-xs italic text-zinc-500 pt-1">Ghi chú: {stockImport.note}</p>
          )}
        </div>

        {/* Bảng chi tiết các mặt hàng */}
        <div className="space-y-2.5">
          <h2 className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
            Danh sách sản phẩm kiểm đếm nhập kho ({stockImport.items.length} mặt hàng)
          </h2>

          <div className="divide-y divide-zinc-100 dark:divide-zinc-800 rounded-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
            {stockImport.items.map((item) => (
              <div
                key={item.id}
                className="p-4 bg-white dark:bg-zinc-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm"
              >
                <div className="min-w-0">
                  <Link
                    href={`/products/${item.product.slug}`}
                    className="font-bold text-zinc-900 dark:text-zinc-100 hover:text-blue-600"
                  >
                    {item.product.name}
                  </Link>
                  <p className="text-xs text-zinc-500">
                    {item.product.brand} • Tồn kho hiện tại:{" "}
                    <strong>{item.product.stockQuantity}</strong>
                  </p>
                </div>

                <div className="flex items-center gap-6 text-xs sm:text-sm shrink-0">
                  <div>
                    <span className="text-zinc-400 block text-[11px]">SL nhập</span>
                    <strong className="text-emerald-600">+{item.quantity}</strong>
                  </div>
                  <div>
                    <span className="text-zinc-400 block text-[11px]">Đơn giá nhập</span>
                    <strong>{formatPrice(item.importPrice)}</strong>
                  </div>
                  <div className="text-right">
                    <span className="text-zinc-400 block text-[11px]">Thành tiền</span>
                    <strong className="text-blue-600">
                      {formatPrice(item.quantity * item.importPrice)}
                    </strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Nút xác nhận nhập hàng / chỉnh sửa / hủy */}
        {isDraft && (
          <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
            <Link
              href={`/admin/imports/create?editId=${stockImport.id}`}
              className="px-4 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-sm font-semibold flex items-center gap-1.5"
            >
              <Edit3 size={15} /> Sửa chi tiết phiếu
            </Link>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => handleAction("CANCEL")}
                className="px-4 py-2.5 rounded-xl border border-red-300 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 text-sm font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <XCircle size={16} /> Hủy phiếu
              </button>
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => handleAction("CONFIRM")}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
              >
                {isProcessing ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <CheckCircle2 size={16} />
                )}
                <span>Xác nhận nhập hàng vào kho</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminImportDetailView;
