"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth.store";
import { useCartStore } from "@/stores/cart.store";
import { orderApi } from "@/app/api_Client/order.api";
import { formatPrice } from "@/lib/utils";
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  CheckCircle2,
  CreditCard,
  Loader2,
  MapPin,
  Phone,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  User as UserIcon,
} from "lucide-react";

const CheckoutView = () => {
  const router = useRouter();
  const { user, isHydrated } = useAuthStore();
  const { cart, isLoading: isCartLoading, fetchCart, resetCart } = useCartStore();

  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [note, setNote] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "VNPAY">("COD");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  // Tự động điền sẵn thông tin từ hồ sơ người dùng (nếu đã lưu)
  useEffect(() => {
    if (user) {
      setRecipientName((prev) => prev || user.name || "");
      setRecipientPhone((prev) => prev || user.phoneNumber || "");
      setShippingAddress((prev) => prev || user.address || "");
    }
  }, [user]);

  // Tải giỏ hàng mới nhất khi vào trang thanh toán
  useEffect(() => {
    if (user?.id) {
      fetchCart(user.id);
    }
  }, [user?.id, fetchCart]);

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setErrorMessage("");
    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const res = await orderApi.createOrder({
        userId: user.id,
        recipientName: recipientName.trim(),
        recipientPhone: recipientPhone.trim(),
        shippingAddress: shippingAddress.trim(),
        note: note.trim(),
        paymentMethod,
      });

      // Giữ trạng thái đang chuyển hướng để không nháy màn hình giỏ trống
      setIsRedirecting(true);
      resetCart();
      router.push(`/checkout/success?orderNumber=${encodeURIComponent(res.order.orderNumber)}`);
    } catch (error: any) {
      const data = error.response?.data;
      setErrorMessage(data?.message || "Đặt hàng không thành công. Vui lòng kiểm tra lại!");
      if (data?.errors) {
        setFieldErrors(data.errors);
      }
      setIsSubmitting(false);
    }
  };

  if (!isHydrated || isRedirecting || (isCartLoading && !cart)) {
    return (
      <div className="flex justify-center items-center py-32 text-zinc-500 text-sm">
        <Loader2 className="animate-spin mr-2" size={20} />
        {isRedirecting ? "Đang hoàn tất đơn hàng..." : "Đang tải thông tin thanh toán..."}
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto my-16 px-4 text-center">
        <div className="p-8 sm:p-12 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
          <div className="w-16 h-16 mx-auto mb-5 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center">
            <ShoppingBag size={32} />
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-zinc-900 dark:text-zinc-100">
            Vui lòng đăng nhập để đặt hàng
          </h2>
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
            Bạn cần đăng nhập tài khoản để xác nhận thông tin giao hàng và theo dõi đơn hàng.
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

  if (!cart || cart.items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto my-16 px-4 text-center">
        <div className="p-8 sm:p-12 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
          <div className="w-20 h-20 mx-auto mb-5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-400 flex items-center justify-center">
            <ShoppingBag size={36} />
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-zinc-900 dark:text-zinc-100">
            Giỏ hàng của bạn đang trống
          </h2>
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
            Hãy thêm sản phẩm vào giỏ hàng trước khi tiến hành thanh toán nhé.
          </p>
          <div className="mt-8">
            <Link
              href="/products"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold transition"
            >
              <ArrowLeft size={16} /> Quay lại mua sắm
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="mb-8">
        <Link
          href="/cart"
          className="inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-blue-600 transition mb-3"
        >
          <ArrowLeft size={16} /> Quay lại giỏ hàng
        </Link>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-100">
          Thanh toán & Đặt hàng
        </h1>
      </div>

      {errorMessage && (
        <div className="mb-6 p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-400 text-sm flex items-center gap-2.5">
          <AlertCircle size={18} className="shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmitOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* CỘT TRÁI (7/12): Thông tin giao hàng & Phương thức thanh toán */}
        <div className="lg:col-span-7 space-y-6">
          {/* Khối 1: Thông tin người nhận */}
          <div className="p-6 sm:p-7 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-5">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <MapPin size={20} className="text-blue-600" />
              Thông tin nhận hàng
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Họ tên người nhận <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <UserIcon size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="text"
                    required
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder="Nguyễn Văn A"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                {fieldErrors.recipientName && (
                  <p className="text-xs text-red-500 mt-1">{fieldErrors.recipientName[0]}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Số điện thoại <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Phone size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="tel"
                    required
                    value={recipientPhone}
                    onChange={(e) => setRecipientPhone(e.target.value)}
                    placeholder="0901234567"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                {fieldErrors.recipientPhone && (
                  <p className="text-xs text-red-500 mt-1">{fieldErrors.recipientPhone[0]}</p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Địa chỉ giao hàng chi tiết <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                placeholder="Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/thành phố..."
                className="w-full px-4 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {fieldErrors.shippingAddress && (
                <p className="text-xs text-red-500 mt-1">{fieldErrors.shippingAddress[0]}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Ghi chú cho đơn hàng (tùy chọn)
              </label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="VD: Giao hàng giờ hành chính, gọi trước khi đến..."
                className="w-full px-4 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />
            </div>
          </div>

          {/* Khối 2: Phương thức thanh toán */}
          <div className="p-6 sm:p-7 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <CreditCard size={20} className="text-blue-600" />
              Phương thức thanh toán
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Lựa chọn COD */}
              <button
                type="button"
                onClick={() => setPaymentMethod("COD")}
                className={`p-4 rounded-2xl border-2 text-left transition flex items-start gap-3 cursor-pointer ${
                  paymentMethod === "COD"
                    ? "border-blue-600 bg-blue-50/70 dark:bg-blue-950/30"
                    : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300"
                }`}
              >
                <Banknote
                  size={22}
                  className={paymentMethod === "COD" ? "text-blue-600 shrink-0 mt-0.5" : "text-zinc-400 shrink-0 mt-0.5"}
                />
                <div>
                  <p className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
                    Thanh toán khi nhận hàng (COD)
                  </p>
                  <p className="text-xs text-zinc-500 mt-1">
                    Kiểm tra máy nguyên seal rồi thanh toán tiền mặt cho Shipper.
                  </p>
                </div>
              </button>

              {/* Lựa chọn Thanh toán QR Code (VietQR) */}
              <button
                type="button"
                onClick={() => setPaymentMethod("VNPAY")}
                className={`p-4 rounded-2xl border-2 text-left transition flex items-start gap-3 cursor-pointer ${
                  paymentMethod === "VNPAY"
                    ? "border-blue-600 bg-blue-50/70 dark:bg-blue-950/30"
                    : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300"
                }`}
              >
                <QrCode
                  size={22}
                  className={paymentMethod === "VNPAY" ? "text-blue-600 shrink-0 mt-0.5" : "text-zinc-400 shrink-0 mt-0.5"}
                />
                <div>
                  <p className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
                    Thanh toán QR Code (VietQR)
                  </p>
                  <p className="text-xs text-zinc-500 mt-1">
                    Mã QR chuyển khoản MB Bank (kèm sẵn số tiền & mã đơn) sẽ hiện ra ngay sau khi bấm đặt hàng.
                  </p>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* CỘT PHẢI (5/12): Tóm tắt đơn hàng & Nút Đặt hàng */}
        <div className="lg:col-span-5 sticky top-24">
          <div className="p-6 sm:p-7 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 pb-4 border-b border-zinc-200 dark:border-zinc-800">
              Đơn hàng của bạn ({cart.totalItems} sản phẩm)
            </h2>

            {/* Danh sách sản phẩm thu gọn */}
            <div className="py-4 space-y-3 max-h-72 overflow-y-auto pr-1">
              {cart.items.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 text-sm">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={item.product.images[0] || "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800"}
                      alt={item.product.name}
                      className="w-12 h-12 rounded-xl object-cover border border-zinc-200 dark:border-zinc-700 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-medium text-zinc-900 dark:text-zinc-100 truncate">
                        {item.product.name}
                      </p>
                      <p className="text-xs text-zinc-500">Số lượng: {item.quantity}</p>
                    </div>
                  </div>
                  <span className="font-bold text-zinc-900 dark:text-zinc-100 shrink-0">
                    {formatPrice(item.subtotal)}
                  </span>
                </div>
              ))}
            </div>

            {/* Tổng tiền */}
            <div className="py-4 border-t border-zinc-200 dark:border-zinc-800 space-y-2.5 text-sm">
              <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                <span>Tạm tính:</span>
                <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                  {formatPrice(cart.totalPrice)}
                </span>
              </div>
              <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                <span>Phí vận chuyển:</span>
                <span className="font-semibold text-emerald-600">Miễn phí</span>
              </div>
              <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex justify-between items-baseline">
                <span className="font-bold text-base text-zinc-900 dark:text-zinc-100">Tổng thanh toán:</span>
                <span className="text-2xl font-black text-red-600 dark:text-red-400">
                  {formatPrice(cart.totalPrice)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full mt-2 py-3.5 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-base flex items-center justify-center gap-2 shadow-lg shadow-blue-500/25 transition disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="animate-spin" size={20} />
                  <span>Đang xử lý đơn hàng...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={20} />
                  <span>Xác nhận đặt hàng</span>
                </>
              )}
            </button>

            <div className="mt-5 pt-4 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-center gap-2 text-xs text-zinc-500">
              <ShieldCheck size={16} className="text-emerald-600 shrink-0" />
              <span>Thông tin thanh toán được bảo mật an toàn</span>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default CheckoutView;
