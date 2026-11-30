"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { CategoryItem, ProductItem, productApi } from "@/app/api_Client/product.api";
import ProductCard from "@/components/products/ProductCard";
import {
  ArrowRight,
  BotMessageSquare,
  Cpu,
  Loader2,
  ShieldCheck,
  Sparkles,
  Truck,
  Zap,
} from "lucide-react";

const HomeShowcase = () => {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<ProductItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Gọi song song 2 API: Lấy 4 Danh mục + Lấy 4 Sản phẩm nổi bật
  useEffect(() => {
    Promise.all([
      productApi.getCategories(),
      productApi.getProducts({ featured: true, limit: 4 }),
    ])
      .then(([catRes, prodRes]) => {
        setCategories(catRes.categories || []);
        setFeaturedProducts(prodRes.products || []);
      })
      .catch((err) => console.error("Lỗi tải trang chủ:", err))
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-neutral-100 dark:bg-neutral-950 overflow-hidden">
      {/* 1. HERO BANNER FLAGSHIP */}
      <section className="relative overflow-hidden bg-gradient-to-br from-zinc-950 via-slate-900 to-blue-950 text-white py-20 sm:py-28 border-b border-zinc-800">
        {/* Ánh sáng tỏa huyền ảo phía sau */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col items-start">
          <span
            data-aos="fade-down"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 text-xs font-semibold tracking-wide uppercase mb-6 backdrop-blur-sm"
          >
            <Zap size={14} className="text-amber-400" /> Hệ thống bán lẻ thiết bị công nghệ 2026
          </span>

          <h1
            data-aos="fade-up"
            data-aos-delay="100"
            className="text-3xl sm:text-6xl font-extrabold tracking-tight max-w-3xl leading-tight"
          >
            Trải Nghiệm Công Nghệ Đỉnh Cao &{" "}
            <span className="bg-gradient-to-r from-blue-400 via-sky-300 to-indigo-300 bg-clip-text text-transparent">
              Trợ Lý AI Thông Minh
            </span>
          </h1>

          <p
            data-aos="fade-up"
            data-aos-delay="200"
            className="mt-5 text-base sm:text-xl text-zinc-300 max-w-2xl leading-relaxed"
          >
            Mua sắm MacBook, Laptop Gaming, Smartphone Flagship chính hãng. Tư vấn cấu hình trực tuyến 24/7 cùng Chatbot AI thế hệ mới.
          </p>

          <div data-aos="fade-up" data-aos-delay="300" className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              href="/products"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold text-sm sm:text-base hover:opacity-95 shadow-lg shadow-blue-500/25 transition"
            >
              <span>Khám phá sản phẩm</span>
              <ArrowRight size={18} />
            </Link>

            <Link
              href="/products?category=laptop"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold text-sm sm:text-base backdrop-blur-sm transition"
            >
              <Cpu size={18} className="text-blue-400" />
              <span>Laptop & MacBook</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 2. KHỐI 3 CAM KẾT DỊCH VỤ (Hiệu ứng bay lệch nhịp 100ms - 200ms - 300ms) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Thẻ 1: Giao hàng hỏa tốc */}
          <div
            data-aos="fade-up"
            data-aos-delay="100"
            className="bg-white dark:bg-zinc-900 p-5 rounded-2xl shadow-lg border border-zinc-200/80 dark:border-zinc-800 flex items-center gap-4 hover:-translate-y-1 transition-transform duration-300"
          >
            <div className="p-3.5 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 shrink-0">
              <Truck size={26} />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base text-zinc-900 dark:text-zinc-100">Giao hàng hỏa tốc</h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">Miễn phí nội thành cho đơn hàng từ 2 triệu</p>
            </div>
          </div>

          {/* Thẻ 2: Bảo hành chính hãng */}
          <div
            data-aos="fade-up"
            data-aos-delay="200"
            className="bg-white dark:bg-zinc-900 p-5 rounded-2xl shadow-lg border border-zinc-200/80 dark:border-zinc-800 flex items-center gap-4 hover:-translate-y-1 transition-transform duration-300"
          >
            <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 shrink-0">
              <ShieldCheck size={26} />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base text-zinc-900 dark:text-zinc-100">Bảo hành chính hãng</h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">1 đổi 1 trong 30 ngày nếu lỗi từ nhà sản xuất</p>
            </div>
          </div>

          {/* Thẻ 3: Trợ lý AI tư vấn */}
          <div
            data-aos="fade-up"
            data-aos-delay="300"
            className="bg-white dark:bg-zinc-900 p-5 rounded-2xl shadow-lg border border-zinc-200/80 dark:border-zinc-800 flex items-center gap-4 hover:-translate-y-1 transition-transform duration-300"
          >
            <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 shrink-0">
              <BotMessageSquare size={26} />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base text-zinc-900 dark:text-zinc-100">Trợ lý AI tư vấn</h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">Hỏi đáp cấu hình & so sánh giá thông minh 24/7</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. KHÁM PHÁ THEO DANH MỤC (Hiệu ứng zoom-in từng ô) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
        <div data-aos="fade-right" className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-100 tracking-tight">
              Danh mục công nghệ
            </h2>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Lựa chọn ngành hàng bạn quan tâm</p>
          </div>
          <Link
            href="/products"
            className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
          >
            Xem tất cả <ArrowRight size={16} />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {categories.map((cat, idx) => (
            <Link
              key={cat.id}
              href={`/products?category=${cat.slug}`}
              data-aos="zoom-in"
              data-aos-delay={(idx + 1) * 100}
              className="group bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 hover:border-blue-500 hover:shadow-lg transition-all duration-300 flex items-center gap-4"
            >
              <img
                src={cat.imageUrl || "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=400"}
                alt={cat.name}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src =
                    "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=400";
                }}
                className="w-16 h-16 rounded-xl object-cover shrink-0 bg-zinc-100 dark:bg-zinc-800 group-hover:scale-105 transition-transform"
              />
              <div className="min-w-0">
                <h3 className="font-bold text-sm sm:text-base text-zinc-900 dark:text-zinc-100 group-hover:text-blue-600 transition truncate">
                  {cat.name}
                </h3>
                <span className="inline-block mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  {cat._count?.products || 0} sản phẩm
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. SẢN PHẨM NỔI BẬT NHẤT */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div data-aos="fade-right" className="flex items-center justify-between mb-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1 rounded-md bg-amber-500 text-white">
                <Sparkles size={16} />
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-100 tracking-tight">
                Sản phẩm nổi bật
              </h2>
            </div>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
              Những dòng máy bán chạy nhất được tuyển chọn kỹ lưỡng
            </p>
          </div>

          <Link
            href="/products"
            className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
          >
            Đến cửa hàng <ArrowRight size={16} />
          </Link>
        </div>

        {isLoading ? (
          <div className="flex justify-center items-center py-20 text-zinc-500 text-sm">
            <Loader2 className="animate-spin mr-2" size={20} /> Đang tải sản phẩm nổi bật...
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredProducts.map((product, idx) => (
              <div key={product.id} data-aos="fade-up" data-aos-delay={(idx + 1) * 150}>
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 5. BANNER GIỚI THIỆU TRỢ LÝ AI (Bay từ dưới lên) */}
      <section data-aos="fade-up" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="p-8 sm:p-12 rounded-3xl bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white flex flex-col md:flex-row items-center justify-between gap-8 shadow-xl border border-blue-800/40">
          <div className="space-y-3 max-w-xl text-center md:text-left">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-semibold">
              <BotMessageSquare size={14} /> Trợ lý ảo ElectroAI
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold">
              Bạn phân vân chưa biết chọn máy nào?
            </h3>
            <p className="text-sm sm:text-base text-zinc-300">
              Hãy để Trợ lý AI phân tích nhu cầu học tập, chơi game, thiết kế đồ họa của bạn và đề xuất chiếc máy phù hợp nhất trong tầm giá!
            </p>
          </div>

          <Link
            href="/products"
            className="px-6 py-3.5 rounded-xl bg-white text-zinc-950 font-bold text-sm sm:text-base hover:bg-zinc-100 shadow-lg transition shrink-0"
          >
            Trải nghiệm ngay
          </Link>
        </div>
      </section>
    </div>
  );
};

export default HomeShowcase;