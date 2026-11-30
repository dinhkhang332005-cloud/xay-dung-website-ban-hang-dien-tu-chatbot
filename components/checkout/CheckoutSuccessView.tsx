"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAuthStore } from "@/stores/auth.store";
import { OrderData, orderApi } from "@/app/api_Client/order.api";
import { formatPrice } from "@/lib/utils";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ImagePlus,
  Loader2,
  MapPin,
  Package,
  QrCode,
  Receipt,
  RefreshCw,
  ShoppingBag,
  Upload,
} from "lucide-react";

const VIETQR_CONFIG = {
  bankId: "MB",
  bankName: "MB Bank (Ngân hàng Quân Đội)",
  accountNo: "0355074581",
  accountName: "PHAM DINH KHANG",
  displayName: "ELECTROSTORE (Phạm Đình Khang)",
};

const ORDER_STATUS_LABEL: Record<OrderData["status"], string> = {
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  PROCESSING: "Đang đóng gói",
  SHIPPING: "Đang giao hàng",
  DELIVERED: "Đã giao thành công",
  CANCELLED: "Đã hủy",
};

const CheckoutSuccessView = () => {
  const searchParams = useSearchParams();
  const orderNumber = searchParams.get("orderNumber") || "";
  const { user, isHydrated } = useAuthStore();

  const [order, setOrder] = useState<OrderData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  // State cho phần nạp ảnh biên lai chuyển khoản
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState("");
  const [uploadSuccess, setUploadSuccess] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  const fetchOrder = useCallback(async () => {
    if (!user || !orderNumber) return;
    try {
      const res = await orderApi.getOrderByNumber(orderNumber, user.id);
      setOrder(res.order);
    } catch (err: any) {
      setErrorMessage(
        err.response?.data?.message || "Không thể tải chi tiết đơn hàng!"
      );
    } finally {
      setIsLoading(false);
    }
  }, [user, orderNumber]);

  useEffect(() => {
    if (!isHydrated) return;
    if (!user || !orderNumber) {
      setIsLoading(false);
      return;
    }
    fetchOrder();
  }, [isHydrated, user, orderNumber, fetchOrder]);

  // Dọn dẹp URL xem trước khi đổi ảnh hoặc rời trang
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  // Tự động kiểm tra lại mỗi 4 giây khi đang chờ Người kiểm tra duyệt
  const reviewStatus = order?.payment?.metadata?.reviewStatus;
  useEffect(() => {
    if (
      !order ||
      order.payment?.method === "COD" ||
      order.payment?.status === "PAID" ||
      reviewStatus !== "PENDING_REVIEW"
    ) {
      return;
    }

    const timer = setInterval(() => {
      fetchOrder();
    }, 4000);

    return () => clearInterval(timer);
  }, [order, reviewStatus, fetchOrder]);

  const handleCopy = (label: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedField(label);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError("");
    setUploadSuccess("");
    const file = e.target.files?.[0];
    if (!file) return;

    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) {
      setUploadError("Chỉ chấp nhận ảnh định dạng JPG, PNG hoặc WebP!");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("Dung lượng ảnh tối đa là 5MB!");
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleUploadReceipt = async () => {
    if (!user || !order || !selectedFile) return;
    setUploadError("");
    setUploadSuccess("");
    setIsUploading(true);

    try {
      const res = await orderApi.uploadReceipt(order.orderNumber, user.id, selectedFile);
      setOrder(res.order);
      setUploadSuccess(res.message);
      setSelectedFile(null);
      setPreviewUrl(null);
    } catch (err: any) {
      setUploadError(
        err.response?.data?.message || "Tải ảnh biên lai thất bại. Vui lòng thử lại!"
      );
    } finally {
      setIsUploading(false);
    }
  };

  if (!isHydrated || isLoading) {
    return (
      <div className="flex justify-center items-center py-32 text-zinc-500 text-sm">
        <Loader2 className="animate-spin mr-2" size={20} /> Đang tải hóa đơn đặt hàng...
      </div>
    );
  }

  if (errorMessage || !order) {
    return (
      <div className="max-w-2xl mx-auto my-16 px-4 text-center">
        <div className="p-8 sm:p-12 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
          <h2 className="text-xl font-bold text-red-600 mb-2">Không tìm thấy thông tin đơn hàng</h2>
          <p className="text-sm text-zinc-500 mb-6">
            {errorMessage || "Đường dẫn mã đơn hàng không hợp lệ hoặc bạn chưa đăng nhập."}
          </p>
          <Link
            href="/products"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition"
          >
            Quay lại cửa hàng
          </Link>
        </div>
      </div>
    );
  }

  const isOnlinePayment = order.payment && order.payment.method !== "COD";
  const isPaid = order.payment?.status === "PAID";
  const isPendingReview = reviewStatus === "PENDING_REVIEW" && !isPaid;
  const isRejected = reviewStatus === "REJECTED" && !isPaid;
  const savedReceiptUrl = order.payment?.metadata?.receiptUrl;
  const rejectReason = order.payment?.metadata?.rejectReason;

  const vietQrUrl = `https://img.vietqr.io/image/${VIETQR_CONFIG.bankId}-${VIETQR_CONFIG.accountNo}-compact2.png?amount=${Math.round(order.totalAmount)}&addInfo=${encodeURIComponent(order.orderNumber)}&accountName=${encodeURIComponent(VIETQR_CONFIG.accountName)}`;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="p-6 sm:p-10 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
        {/* Header trạng thái */}
        <div className="text-center pb-8 border-b border-zinc-200 dark:border-zinc-800">
          <div
            className={`w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center ${
              isPendingReview
                ? "bg-amber-100 dark:bg-amber-950/60 text-amber-600"
                : isRejected
                ? "bg-red-100 dark:bg-red-950/60 text-red-600"
                : "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600"
            }`}
          >
            {isPendingReview ? (
              <Clock size={34} />
            ) : isRejected ? (
              <AlertTriangle size={34} />
            ) : (
              <CheckCircle2 size={36} />
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-100">
            {isPaid || !isOnlinePayment
              ? "Đặt hàng thành công!"
              : isPendingReview
              ? "Đang chờ người kiểm tra xác nhận"
              : isRejected
              ? "Biên lai chưa hợp lệ — Vui lòng nạp lại"
              : "Quét mã QR & Nạp ảnh chuyển khoản"}
          </h1>

          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-2">
            {isPaid || !isOnlinePayment
              ? "Cảm ơn bạn đã tin tưởng mua sắm tại ElectroStore. Đơn hàng của bạn đã được ghi nhận."
              : isPendingReview
              ? "Chúng tôi đã nhận được ảnh biên lai của bạn và chuyển tới nhân viên kiểm tra. Trang sẽ tự động cập nhật khi được duyệt!"
              : isRejected
              ? "Nhân viên kiểm tra đã từ chối biên lai trước đó. Vui lòng kiểm tra lý do bên dưới và gửi lại ảnh hợp lệ."
              : "Sau khi chuyển khoản theo mã QR bên dưới, bạn vui lòng tải ảnh biên lai thành công lên để nhân viên kiểm tra xác nhận."}
          </p>

          <div className="mt-4 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-900 text-blue-700 dark:text-blue-300 text-sm font-bold">
            <Receipt size={16} />
            <span>Mã đơn hàng: {order.orderNumber}</span>
          </div>
        </div>

        {/* Khung VietQR + Nạp ảnh biên lai (khi thanh toán online và chưa PAID) */}
        {isOnlinePayment && !isPaid && (
          <div className="my-6 space-y-5">
            {/* Thông báo bị từ chối (nếu có) */}
            {isRejected && rejectReason && (
              <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-sm text-red-700 dark:text-red-400 flex items-start gap-2.5">
                <AlertTriangle size={18} className="shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Lý do từ chối từ người kiểm tra:</p>
                  <p className="mt-0.5">{rejectReason}</p>
                </div>
              </div>
            )}

            {/* Khung chờ người kiểm tra duyệt */}
            {isPendingReview && (
              <div className="p-5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-amber-800 dark:text-amber-300 flex items-center gap-2">
                    <Clock size={16} className="animate-pulse" />
                    Đã chuyển biên lai tới người kiểm tra
                  </span>
                  <button
                    type="button"
                    onClick={fetchOrder}
                    className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw size={13} /> Kiểm tra ngay
                  </button>
                </div>

                {savedReceiptUrl && (
                  <div className="flex items-center gap-4 pt-1">
                    <a
                      href={savedReceiptUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="block w-24 h-24 rounded-xl overflow-hidden border border-amber-300 dark:border-amber-800 bg-white shrink-0"
                      title="Bấm để xem ảnh lớn"
                    >
                      <img
                        src={savedReceiptUrl}
                        alt="Biên lai đã gửi"
                        className="w-full h-full object-cover"
                      />
                    </a>
                    <div className="text-xs text-zinc-600 dark:text-zinc-400 space-y-1">
                      <p className="font-semibold text-zinc-800 dark:text-zinc-200">
                        Ảnh biên lai bạn đã nạp đang chờ đối soát.
                      </p>
                      <p>Nếu cần gửi lại ảnh rõ hơn, bạn vẫn có thể chọn ảnh mới ở khung bên dưới.</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Khung mã VietQR */}
            <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50/60 dark:from-blue-950/30 dark:to-indigo-950/20 border border-blue-200 dark:border-blue-900">
              <div className="flex items-center gap-2 text-blue-700 dark:text-blue-300 font-bold text-base mb-4">
                <QrCode size={20} />
                <span>Bước 1: Quét mã VietQR để chuyển khoản</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                <div className="md:col-span-5 flex justify-center">
                  <div className="bg-white p-3 rounded-2xl border border-zinc-200 shadow-sm">
                    <img
                      src={vietQrUrl}
                      alt={`Mã VietQR thanh toán đơn ${order.orderNumber}`}
                      className="w-52 h-52 object-contain"
                    />
                  </div>
                </div>

                <div className="md:col-span-7 space-y-2.5 text-sm">
                  <div className="flex justify-between items-center py-1.5 border-b border-blue-200/60 dark:border-blue-800/50">
                    <span className="text-zinc-500 dark:text-zinc-400">Ngân hàng:</span>
                    <span className="font-bold text-zinc-900 dark:text-zinc-100">{VIETQR_CONFIG.bankName}</span>
                  </div>
                  <div className="flex justify-between items-center py-1.5 border-b border-blue-200/60 dark:border-blue-800/50">
                    <span className="text-zinc-500 dark:text-zinc-400">Chủ tài khoản:</span>
                    <span className="font-bold text-zinc-900 dark:text-zinc-100">{VIETQR_CONFIG.displayName}</span>
                  </div>
                  <div className="flex justify-between items-center py-1.5 border-b border-blue-200/60 dark:border-blue-800/50">
                    <span className="text-zinc-500 dark:text-zinc-400">Số tài khoản:</span>
                    <button
                      type="button"
                      onClick={() => handleCopy("stk", VIETQR_CONFIG.accountNo)}
                      className="font-bold text-blue-700 dark:text-blue-300 flex items-center gap-1.5 hover:underline cursor-pointer"
                    >
                      <span>{VIETQR_CONFIG.accountNo}</span>
                      {copiedField === "stk" ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                    </button>
                  </div>
                  <div className="flex justify-between items-center py-1.5 border-b border-blue-200/60 dark:border-blue-800/50">
                    <span className="text-zinc-500 dark:text-zinc-400">Số tiền:</span>
                    <span className="font-extrabold text-red-600 dark:text-red-400">
                      {formatPrice(order.totalAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-1.5">
                    <span className="text-zinc-500 dark:text-zinc-400">Nội dung CK:</span>
                    <button
                      type="button"
                      onClick={() => handleCopy("note", order.orderNumber)}
                      className="font-bold text-blue-700 dark:text-blue-300 flex items-center gap-1.5 hover:underline cursor-pointer"
                    >
                      <span>{order.orderNumber}</span>
                      {copiedField === "note" ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Khung nạp ảnh biên lai chuyển khoản */}
            <div className="p-5 sm:p-6 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 space-y-4">
              <div className="flex items-center gap-2 font-bold text-base text-zinc-900 dark:text-zinc-100">
                <Upload size={18} className="text-blue-600" />
                <span>Bước 2: Nạp ảnh biên lai chuyển khoản để kiểm tra</span>
              </div>

              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Vui lòng chụp màn hình giao dịch chuyển khoản thành công (hiện rõ số tiền{" "}
                <strong>{formatPrice(order.totalAmount)}</strong> và nội dung{" "}
                <strong>{order.orderNumber}</strong>). Định dạng JPG, PNG hoặc WebP, tối đa 5MB.
              </p>

              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-blue-400 dark:border-blue-700 bg-white dark:bg-zinc-900 hover:bg-blue-50 dark:hover:bg-blue-950/30 text-sm font-semibold text-blue-600 dark:text-blue-400 cursor-pointer transition">
                  <ImagePlus size={18} />
                  <span>{selectedFile ? "Chọn ảnh khác" : "Chọn ảnh biên lai"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>

                {selectedFile && (
                  <span className="text-xs text-zinc-600 dark:text-zinc-400 truncate max-w-xs">
                    Đã chọn: <strong>{selectedFile.name}</strong>
                  </span>
                )}
              </div>

              {previewUrl && (
                <div className="pt-2 space-y-3">
                  <div className="w-48 h-48 rounded-2xl overflow-hidden border border-zinc-300 dark:border-zinc-700 bg-white">
                    <img
                      src={previewUrl}
                      alt="Xem trước biên lai"
                      className="w-full h-full object-contain"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={handleUploadReceipt}
                    className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold flex items-center gap-2 shadow-md shadow-blue-500/20 transition disabled:opacity-60 cursor-pointer"
                  >
                    {isUploading ? (
                      <>
                        <Loader2 className="animate-spin" size={16} />
                        <span>Đang gửi biên lai...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 size={16} />
                        <span>Gửi biên lai để kiểm tra</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {uploadError && (
                <p className="text-xs text-red-600 font-medium">{uploadError}</p>
              )}
              {uploadSuccess && (
                <p className="text-xs text-emerald-600 font-medium">{uploadSuccess}</p>
              )}
            </div>
          </div>
        )}

        {/* Thông tin nhận hàng & thanh toán */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-6 border-b border-zinc-200 dark:border-zinc-800 text-sm">
          <div className="space-y-1.5">
            <p className="font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
              <MapPin size={16} className="text-blue-600" /> Địa chỉ giao hàng
            </p>
            <p className="font-semibold text-zinc-800 dark:text-zinc-200">{order.recipientName}</p>
            <p className="text-zinc-600 dark:text-zinc-400">SĐT: {order.recipientPhone}</p>
            <p className="text-zinc-600 dark:text-zinc-400">{order.shippingAddress}</p>
            {order.note && (
              <p className="text-xs text-zinc-500 italic">Ghi chú: {order.note}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <p className="font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
              <Package size={16} className="text-blue-600" /> Trạng thái & Thanh toán
            </p>
            <p className="text-zinc-600 dark:text-zinc-400">
              Trạng thái đơn:{" "}
              <span className={`font-semibold ${order.status === "CONFIRMED" ? "text-emerald-600" : "text-amber-600"}`}>
                {ORDER_STATUS_LABEL[order.status]}
              </span>
            </p>
            <p className="text-zinc-600 dark:text-zinc-400">
              Phương thức:{" "}
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                {order.payment?.method === "COD"
                  ? "Thanh toán khi nhận hàng (COD)"
                  : "Chuyển khoản QR Code (VietQR)"}
              </span>
            </p>
            <p className="text-zinc-600 dark:text-zinc-400">
              Thanh toán:{" "}
              <span
                className={`font-semibold ${
                  isPaid
                    ? "text-emerald-600"
                    : isRejected
                    ? "text-red-600"
                    : "text-amber-600"
                }`}
              >
                {isPaid
                  ? "Đã thanh toán (Hợp lệ)"
                  : isPendingReview
                  ? "Chờ người kiểm tra duyệt"
                  : isRejected
                  ? "Bị từ chối — Cần nạp lại"
                  : "Chờ thanh toán"}
              </span>
            </p>
          </div>
        </div>

        {/* Chi tiết sản phẩm đã mua */}
        <div className="py-6 space-y-3 border-b border-zinc-200 dark:border-zinc-800">
          <h2 className="font-bold text-sm text-zinc-900 dark:text-zinc-100 uppercase tracking-wider">
            Chi tiết sản phẩm
          </h2>
          {order.items.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-4 text-sm">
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
              <span className="font-bold text-zinc-900 dark:text-zinc-100 shrink-0">
                {formatPrice(item.unitPrice * item.quantity)}
              </span>
            </div>
          ))}
        </div>

        {/* Tổng tiền */}
        <div className="pt-5 flex justify-between items-baseline">
          <span className="font-bold text-base text-zinc-900 dark:text-zinc-100">
            Tổng thanh toán:
          </span>
          <span className="text-2xl font-black text-red-600 dark:text-red-400">
            {formatPrice(order.totalAmount)}
          </span>
        </div>

        {/* Nút điều hướng */}
        <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/products"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-lg shadow-blue-500/25 transition"
          >
            <ShoppingBag size={16} />
            <span>Tiếp tục mua sắm</span>
          </Link>
          <Link
            href="/orders"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-sm font-semibold transition"
          >
            <span>Xem đơn hàng của tôi</span>
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default CheckoutSuccessView;
