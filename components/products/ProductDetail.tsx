"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ProductItem, productApi } from "@/app/api_Client/product.api";
import { reviewApi } from "@/app/api_Client/review.api";
import { chatApi } from "@/app/api_Client/chat.api";
import { useAuthStore } from "@/stores/auth.store";
import { useCartStore } from "@/stores/cart.store";
import { formatPrice } from "@/lib/utils";
import {
  ArrowLeft,
  CheckCircle2,
  Cpu,
  Loader2,
  Minus,
  PackageCheck,
  Plus,
  Send,
  ShieldCheck,
  ShoppingCart,
  Star,
  Trash2,
} from "lucide-react";

const ProductDetail = () => {
  const router = useRouter();
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;

  const { user } = useAuthStore();
  const { addToCart } = useCartStore();

  const [product, setProduct] = useState<(ProductItem & { reviews: any[] }) | null>(null);
  const [selectedImage, setSelectedImage] = useState<string>("");
  const [quantity, setQuantity] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [cartNotice, setCartNotice] = useState("");

  // State cho phần Đánh giá sản phẩm
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const [reviewSuccess, setReviewSuccess] = useState("");

  useEffect(() => {
    if (!slug) return;
    setIsLoading(true);
    setErrorMessage("");

    productApi
      .getProductBySlug(slug)
      .then((res) => {
        setProduct(res.product);
        setSelectedImage(res.product.images[0] || "");

        // Ghi nhận hành vi xem sản phẩm vào nhật ký để AI gợi ý sát nhu cầu
        chatApi
          .logBehavior({
            userId: user?.id,
            action: "XEM_SAN_PHAM",
            details: {
              productId: res.product.id,
              productName: res.product.name,
              brand: res.product.brand,
              price: res.product.price,
            },
          })
          .catch(() => {});
      })
      .catch((err) => {
        setErrorMessage(
          err.response?.data?.message || "Không tìm thấy thông tin sản phẩm này!"
        );
      })
      .finally(() => setIsLoading(false));
  }, [slug]);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-32 text-zinc-500 text-sm">
        <Loader2 className="animate-spin mr-2" size={20} /> Đang tải chi tiết sản phẩm...
      </div>
    );
  }

  if (errorMessage || !product) {
    return (
      <div className="max-w-2xl mx-auto my-20 p-8 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 text-center">
        <h2 className="text-xl font-bold text-red-600 mb-2">Không tìm thấy sản phẩm</h2>
        <p className="text-sm text-zinc-500 mb-6">{errorMessage}</p>
        <Link
          href="/products"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-xl transition"
        >
          <ArrowLeft size={16} /> Quay lại cửa hàng
        </Link>
      </div>
    );
  }

  const discountPercent =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  // Xử lý thêm vào giỏ hàng THẬT kết nối với API & Zustand Store
  const handleAddToCart = async () => {
    // 1. Kiểm tra đăng nhập
    if (!user) {
      if (
        confirm(
          "Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng! Bạn có muốn đến trang đăng nhập ngay không?"
        )
      ) {
        router.push("/login");
      }
      return;
    }

    try {
      setIsAdding(true);
      setCartNotice("");

      // 2. Gọi hàm addToCart từ Zustand Store (tự động gọi API và cập nhật Header)
      const res = await addToCart(user.id, product.id, quantity);

      if (res.success) {
        setCartNotice(res.message);
        setTimeout(() => setCartNotice(""), 4000); // Ẩn thông báo sau 4 giây
      } else {
        alert(res.message);
      }
    } finally {
      setIsAdding(false);
    }
  };

  // Tính điểm đánh giá trung bình
  const averageRating =
    product.reviews.length > 0
      ? (
          product.reviews.reduce((sum: number, rev: any) => sum + Number(rev.rating || 0), 0) /
          product.reviews.length
        ).toFixed(1)
      : null;

  const hasUserReviewed = Boolean(
    user && product.reviews.some((rev: any) => rev.userId === user.id || rev.user?.id === user.id)
  );

  // Xử lý gửi đánh giá mới
  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      if (confirm("Vui lòng đăng nhập để gửi đánh giá! Bạn có muốn chuyển sang trang đăng nhập không?")) {
        router.push("/login");
      }
      return;
    }

    setReviewError("");
    setReviewSuccess("");
    setIsSubmittingReview(true);

    try {
      const res = await reviewApi.createReview({
        userId: user.id,
        productId: product.id,
        rating,
        comment: comment.trim(),
      });

      setProduct((prev) =>
        prev ? { ...prev, reviews: [res.review, ...prev.reviews] } : prev
      );
      setComment("");
      setRating(5);
      setReviewSuccess(res.message);
    } catch (err: any) {
      setReviewError(
        err.response?.data?.message || "Không thể gửi đánh giá lúc này!"
      );
    } finally {
      setIsSubmittingReview(false);
    }
  };

  // Xử lý xóa đánh giá (chính chủ hoặc ADMIN)
  const handleDeleteReview = async (reviewId: string) => {
    if (!user) return;
    if (!confirm("Bạn có chắc muốn xóa đánh giá này không?")) return;

    try {
      await reviewApi.deleteReview(reviewId, user.id);
      setProduct((prev) =>
        prev
          ? { ...prev, reviews: prev.reviews.filter((r: any) => r.id !== reviewId) }
          : prev
      );
    } catch (err: any) {
      alert(err.response?.data?.message || "Không thể xóa đánh giá!");
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Đường dẫn điều hướng (Breadcrumb) */}
      <nav className="flex items-center gap-2 text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mb-6">
        <Link href="/" className="hover:text-blue-600 transition">Trang chủ</Link>
        <span>/</span>
        <Link href="/products" className="hover:text-blue-600 transition">Sản phẩm</Link>
        <span>/</span>
        <Link
          href={`/products?category=${product.category.slug}`}
          className="hover:text-blue-600 transition"
        >
          {product.category.name}
        </Link>
        <span>/</span>
        <span className="text-zinc-900 dark:text-zinc-100 font-medium truncate">{product.name}</span>
      </nav>

      {/* Khối chính: Ảnh bên trái - Giá & Đặt mua bên phải */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 bg-white dark:bg-zinc-900 p-6 sm:p-8 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
        {/* Cột Trái: Bộ sưu tập ảnh */}
        <div className="lg:col-span-5 space-y-4">
          <div className="aspect-square w-full rounded-2xl overflow-hidden bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700">
            <img
              src={selectedImage || "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800"}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          </div>

          {product.images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImage(img)}
                  className={`w-20 h-20 rounded-xl overflow-hidden border-2 shrink-0 transition ${
                    selectedImage === img
                      ? "border-blue-600"
                      : "border-zinc-200 dark:border-zinc-700 opacity-70 hover:opacity-100"
                  }`}
                >
                  <img src={img} alt={`${product.name} ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Cột Phải: Thông tin mua hàng */}
        <div className="lg:col-span-7 flex flex-col">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-md bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-xs font-bold uppercase">
              {product.brand}
            </span>
            <span className="text-xs text-zinc-500">{product.category.name}</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-100 leading-tight">
            {product.name}
          </h1>

          {/* Khung Giá bán */}
          <div className="mt-5 p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800">
            <div className="flex items-baseline gap-3 flex-wrap">
              <span className="text-3xl font-extrabold text-red-600 dark:text-red-400">
                {formatPrice(product.price)}
              </span>
              {product.originalPrice && product.originalPrice > product.price && (
                <>
                  <span className="text-base text-zinc-400 line-through">
                    {formatPrice(product.originalPrice)}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-red-600 text-white text-xs font-bold">
                    Tiết kiệm {discountPercent}%
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Cam kết Bảo hành & Kho hàng */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-5 text-sm">
            <div className="flex items-center gap-2.5 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800">
              <ShieldCheck className="text-emerald-600 shrink-0" size={20} />
              <span>Bảo hành chính hãng <strong>{product.warrantyMonths} tháng</strong></span>
            </div>
            <div className="flex items-center gap-2.5 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800">
              <PackageCheck className="text-blue-600 shrink-0" size={20} />
              <span>
                Tình trạng:{" "}
                <strong className={product.stockQuantity > 0 ? "text-emerald-600" : "text-red-600"}>
                  {product.stockQuantity > 0 ? `Còn ${product.stockQuantity} sản phẩm` : "Tạm hết hàng"}
                </strong>
              </span>
            </div>
          </div>

          {/* Mô tả ngắn */}
          <p className="mt-5 text-sm sm:text-base text-zinc-600 dark:text-zinc-300 leading-relaxed">
            {product.description}
          </p>

          {/* Bộ chọn số lượng & Nút Thêm vào giỏ */}
          <div className="mt-auto pt-6 space-y-4">
            <div className="flex items-center gap-4">
              <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Số lượng:</span>
              <div className="flex items-center border border-zinc-300 dark:border-zinc-700 rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-2.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
                >
                  <Minus size={16} />
                </button>
                <span className="px-4 text-sm font-bold">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(product.stockQuantity || 1, q + 1))}
                  className="p-2.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>

            {/* Thông báo xanh lá khi thêm vào giỏ thành công */}
            {cartNotice && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-sm text-emerald-700 dark:text-emerald-400 flex items-center gap-2 animate-in fade-in duration-300">
                <CheckCircle2 size={18} className="shrink-0" />
                <span>{cartNotice}</span>
              </div>
            )}

            <button
              type="button"
              disabled={product.stockQuantity === 0 || isAdding}
              onClick={handleAddToCart}
              className="w-full py-3.5 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-base flex items-center justify-center gap-2 shadow-lg shadow-blue-500/25 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isAdding ? (
                <>
                  <Loader2 className="animate-spin" size={20} />
                  <span>Đang thêm vào giỏ...</span>
                </>
              ) : (
                <>
                  <ShoppingCart size={20} />
                  <span>{product.stockQuantity > 0 ? "Thêm vào giỏ hàng" : "Sản phẩm đã hết hàng"}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Khối dưới: Bảng Thông số kỹ thuật & Đánh giá */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-8">
        {/* Bảng Thông số kỹ thuật */}
        <div className="lg:col-span-7 bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800">
          <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2 mb-4">
            <Cpu className="text-blue-600" size={20} /> Thông số kỹ thuật chi tiết
          </h2>
          {product.specifications.length === 0 ? (
            <p className="text-sm text-zinc-500">Đang cập nhật thông số kỹ thuật.</p>
          ) : (
            <div className="rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-800">
              {product.specifications.map((spec, index) => (
                <div
                  key={spec.id}
                  className={`grid grid-cols-3 p-3.5 text-sm ${
                    index % 2 === 0
                      ? "bg-zinc-50 dark:bg-zinc-950/50"
                      : "bg-white dark:bg-zinc-900"
                  }`}
                >
                  <span className="font-medium text-zinc-500 dark:text-zinc-400">{spec.specKey}</span>
                  <span className="col-span-2 font-semibold text-zinc-900 dark:text-zinc-100">
                    {spec.specValue}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Đánh giá khách hàng */}
        <div className="lg:col-span-5 bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Star className="text-amber-500 fill-amber-500" size={20} />
              <span>Đánh giá ({product.reviews.length})</span>
            </h2>
            {averageRating && (
              <span className="px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-600 dark:text-amber-400 text-xs font-extrabold">
                ★ {averageRating} / 5.0
              </span>
            )}
          </div>

          {/* Form viết đánh giá */}
          {!user ? (
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-600 dark:text-zinc-400 flex items-center justify-between gap-3">
              <span>Đăng nhập để chia sẻ cảm nhận của bạn về sản phẩm này.</span>
              <Link
                href="/login"
                className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold shrink-0 transition"
              >
                Đăng nhập
              </Link>
            </div>
          ) : hasUserReviewed ? (
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-700 dark:text-emerald-400 font-medium">
              Bạn đã đánh giá sản phẩm này. Cảm ơn đóng góp của bạn!
            </div>
          ) : (
            <form
              onSubmit={handleSubmitReview}
              className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Chọn mức độ hài lòng:
                </span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((starValue) => {
                    const active = starValue <= (hoverRating || rating);
                    return (
                      <button
                        key={starValue}
                        type="button"
                        onMouseEnter={() => setHoverRating(starValue)}
                        onMouseLeave={() => setHoverRating(0)}
                        onClick={() => setRating(starValue)}
                        className="p-0.5 cursor-pointer transition-transform hover:scale-110"
                        title={`${starValue} sao`}
                      >
                        <Star
                          size={18}
                          className={
                            active
                              ? "text-amber-400 fill-amber-400"
                              : "text-zinc-300 dark:text-zinc-700"
                          }
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              <textarea
                rows={2}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Chia sẻ trải nghiệm sử dụng thực tế của bạn (tùy chọn)..."
                className="w-full px-3 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />

              {reviewError && <p className="text-xs text-red-600">{reviewError}</p>}
              {reviewSuccess && <p className="text-xs text-emerald-600">{reviewSuccess}</p>}

              <button
                type="submit"
                disabled={isSubmittingReview}
                className="w-full py-2 px-4 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:opacity-90 text-xs font-bold flex items-center justify-center gap-1.5 transition disabled:opacity-60 cursor-pointer"
              >
                {isSubmittingReview ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Đang gửi...</span>
                  </>
                ) : (
                  <>
                    <Send size={14} />
                    <span>Gửi đánh giá</span>
                  </>
                )}
              </button>
            </form>
          )}

          {/* Danh sách đánh giá */}
          {product.reviews.length === 0 ? (
            <p className="text-sm text-zinc-500">
              Chưa có đánh giá nào. Hãy là người đầu tiên đánh giá sản phẩm này!
            </p>
          ) : (
            <div className="space-y-4 max-h-96 overflow-y-auto pr-1">
              {product.reviews.map((rev: any) => {
                const canDelete =
                  user &&
                  (rev.userId === user.id || rev.user?.id === user.id || user.role === "ADMIN");
                return (
                  <div
                    key={rev.id}
                    className="pb-4 border-b border-zinc-100 dark:border-zinc-800 last:border-0"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">
                          {rev.user?.name || "Khách hàng"}
                        </span>
                        {rev.createdAt && (
                          <span className="text-[11px] text-zinc-400 ml-2">
                            {new Date(rev.createdAt).toLocaleDateString("vi-VN")}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-xs text-amber-500 font-bold">★ {rev.rating}/5</span>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDeleteReview(rev.id)}
                            className="p-1 text-zinc-400 hover:text-red-600 transition cursor-pointer"
                            title="Xóa đánh giá"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </div>
                    {rev.comment && (
                      <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1.5 leading-relaxed">
                        {rev.comment}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;