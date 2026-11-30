"use client";

import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { CategoryItem, ProductItem, productApi } from "@/app/api_Client/product.api";
import ProductCard from "./ProductCard";
import { Loader2, Search, SlidersHorizontal, X } from "lucide-react";

const ProductCatalog = () => {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") || "";
  const initialSearch = searchParams.get("search") || "";

  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Các trạng thái bộ lọc
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [appliedSearch, setAppliedSearch] = useState(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [sortBy, setSortBy] = useState<"newest" | "price_asc" | "price_desc">("newest");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // Đồng bộ bộ lọc khi URL query params thay đổi (VD: tìm kiếm từ thanh Header)
  useEffect(() => {
    const querySearch = searchParams.get("search") || "";
    const queryCategory = searchParams.get("category") || "";
    setSearchInput(querySearch);
    setAppliedSearch(querySearch);
    setSelectedCategory(queryCategory);
    setPage(1);
  }, [searchParams]);

  // Lấy danh sách danh mục 1 lần khi mở trang
  useEffect(() => {
    productApi
      .getCategories()
      .then((res) => setCategories(res.categories || []))
      .catch((err) => console.error("Lỗi tải danh mục:", err));
  }, []);

  // Hàm gọi API lấy danh sách sản phẩm theo bộ lọc hiện tại
  const fetchProducts = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await productApi.getProducts({
        search: appliedSearch || undefined,
        category: selectedCategory || undefined,
        sort: sortBy,
        page,
        limit: 8,
      });
      setProducts(res.products || []);
      setTotalPages(res.pagination?.totalPages || 1);
      setTotalItems(res.pagination?.total || 0);
    } catch (error) {
      console.error("Lỗi tải sản phẩm:", error);
    } finally {
      setIsLoading(false);
    }
  }, [appliedSearch, selectedCategory, sortBy, page]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // Xử lý khi bấm Tìm kiếm
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setAppliedSearch(searchInput.trim());
  };

  // Xóa hết bộ lọc
  const handleResetFilters = () => {
    setSearchInput("");
    setAppliedSearch("");
    setSelectedCategory("");
    setSortBy("newest");
    setPage(1);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Tiêu đề & Thanh công cụ Tìm kiếm + Sắp xếp */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-100">
            Sản phẩm công nghệ
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Tìm thấy <span className="font-semibold text-zinc-800 dark:text-zinc-200">{totalItems}</span> sản phẩm chính hãng
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          {/* Ô tìm kiếm */}
          <form onSubmit={handleSearchSubmit} className="relative flex-1 sm:w-72">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm tên máy, thương hiệu..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          </form>

          {/* Menu Sắp xếp */}
          <div className="flex items-center gap-2">
            <SlidersHorizontal size={16} className="text-zinc-500 shrink-0" />
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as "newest" | "price_asc" | "price_desc");
                setPage(1);
              }}
              className="px-3 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="newest">Mới nhất</option>
              <option value="price_asc">Giá: Thấp đến Cao</option>
              <option value="price_desc">Giá: Cao đến Thấp</option>
            </select>
          </div>
        </div>
      </div>

      {/* Thanh nút bấm Lọc theo Danh mục */}
      <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6">
        <button
          onClick={() => {
            setSelectedCategory("");
            setPage(1);
          }}
          className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition ${
            selectedCategory === ""
              ? "bg-blue-600 text-white shadow-sm"
              : "bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 hover:border-blue-500"
          }`}
        >
          Tất cả
        </button>

        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => {
              setSelectedCategory(cat.slug);
              setPage(1);
            }}
            className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition ${
              selectedCategory === cat.slug
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 hover:border-blue-500"
            }`}
          >
            {cat.name} {cat._count ? `(${cat._count.products})` : ""}
          </button>
        ))}

        {(appliedSearch || selectedCategory) && (
          <button
            onClick={handleResetFilters}
            className="ml-auto flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium text-red-600 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 whitespace-nowrap"
          >
            <X size={14} /> Xóa bộ lọc
          </button>
        )}
      </div>

      {/* Lưới hiển thị danh sách sản phẩm */}
      {isLoading ? (
        <div className="flex justify-center items-center py-24 text-zinc-500 text-sm">
          <Loader2 className="animate-spin mr-2" size={20} /> Đang tải sản phẩm...
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-20 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800">
          <p className="text-zinc-500 mb-4">Không tìm thấy sản phẩm nào phù hợp với tiêu chí của bạn.</p>
          <button
            onClick={handleResetFilters}
            className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition"
          >
            Xem tất cả sản phẩm
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {/* Phân trang nếu có nhiều hơn 1 trang */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-2 mt-10">
              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((p) => (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className={`w-9 h-9 rounded-lg text-sm font-semibold transition ${
                    page === p
                      ? "bg-blue-600 text-white"
                      : "bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 hover:border-blue-500"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ProductCatalog;