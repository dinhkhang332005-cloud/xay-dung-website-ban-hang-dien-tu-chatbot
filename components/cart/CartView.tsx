"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth.store";
import { useCartStore } from "@/stores/cart.store";
import { formatPrice } from "@/lib/utils";
import {
  ArrowLeft,
  ArrowRight,
  Loader2,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
} from "lucide-react";

const CartView = () => {
  const router = useRouter();
  const { user, isHydrated } = useAuthStore();
  const { cart, isLoading, fetchCart, updateQuantity, removeItem, clearCart } = useCartStore();

  const [operatingItemId, setOperatingItemId] = useState<string | null>(null);

  // Tải lại giỏ hàng mới nhất khi mở trang
  useEffect(() => {
    if (user?.id) {
      fetchCart(user.id);
    }
  }, [user?.id, fetchCart]);

  // Xử lý tăng / giảm số lượng
  const handleQuantityChange = async (itemId: string, currentQuantity: number, delta: number, stockQuantity: number) => {
    if (!user) return;
    const newQuantity = currentQuantity + delta;

    if (newQuantity < 1) return;
    if (newQuantity > stockQuantity) {
      alert(`Xin lỗi, sản phẩm này trong kho chỉ còn tối đa ${stockQuantity} cái!`);
      return;
    }

    setOperatingItemId(itemId);
    const res = await updateQuantity(user.id, itemId, newQuantity);
    setOperatingItemId(null);

    if (!res.success) {
      alert(res.message);
    }
  };

  // Xử lý xóa 1 món
  const handleRemoveItem = async (itemId: string, productName: string) => {
    if (!user) return;
    if (confirm(`Bạn có chắc muốn xóa "${productName}" khỏi giỏ hàng?`)) {
      setOperatingItemId(itemId);
      await removeItem(user.id, itemId);
      setOperatingItemId(null);
    }
  };

  // Xử lý xóa tất cả
  const handleClearCart = async () => {
    if (!user) return;
    if (confirm("Bạn có chắc chắn muốn làm trống toàn bộ giỏ hàng không?")) {
      await clearCart(user.id);
    }
  };

  // 1. Trạng thái đang tải dữ liệu xác thực
  if (!isHydrated) {
    return (
      <div className="flex justify-center items-center py-32 text-zinc-500 text-sm">
        <Loader2 className="animate-spin mr-2" size={20} /> Đang tải giỏ hàng...
      </div>
    );
  }

  // 2. Trạng thái người dùng chưa đăng nhập
  if (!user) {
    return (
      <div className="max-w-2xl mx-auto my-16 px-4 text-center">
        <div className="p-8 sm:p-12 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
          <div className="w-16 h-16 mx-auto mb-5 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center">
            <ShoppingBag size={32} />
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-zinc-900 dark:text-zinc-100">
            Vui lòng đăng nhập để xem giỏ hàng
          </h2>
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400 max-w-md mx-auto">
            Đăng nhập tài khoản để đồng bộ các sản phẩm bạn đã chọn và tiến hành đặt hàng an toàn.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/login"
              className="px-6 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition shadow-md shadow-blue-500/20"
            >
              Đăng nhập ngay
            </Link>
            <Link
              href="/products"
              className="px-6 py-2.5 rounded-full border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-sm font-medium transition"
            >
              Khám phá sản phẩm
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 3. Trạng thái giỏ hàng trống
  if (!cart || cart.items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto my-16 px-4 text-center">
        <div className="p-8 sm:p-12 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
          <div className="w-20 h-20 mx-auto mb-5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-400 flex items-center justify-center">
            <ShoppingBag size={36} />
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-zinc-900 dark:text-zinc-100">
            Giỏ hàng của bạn đang trống!
          </h2>
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400 max-w-md mx-auto">
            Có vẻ như bạn chưa chọn được thiết bị nào ưng ý. Hãy khám phá kho công nghệ chính hãng ngay bây giờ nhé!
          </p>
          <div className="mt-8">
            <Link
              href="/products"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-lg shadow-blue-500/25 transition"
            >
              <ArrowLeft size={16} /> Bắt đầu mua sắm
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 4. Màn hình giỏ hàng đầy đủ (Có sản phẩm)
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Tiêu đề & Nút làm trống */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-100">
            Giỏ hàng của bạn
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Đang có <strong className="text-zinc-800 dark:text-zinc-200">{cart.totalItems}</strong> món đồ công nghệ sẵn sàng đặt mua
          </p>
        </div>

        <button
          type="button"
          onClick={handleClearCart}
          className="self-start sm:self-auto text-xs text-red-600 hover:text-red-700 font-semibold px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900/50 hover:bg-red-50 dark:hover:bg-red-950/30 transition flex items-center gap-1.5"
        >
          <Trash2 size={14} /> Xóa tất cả
        </button>
      </div>

      {/* Bố cục 2 cột: Danh sách sản phẩm bên trái - Tóm tắt thanh toán bên phải */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* CỘT TRÁI (8/12): Danh sách món hàng */}
        <div className="lg:col-span-8 space-y-4">
          {cart.items.map((item) => (
            <div
              key={item.id}
              className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm"
            >
              {/* Ảnh & Tên sản phẩm */}
              <div className="flex items-center gap-4 flex-1 min-w-0">
                <Link
                  href={`/products/${item.product.slug}`}
                  className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 shrink-0"
                >
                  <img
                    src={item.product.images[0] || "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800"}
                    alt={item.product.name}
                    className="w-full h-full object-cover hover:scale-105 transition"
                  />
                </Link>

                <div className="min-w-0 flex-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                    {item.product.brand}
                  </span>
                  <Link
                    href={`/products/${item.product.slug}`}
                    className="block font-semibold text-zinc-900 dark:text-zinc-100 text-sm sm:text-base truncate hover:text-blue-600 transition"
                  >
                    {item.product.name}
                  </Link>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                      {formatPrice(item.product.price)}
                    </span>
                    {item.product.originalPrice && item.product.originalPrice > item.product.price && (
                      <span className="text-xs text-zinc-400 line-through">
                        {formatPrice(item.product.originalPrice)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Bộ điều khiển số lượng & Thành tiền & Nút xóa */}
              <div className="flex items-center justify-between sm:justify-end gap-6 w-full sm:w-auto pt-3 sm:pt-0 border-t sm:border-t-0 border-zinc-100 dark:border-zinc-800">
                {/* Bộ nút +/- */}
                <div className="flex items-center border border-zinc-300 dark:border-zinc-700 rounded-xl overflow-hidden bg-zinc-50 dark:bg-zinc-950">
                  <button
                    type="button"
                    disabled={operatingItemId === item.id || item.quantity <= 1}
                    onClick={() => handleQuantityChange(item.id, item.quantity, -1, item.product.stockQuantity)}
                    className="p-2 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400 transition disabled:opacity-40"
                    title="Giảm 1"
                  >
                    <Minus size={14} />
                  </button>

                  <span className="px-3 text-xs sm:text-sm font-bold min-w-[32px] text-center">
                    {operatingItemId === item.id ? (
                      <Loader2 size={14} className="animate-spin inline" />
                    ) : (
                      item.quantity
                    )}
                  </span>

                  <button
                    type="button"
                    disabled={operatingItemId === item.id || item.quantity >= item.product.stockQuantity}
                    onClick={() => handleQuantityChange(item.id, item.quantity, 1, item.product.stockQuantity)}
                    className="p-2 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400 transition disabled:opacity-40"
                    title="Tăng 1"
                  >
                    <Plus size={14} />
                  </button>
                </div>

                {/* Thành tiền riêng của món */}
                <div className="text-right min-w-[100px]">
                  <span className="text-sm sm:text-base font-extrabold text-red-600 dark:text-red-400">
                    {formatPrice(item.subtotal)}
                  </span>
                </div>

                {/* Nút Thùng rác để xóa */}
                <button
                  type="button"
                  onClick={() => handleRemoveItem(item.id, item.product.name)}
                  className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl transition"
                  title="Xóa món này"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          ))}

          {/* Nút quay lại xem tiếp sản phẩm */}
          <div className="pt-2">
            <Link
              href="/products"
              className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:underline"
            >
              <ArrowLeft size={16} /> Tiếp tục chọn thêm sản phẩm khác
            </Link>
          </div>
        </div>

        {/* CỘT PHẢI (4/12): Hộp Tóm tắt hóa đơn thanh toán */}
        <div className="lg:col-span-4 sticky top-24 space-y-4">
          <div className="p-6 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 pb-4 border-b border-zinc-200 dark:border-zinc-800">
              Tóm tắt đơn hàng
            </h2>

            <div className="py-4 space-y-3 text-sm">
              <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                <span>Tạm tính ({cart.totalItems} sản phẩm):</span>
                <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                  {formatPrice(cart.totalPrice)}
                </span>
              </div>

              <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                <span>Phí vận chuyển:</span>
                <span className="font-semibold text-emerald-600">Miễn phí (Toàn quốc)</span>
              </div>

              <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex justify-between items-baseline">
                <span className="font-bold text-base text-zinc-900 dark:text-zinc-100">Tổng thanh toán:</span>
                <span className="text-2xl font-black text-red-600 dark:text-red-400">
                  {formatPrice(cart.totalPrice)}
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 italic text-right">
                (Đã bao gồm thuế VAT 10% nếu có)
              </p>
            </div>

            {/* Nút Đặt hàng dẫn đến /checkout */}
            <Link
              href="/checkout"
              className="w-full mt-4 py-3.5 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-base flex items-center justify-center gap-2 shadow-lg shadow-blue-500/25 transition"
            >
              <span>Tiến hành đặt hàng</span>
              <ArrowRight size={18} />
            </Link>

            {/* Cam kết bán hàng */}
            <div className="mt-6 pt-4 border-t border-zinc-100 dark:border-zinc-800 space-y-2.5 text-xs text-zinc-500">
              <div className="flex items-center gap-2">
                <ShieldCheck size={16} className="text-emerald-600 shrink-0" />
                <span>Bảo hành chính hãng 100% toàn quốc</span>
              </div>
              <div className="flex items-center gap-2">
                <Truck size={16} className="text-blue-600 shrink-0" />
                <span>Giao hàng nhanh 2 giờ trong nội thành</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CartView;