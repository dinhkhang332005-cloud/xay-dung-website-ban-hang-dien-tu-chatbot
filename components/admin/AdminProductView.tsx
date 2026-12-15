"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuthStore } from "@/stores/auth.store";
import { hasAdminPermission } from "@/lib/permissions";
import {
  CategoryItem,
  ProductItem,
  productApi,
} from "@/app/api_Client/product.api";
import { SupplierItem, supplierApi } from "@/app/api_Client/supplier.api";
import { formatPrice } from "@/lib/utils";
import {
  Boxes,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Loader2,
  PackagePlus,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
  X,
  XCircle,
} from "lucide-react";

interface ProductFormState {
  name: string;
  categoryId: string;
  supplierId: string;
  brand: string;
  description: string;
  price: string;
  originalPrice: string;
  stockQuantity: string;
  warrantyMonths: string;
  isFeatured: boolean;
  isActive: boolean;
  images: string[];
  specifications: Array<{ specKey: string; specValue: string }>;
}

const EMPTY_FORM = (defaultCategoryId = ""): ProductFormState => ({
  name: "",
  categoryId: defaultCategoryId,
  supplierId: "",
  brand: "",
  description: "",
  price: "",
  originalPrice: "",
  stockQuantity: "10",
  warrantyMonths: "12",
  isFeatured: false,
  isActive: true,
  images: [],
  specifications: [{ specKey: "", specValue: "" }],
});

function extractErrorMessage(err: unknown, fallback: string): string {
  const axiosErr = err as { response?: { data?: { message?: string } } };
  return axiosErr?.response?.data?.message || fallback;
}

