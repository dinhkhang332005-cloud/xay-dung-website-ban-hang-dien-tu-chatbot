"use client";

import Link from "next/link";
import { ProductItem } from "@/app/api_Client/product.api";
import { formatPrice } from "@/lib/utils";
import { ShieldCheck, Sparkles } from "lucide-react";

interface ProductCardProps {
  product: ProductItem;
}

const FALLBACK_PRODUCT_IMAGE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600"><rect width="800" height="600" fill="#f4f4f5"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#71717a" font-family="sans-serif" font-size="28" font-weight="600">ElectroStore</text></svg>'
  );

const ProductCard = ({ product }: ProductCardProps) => {
  // Tính phần trăm giảm giá nếu có giá gốc
  const discountPercent =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group flex flex-col bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden hover:shadow-xl hover:border-blue-500/50 transition-all duration-300"
    >
      {/* Khung ảnh sản phẩm */}
      <div className="relative aspect-[4/3] w-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
        <img
          src={product.images[0] || FALLBACK_PRODUCT_IMAGE}
          alt={product.name}
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
          }}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />

        {/* Nhãn giảm giá góc trái */}
        {discountPercent > 0 && (
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-red-600 text-white text-xs font-bold shadow">
            -{discountPercent}%
          </span>
        )}

        {/* Nhãn nổi bật hoặc Hết hàng góc phải */}
        {product.stockQuantity === 0 ? (
          <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-zinc-900/80 text-white text-xs font-medium">
            Hết hàng
          </span>
        ) : product.isFeatured ? (
          <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-amber-500 text-white text-xs font-bold flex items-center gap-1 shadow">
            <Sparkles size={12} /> Nổi bật
          </span>
        ) : null}
      </div>

      {/* Nội dung thông tin bên dưới */}
      <div className="p-4 flex flex-col flex-1">
        {/* Danh mục & Thương hiệu */}
        <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 mb-1.5">
          <span className="font-medium text-blue-600 dark:text-blue-400">{product.category.name}</span>
          <span className="uppercase tracking-wide font-semibold">{product.brand}</span>
        </div>

        {/* Tên sản phẩm (giới hạn tối đa 2 dòng để các thẻ đều nhau) */}
        <h3 className="font-semibold text-zinc-900 dark:text-zinc-100 text-sm sm:text-base line-clamp-2 group-hover:text-blue-600 transition min-h-[2.75rem]">
          {product.name}
        </h3>

        {/* Tóm tắt 2 thông số kỹ thuật nổi bật trên 1 dòng để các thẻ đều tăm tắp */}
        {product.specifications && product.specifications.length > 0 && (
          <div className="flex items-center gap-1.5 mt-2.5 overflow-hidden">
            {product.specifications.slice(0, 2).map((spec) => (
              <span
                key={spec.id}
                className="text-[11px] px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 truncate min-w-0"
                title={`${spec.specKey}: ${spec.specValue}`}
              >
                {spec.specValue}
              </span>
            ))}
          </div>
        )}

        {/* Giá bán & Bảo hành (Đẩy xuống đáy thẻ) */}
        <div className="mt-auto pt-4">
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="text-lg font-extrabold text-red-600 dark:text-red-400">
              {formatPrice(product.price)}
            </span>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="text-xs text-zinc-400 line-through">
                {formatPrice(product.originalPrice)}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between mt-2 text-xs text-zinc-500 dark:text-zinc-400">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck size={14} className="text-emerald-600" />
              BH {product.warrantyMonths} tháng
            </span>
            <span>Còn {product.stockQuantity} sp</span>
          </div>
        </div>
      </div>
    </Link>
  );
};

export default ProductCard;