const AdminProductView = () => {
  const { user, isHydrated } = useAuthStore();
  const isAdmin = hasAdminPermission(user, "PRODUCTS");

  const [products, setProducts] = useState<ProductItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  // Quick restock input per product
  const [customRestockMap, setCustomRestockMap] = useState<Record<string, string>>({});
  const [busyProductId, setBusyProductId] = useState<string | null>(null);

  // Modal tạo mới / chỉnh sửa sản phẩm
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM());
  const [newImageUrl, setNewImageUrl] = useState("");
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isImportingExcel, setIsImportingExcel] = useState(false);
  const [importErrors, setImportErrors] = useState<
    Array<{ rowNumber: number; name: string; reason: string }>
  >([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const fetchData = useCallback(async () => {
    if (!user || !isAdmin) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      const [prodRes, catRes, supRes] = await Promise.all([
        productApi.getAdminProducts(user.id),
        productApi.getCategories(),
        supplierApi.getSuppliers(user.id, { forSelect: true }).catch(() => ({ suppliers: [] })),
      ]);
      setProducts(prodRes.products || []);
      setCategories(catRes.categories || []);
      setSuppliers(supRes.suppliers || []);
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        text: extractErrorMessage(err, "Không thể tải dữ liệu kho sản phẩm!"),
      });
    } finally {
      setIsLoading(false);
    }
  }, [user, isAdmin]);

  useEffect(() => {
    if (!isHydrated) return;
    fetchData();
  }, [isHydrated, fetchData]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.category.name.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q)
    );
  }, [products, searchQuery]);

  const stats = useMemo(() => {
    const totalStock = products.reduce((sum, p) => sum + p.stockQuantity, 0);
    const lowStockCount = products.filter((p) => p.stockQuantity <= 5).length;
    return { totalProducts: products.length, totalStock, lowStockCount };
  }, [products]);

  const openCreateModal = () => {
    setEditingProductId(null);
    setForm(EMPTY_FORM(categories[0]?.id || ""));
    setNewImageUrl("");
    setFormError("");
    setIsModalOpen(true);
  };

  const openEditModal = (product: ProductItem) => {
    setEditingProductId(product.id);
    setForm({
      name: product.name,
      categoryId: product.category.id,
      supplierId: product.supplier?.id || "",
      brand: product.brand,
      description: product.description,
      price: String(product.price),
      originalPrice: product.originalPrice ? String(product.originalPrice) : "",
      stockQuantity: String(product.stockQuantity),
      warrantyMonths: String(product.warrantyMonths),
      isFeatured: product.isFeatured,
      isActive: product.isActive !== false,
      images: product.images || [],
      specifications:
        product.specifications.length > 0
          ? product.specifications.map((s) => ({
              specKey: s.specKey,
              specValue: s.specValue,
            }))
          : [{ specKey: "", specValue: "" }],
    });
    setNewImageUrl("");
    setFormError("");
    setIsModalOpen(true);
  };

  const handleAddImageUrl = () => {
    const trimmed = newImageUrl.trim();
    if (!trimmed) return;
    if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
      setFormError("Link ảnh phải bắt đầu bằng http:// hoặc https://");
      return;
    }
    setFormError("");
    setForm((prev) => ({ ...prev, images: [...prev.images, trimmed] }));
    setNewImageUrl("");
  };

  const handleUploadImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !user) return;

    setIsUploadingImage(true);
    setFormError("");
    try {
      const res = await productApi.uploadProductImage(user.id, file);
      setForm((prev) => ({ ...prev, images: [...prev.images, res.url] }));
    } catch (err: unknown) {
      setFormError(extractErrorMessage(err, "Tải ảnh lên thất bại!"));
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setFormError("");

    const cleanSpecs = form.specifications
      .map((s) => ({ specKey: s.specKey.trim(), specValue: s.specValue.trim() }))
      .filter((s) => s.specKey && s.specValue);

    const priceNum = Number(form.price);
    const originalNum = form.originalPrice.trim() ? Number(form.originalPrice) : null;
    const stockNum = Number(form.stockQuantity);
    const warrantyNum = Number(form.warrantyMonths || 12);

    if (form.images.length === 0) {
      setFormError("Vui lòng thêm ít nhất 1 ảnh sản phẩm (dán link hoặc tải ảnh từ máy).");
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingProductId) {
        const res = await productApi.updateAdminProduct(editingProductId, {
          adminId: user.id,
          name: form.name,
          categoryId: form.categoryId,
          supplierId: form.supplierId || null,
          brand: form.brand,
          description: form.description,
          price: priceNum,
          originalPrice: originalNum,
          stockQuantity: stockNum,
          warrantyMonths: warrantyNum,
          isFeatured: form.isFeatured,
          isActive: form.isActive,
          images: form.images,
          specifications: cleanSpecs,
        });
        setProducts((prev) =>
          prev.map((p) => (p.id === editingProductId ? res.product : p))
        );
        setFeedback({ type: "success", text: `Đã cập nhật "${res.product.name}".` });
      } else {
        const res = await productApi.createAdminProduct({
          adminId: user.id,
          name: form.name,
          categoryId: form.categoryId,
          supplierId: form.supplierId || null,
          brand: form.brand,
          description: form.description,
          price: priceNum,
          originalPrice: originalNum,
          stockQuantity: stockNum,
          warrantyMonths: warrantyNum,
          isFeatured: form.isFeatured,
          isActive: form.isActive,
          images: form.images,
          specifications: cleanSpecs,
        });
        setProducts((prev) => [res.product, ...prev]);
        setFeedback({
          type: "success",
          text: `Đã thêm mới "${res.product.name}" vào kho (${res.product.stockQuantity} máy).`,
        });
      }
      setIsModalOpen(false);
    } catch (err: unknown) {
      setFormError(extractErrorMessage(err, "Không thể lưu thông tin sản phẩm!"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickRestock = async (product: ProductItem, delta: number) => {
    if (!user || !Number.isInteger(delta) || delta === 0) return;
    setBusyProductId(product.id);
    setFeedback(null);

    try {
      const res = await productApi.updateAdminProduct(product.id, {
        adminId: user.id,
        stockDelta: delta,
      });
      setProducts((prev) => prev.map((p) => (p.id === product.id ? res.product : p)));
      setCustomRestockMap((prev) => ({ ...prev, [product.id]: "" }));
      setFeedback({
        type: "success",
        text: `Đã nhập ${delta > 0 ? `+${delta}` : delta} sản phẩm cho "${product.name}" (Tồn mới: ${res.product.stockQuantity}).`,
      });
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        text: extractErrorMessage(err, "Không thể cập nhật tồn kho!"),
      });
    } finally {
      setBusyProductId(null);
    }
  };

  const handleToggleActive = async (product: ProductItem) => {
    if (!user) return;
    const nextActive = product.isActive === false;
    setBusyProductId(product.id);
    setFeedback(null);

    try {
      const res = await productApi.updateAdminProduct(product.id, {
        adminId: user.id,
        isActive: nextActive,
      });
      setProducts((prev) => prev.map((p) => (p.id === product.id ? res.product : p)));
      setFeedback({
        type: "success",
        text: nextActive
          ? `Đã mở bán lại "${product.name}".`
          : `Đã tạm ẩn "${product.name}" khỏi cửa hàng.`,
      });
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        text: extractErrorMessage(err, "Không thể đổi trạng thái hiển thị!"),
      });
    } finally {
      setBusyProductId(null);
    }
  };

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !user) return;

    setIsImportingExcel(true);
    setFeedback(null);
    setImportErrors([]);

    try {
      const res = await productApi.importProductsExcel(user.id, file);
      setImportErrors(res.errors || []);
      setFeedback({
        type: res.createdCount + res.updatedCount > 0 ? "success" : "error",
        text: res.message,
      });
      if (res.createdCount + res.updatedCount > 0) {
        await fetchData();
      }
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        text: extractErrorMessage(err, "Import file Excel thất bại!"),
      });
    } finally {
      setIsImportingExcel(false);
    }
  };

  if (!isHydrated || isLoading) {
    return (
      <div className="flex justify-center items-center py-32 text-zinc-500 text-sm">
        <Loader2 className="animate-spin mr-2" size={20} /> Đang tải dữ liệu kho sản phẩm...
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto my-20 px-4 text-center">
        <div className="p-8 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-red-50 dark:bg-red-950/50 text-red-600 flex items-center justify-center">
            <ShieldAlert size={32} />
          </div>
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
            Chỉ dành cho Quản trị viên (ADMIN)
          </h2>
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
            Vui lòng đăng nhập bằng tài khoản <strong>ADMIN</strong> để thêm sản phẩm và nhập kho.
          </p>
          <div className="mt-6 flex justify-center">
            <Link
              href="/login"
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition"
            >
              Đăng nhập tài khoản ADMIN
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-2.5">
            <Boxes className="text-blue-600" size={28} />
            <span>Quản lý Kho &amp; Sản phẩm</span>
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Thêm sản phẩm mới, nhập nhanh số lượng tồn kho, chỉnh sửa giá và thông số kỹ thuật.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={productApi.getExcelTemplateUrl()}
            download
            className="px-4 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-sm font-semibold flex items-center gap-2 transition"
          >
            <Download size={15} /> Tải Excel mẫu
          </a>
          <label className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center gap-2 shadow-sm transition cursor-pointer">
            {isImportingExcel ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              <FileSpreadsheet size={16} />
            )}
            <span>{isImportingExcel ? "Đang import..." : "Import Excel (.xlsx)"}</span>
            <input
              type="file"
              accept=".xlsx"
              disabled={isImportingExcel}
              onChange={handleImportExcel}
              className="hidden"
            />
          </label>
          <button
            type="button"
            onClick={fetchData}
            className="px-4 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-sm font-semibold flex items-center gap-2 transition cursor-pointer"
          >
            <RefreshCw size={15} /> Làm mới
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center gap-2 shadow-sm transition cursor-pointer"
          >
            <PackagePlus size={16} /> Thêm sản phẩm mới
          </button>
        </div>
      </div>

      {/* Thống kê nhanh + Tìm kiếm */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
          <p className="text-xs text-zinc-500">Tổng mẫu sản phẩm</p>
          <p className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-100 mt-1">
            {stats.totalProducts}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
          <p className="text-xs text-zinc-500">Tổng số lượng trong kho</p>
          <p className="text-2xl font-extrabold text-blue-600 mt-1">{stats.totalStock}</p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
          <p className="text-xs text-zinc-500">Sắp hết / Hết hàng (≤ 5)</p>
          <p className="text-2xl font-extrabold text-amber-600 mt-1">{stats.lowStockCount}</p>
        </div>
      </div>

      <div className="relative w-full sm:w-96 mb-6">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Tìm tên máy, hãng, danh mục..."
          className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
      </div>

      {feedback && (
        <div
          className={`mb-6 p-4 rounded-2xl border text-sm flex items-center gap-2 ${
            feedback.type === "success"
              ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300"
              : "bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900 text-red-600 dark:text-red-400"
          }`}
        >
          {feedback.type === "success" ? <CheckCircle2 size={17} /> : <XCircle size={17} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {importErrors.length > 0 && (
        <div className="mb-6 p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-xs text-amber-900 dark:text-amber-200 space-y-1.5">
          <div className="flex items-center justify-between font-bold text-sm">
            <span>Chi tiết các dòng chưa import được ({importErrors.length} dòng):</span>
            <button
              type="button"
              onClick={() => setImportErrors([])}
              className="text-xs underline cursor-pointer"
            >
              Ẩn
            </button>
          </div>
          <ul className="list-disc pl-5 space-y-1">
            {importErrors.map((errItem) => (
              <li key={`${errItem.rowNumber}-${errItem.name}`}>
                <strong>Dòng {errItem.rowNumber}</strong> ({errItem.name}): {errItem.reason}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Danh sách sản phẩm trong kho */}
      <div className="space-y-4">
        {filteredProducts.map((product) => {
          const isBusy = busyProductId === product.id;
          const isHidden = product.isActive === false;
          const customQty = Number(customRestockMap[product.id] || "");

          return (
            <div
              key={product.id}
              className={`p-4 sm:p-5 rounded-3xl bg-white dark:bg-zinc-900 border transition flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                isHidden
                  ? "border-zinc-200 dark:border-zinc-800 opacity-70"
                  : "border-zinc-200 dark:border-zinc-800 shadow-sm"
              }`}
            >
              <div className="flex items-start gap-4 min-w-0">
                <img
                  src={product.images?.[0] || "/placeholder.png"}
                  alt={product.name}
                  className="w-20 h-20 rounded-2xl object-cover bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 shrink-0"
                />
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/products/${product.slug}`}
                      className="font-bold text-zinc-900 dark:text-zinc-100 hover:text-blue-600 line-clamp-1"
                    >
                      {product.name}
                    </Link>
                    {product.isFeatured && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 text-[11px] font-bold flex items-center gap-1">
                        <Sparkles size={11} /> Nổi bật
                      </span>
                    )}
                    {isHidden && (
                      <span className="px-2 py-0.5 rounded-full bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 text-[11px] font-bold">
                        Đang ẩn
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {product.category.name} • Hãng: <strong>{product.brand}</strong> • Bảo hành{" "}
                    {product.warrantyMonths} tháng
                    {product.supplier && (
                      <span>
                        {" "}
                        • NCC: <strong>{product.supplier.name}</strong>
                      </span>
                    )}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-0.5 text-sm">
                    <span className="font-extrabold text-blue-600">
                      {formatPrice(product.price)}
                    </span>
                    {product.originalPrice && product.originalPrice > product.price && (
                      <span className="text-xs text-zinc-400 line-through">
                        {formatPrice(product.originalPrice)}
                      </span>
                    )}
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        product.stockQuantity === 0
                          ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                          : product.stockQuantity <= 5
                          ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                          : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                      }`}
                    >
                      Tồn kho: {product.stockQuantity}
                    </span>
                  </div>
                </div>
              </div>

              {/* Thao tác nhanh nhập kho + sửa + ẩn/hiện */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleQuickRestock(product, 5)}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 text-xs font-bold border border-emerald-200 dark:border-emerald-900 transition cursor-pointer disabled:opacity-50"
                >
                  +5 kho
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleQuickRestock(product, 10)}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 text-xs font-bold border border-emerald-200 dark:border-emerald-900 transition cursor-pointer disabled:opacity-50"
                >
                  +10 kho
                </button>

                <div className="flex items-center">
                  <input
                    type="number"
                    min={1}
                    placeholder="SL"
                    value={customRestockMap[product.id] || ""}
                    onChange={(e) =>
                      setCustomRestockMap((prev) => ({ ...prev, [product.id]: e.target.value }))
                    }
                    className="w-16 px-2 py-1.5 rounded-l-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-xs focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={isBusy || !Number.isInteger(customQty) || customQty <= 0}
                    onClick={() => handleQuickRestock(product, customQty)}
                    className="px-2.5 py-1.5 rounded-r-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-bold hover:opacity-90 disabled:opacity-40 cursor-pointer"
                  >
                    Nhập
                  </button>
                </div>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => openEditModal(product)}
                  className="px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Edit3 size={13} /> Sửa
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleToggleActive(product)}
                  className="px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  title={isHidden ? "Mở bán lại" : "Tạm ẩn khỏi shop"}
                >
                  {isHidden ? <Eye size={13} /> : <EyeOff size={13} />}
                  <span>{isHidden ? "Hiện" : "Ẩn"}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal Thêm mới / Chỉnh sửa sản phẩm */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-2xl bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden my-8">
            <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-zinc-900 dark:text-zinc-100">
                {editingProductId ? "Chỉnh sửa thông tin sản phẩm" : "Thêm sản phẩm mới vào kho"}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-6 space-y-4 max-h-[78vh] overflow-y-auto">
              {formError && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-600 dark:text-red-400">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">Tên sản phẩm *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="VD: Laptop Asus ROG Strix G16 (i7-13650HX / RTX 4060)"
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Danh mục *</label>
                  <select
                    required
                    value={form.categoryId}
                    onChange={(e) => setForm((p) => ({ ...p, categoryId: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-sm"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Thương hiệu *</label>
                  <input
                    required
                    value={form.brand}
                    onChange={(e) => setForm((p) => ({ ...p, brand: e.target.value }))}
                    placeholder="VD: Apple, Asus, Samsung, Sony..."
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Giá bán (VNĐ) *</label>
                  <input
                    required
                    type="number"
                    min={1000}
                    value={form.price}
                    onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                    placeholder="29990000"
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Giá gốc (nếu giảm giá)</label>
                  <input
                    type="number"
                    min={1000}
                    value={form.originalPrice}
                    onChange={(e) => setForm((p) => ({ ...p, originalPrice: e.target.value }))}
                    placeholder="32990000"
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Số lượng tồn kho *</label>
                  <input
                    required
                    type="number"
                    min={0}
                    value={form.stockQuantity}
                    onChange={(e) => setForm((p) => ({ ...p, stockQuantity: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Bảo hành (tháng)</label>
                  <input
                    required
                    type="number"
                    min={0}
                    value={form.warrantyMonths}
                    onChange={(e) => setForm((p) => ({ ...p, warrantyMonths: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">
                    Nhà cung cấp (tùy chọn)
                  </label>
                  <select
                    value={form.supplierId}
                    onChange={(e) => setForm((p) => ({ ...p, supplierId: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-sm"
                  >
                    <option value="">-- Không chọn / Tự nhập kho --</option>
                    {suppliers.map((sup) => (
                      <option key={sup.id} value={sup.id}>
                        [{sup.code}] {sup.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Ảnh sản phẩm */}
              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  Hình ảnh sản phẩm * (tải từ máy hoặc dán URL)
                </label>
                <div className="flex flex-wrap gap-2 mb-2">
                  <input
                    type="url"
                    value={newImageUrl}
                    onChange={(e) => setNewImageUrl(e.target.value)}
                    placeholder="https://..."
                    className="flex-1 min-w-[200px] px-3.5 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-sm"
                  />
                  <button
                    type="button"
                    onClick={handleAddImageUrl}
                    className="px-3.5 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs font-semibold hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                  >
                    + Thêm link
                  </button>
                  <label className="px-3.5 py-2 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold flex items-center gap-1.5 cursor-pointer hover:opacity-90">
                    {isUploadingImage ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Upload size={14} />
                    )}
                    <span>Tải ảnh từ máy</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleUploadImageFile}
                      className="hidden"
                    />
                  </label>
                </div>

                {form.images.length > 0 && (
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    {form.images.map((url, idx) => (
                      <div key={`${url}-${idx}`} className="relative group">
                        <img
                          src={url}
                          alt={`Ảnh ${idx + 1}`}
                          className="w-16 h-16 rounded-xl object-cover border border-zinc-200 dark:border-zinc-700"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setForm((p) => ({
                              ...p,
                              images: p.images.filter((_, i) => i !== idx),
                            }))
                          }
                          className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center text-xs cursor-pointer"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Thông số kỹ thuật */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold">Thông số kỹ thuật</label>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        specifications: [...p.specifications, { specKey: "", specValue: "" }],
                      }))
                    }
                    className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Plus size={13} /> Thêm dòng thông số
                  </button>
                </div>
                <div className="space-y-2">
                  {form.specifications.map((spec, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        value={spec.specKey}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            specifications: p.specifications.map((item, i) =>
                              i === idx ? { ...item, specKey: e.target.value } : item
                            ),
                          }))
                        }
                        placeholder="Tên thông số (VD: CPU)"
                        className="flex-1 px-3 py-1.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-xs"
                      />
                      <input
                        value={spec.specValue}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            specifications: p.specifications.map((item, i) =>
                              i === idx ? { ...item, specValue: e.target.value } : item
                            ),
                          }))
                        }
                        placeholder="Giá trị (VD: Intel Core i7-13650HX)"
                        className="flex-1 px-3 py-1.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setForm((p) => ({
                            ...p,
                            specifications:
                              p.specifications.length > 1
                                ? p.specifications.filter((_, i) => i !== idx)
                                : [{ specKey: "", specValue: "" }],
                          }))
                        }
                        className="p-1.5 text-zinc-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Mô tả */}
              <div>
                <label className="block text-xs font-semibold mb-1">Mô tả sản phẩm *</label>
                <textarea
                  required
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Giới thiệu ưu điểm nổi bật, cấu hình, phù hợp cho nhu cầu nào..."
                  className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-sm"
                />
              </div>

              {/* Tùy chọn hiển thị */}
              <div className="flex flex-wrap items-center gap-6 pt-1">
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) => setForm((p) => ({ ...p, isFeatured: e.target.checked }))}
                  />
                  <span>Ghim nổi bật ở trang chủ</span>
                </label>

                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
                  />
                  <span>Đang mở bán công khai</span>
                </label>
              </div>

              <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 text-sm font-semibold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting && <Loader2 size={15} className="animate-spin" />}
                  <span>{editingProductId ? "Lưu thay đổi" : "Thêm vào kho"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminProductView;
