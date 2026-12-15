"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuthStore } from "@/stores/auth.store";
import { hasAdminPermission } from "@/lib/permissions";
import { SupplierItem, supplierApi } from "@/app/api_Client/supplier.api";
import { ProductItem, productApi } from "@/app/api_Client/product.api";
import { importApi } from "@/app/api_Client/import.api";
import { formatPrice } from "@/lib/utils";
import {
  ArrowLeft,
  Loader2,
  PackagePlus,
  Plus,
  Save,
  ShieldAlert,
  Trash2,
} from "lucide-react";

interface ImportRowDraft {
  productId: string;
  quantity: string;
  importPrice: string;
}

function extractError(err: unknown, fallback: string): string {
  const axiosErr = err as { response?: { data?: { message?: string } } };
  return axiosErr?.response?.data?.message || fallback;
}

const AdminImportCreateView = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("editId");

  const { user, isHydrated } = useAuthStore();
  const canAccessImports = hasAdminPermission(user, "IMPORTS");

  const [suppliers, setSuppliers] = useState<SupplierItem[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [supplierId, setSupplierId] = useState("");
  const [note, setNote] = useState("");
  const [rows, setRows] = useState<ImportRowDraft[]>([
    { productId: "", quantity: "5", importPrice: "10000000" },
  ]);
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadInitialData = useCallback(async () => {
    if (!user || !canAccessImports) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      const [supRes, prodRes] = await Promise.all([
        supplierApi.getSuppliers(user.id, { forSelect: true }),
        productApi.getProducts({ limit: 50 }),
      ]);

      const supList = supRes.suppliers || [];
      const prodList = prodRes.products || [];
      setSuppliers(supList);
      setProducts(prodList);

      if (editId) {
        const detailRes = await importApi.getImportById(editId, user.id);
        const imp = detailRes.stockImport;
        if (imp.status !== "DRAFT") {
          setErrorMessage("Phiếu nhập kho này đã xử lý xong, không thể chỉnh sửa chi tiết nữa.");
        }
        setSupplierId(imp.supplierId);
        setNote(imp.note || "");
        setRows(
          imp.items.map((item) => ({
            productId: item.productId,
            quantity: String(item.quantity),
            importPrice: String(item.importPrice),
          }))
        );
      } else {
        setSupplierId(supList[0]?.id || "");
        const firstProd = prodList[0];
        setRows([
          {
            productId: firstProd?.id || "",
            quantity: "5",
            importPrice: firstProd ? String(Math.round(firstProd.price * 0.8)) : "10000000",
          },
        ]);
      }
    } catch (err: unknown) {
      setErrorMessage(extractError(err, "Không thể tải dữ liệu tạo phiếu nhập kho!"));
    } finally {
      setIsLoading(false);
    }
  }, [user, canAccessImports, editId]);

  useEffect(() => {
    if (!isHydrated) return;
    loadInitialData();
  }, [isHydrated, loadInitialData]);

  const totalCost = useMemo(() => {
    return rows.reduce((sum, r) => {
      const q = Number(r.quantity || 0);
      const p = Number(r.importPrice || 0);
      return sum + (q > 0 && p > 0 ? q * p : 0);
    }, 0);
  }, [rows]);

  const handleProductChange = (idx: number, nextProductId: string) => {
    const matchedProd = products.find((p) => p.id === nextProductId);
    setRows((prev) =>
      prev.map((row, i) =>
        i === idx
          ? {
              ...row,
              productId: nextProductId,
              importPrice: matchedProd
                ? String(Math.round(matchedProd.price * 0.8))
                : row.importPrice,
            }
          : row
      )
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setErrorMessage("");

    const cleanItems = rows
      .filter((r) => r.productId && Number(r.quantity) > 0 && Number(r.importPrice) > 0)
      .map((r) => ({
        productId: r.productId,
        quantity: Number(r.quantity),
        importPrice: Number(r.importPrice),
      }));

    if (!supplierId) {
      setErrorMessage("Vui lòng chọn nhà cung cấp!");
      return;
    }
    if (cleanItems.length === 0) {
      setErrorMessage("Vui lòng chọn ít nhất 1 sản phẩm hợp lệ để nhập kho!");
      return;
    }

    setIsSubmitting(true);
    try {
      if (editId) {
        const res = await importApi.updateImport(editId, {
          adminId: user.id,
          supplierId,
          note: note || null,
          items: cleanItems,
        });
        router.push(`/admin/imports/${res.stockImport.id}`);
      } else {
        const res = await importApi.createImport({
          adminId: user.id,
          supplierId,
          note,
          items: cleanItems,
        });
        router.push(`/admin/imports/${res.stockImport.id}`);
      }
    } catch (err: unknown) {
      setErrorMessage(extractError(err, "Không thể lưu phiếu nhập kho!"));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isHydrated || isLoading) {
    return (
      <div className="flex justify-center items-center py-32 text-zinc-500 text-sm">
        <Loader2 className="animate-spin mr-2" size={20} /> Đang tải biểu mẫu phiếu nhập kho...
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
            Bạn không có quyền Tạo phiếu nhập kho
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

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <Link
        href="/admin/imports"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-500 hover:text-blue-600 mb-5"
      >
        <ArrowLeft size={15} /> Quay lại Danh sách phiếu nhập kho
      </Link>

      <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-2.5">
            <PackagePlus className="text-blue-600" size={26} />
            <span>
              {editId ? "Cập nhật chi tiết phiếu nhập kho" : "Tạo phiếu nhập kho mới"}
            </span>
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Chọn nhà cung cấp và kê khai các mặt hàng nhập. Sau khi lưu sẽ chuyển sang bước Kiểm
            tra &amp; Xác nhận nhập hàng vào kho.
          </p>
        </div>

        {errorMessage && (
          <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-sm text-red-600">
            {errorMessage}
          </div>
        )}

        {suppliers.length === 0 ? (
          <div className="p-6 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-sm text-amber-800 dark:text-amber-300 space-y-2">
            <p className="font-semibold">
              Chưa có nhà cung cấp nào đang hợp tác để tạo phiếu nhập kho.
            </p>
            <Link href="/admin/suppliers" className="inline-block font-bold underline">
              → Thêm nhà cung cấp trước tại đây
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Nhà cung cấp *</label>
                <select
                  required
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-sm"
                >
                  {suppliers.map((sup) => (
                    <option key={sup.id} value={sup.id}>
                      [{sup.code}] {sup.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">Ghi chú phiếu nhập</label>
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="VD: Nhập lô hàng tháng 12, hóa đơn VAT kèm theo..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-sm"
                />
              </div>
            </div>

            {/* Bảng chi tiết mặt hàng nhập */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
                  Chi tiết mặt hàng nhập
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    setRows((prev) => [
                      ...prev,
                      {
                        productId: products[0]?.id || "",
                        quantity: "5",
                        importPrice: products[0]
                          ? String(Math.round(products[0].price * 0.8))
                          : "10000000",
                      },
                    ])
                  }
                  className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Plus size={14} /> Thêm mặt hàng
                </button>
              </div>

              <div className="space-y-3">
                {rows.map((row, idx) => {
                  const lineTotal = Number(row.quantity || 0) * Number(row.importPrice || 0);
                  return (
                    <div
                      key={idx}
                      className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
                    >
                      <div className="md:col-span-5">
                        <label className="block text-[11px] font-semibold text-zinc-500 mb-1">
                          Sản phẩm *
                        </label>
                        <select
                          required
                          value={row.productId}
                          onChange={(e) => handleProductChange(idx, e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-xs sm:text-sm"
                        >
                          {products.map((prod) => (
                            <option key={prod.id} value={prod.id}>
                              {prod.name} (Tồn: {prod.stockQuantity})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="md:col-span-2">
                        <label className="block text-[11px] font-semibold text-zinc-500 mb-1">
                          Số lượng *
                        </label>
                        <input
                          required
                          type="number"
                          min={1}
                          value={row.quantity}
                          onChange={(e) =>
                            setRows((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, quantity: e.target.value } : item
                              )
                            )
                          }
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm"
                        />
                      </div>

                      <div className="md:col-span-3">
                        <label className="block text-[11px] font-semibold text-zinc-500 mb-1">
                          Đơn giá nhập (VNĐ) *
                        </label>
                        <input
                          required
                          type="number"
                          min={1000}
                          value={row.importPrice}
                          onChange={(e) =>
                            setRows((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, importPrice: e.target.value } : item
                              )
                            )
                          }
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm"
                        />
                      </div>

                      <div className="md:col-span-2 flex items-center justify-between gap-2">
                        <div className="text-right flex-1">
                          <span className="block text-[10px] text-zinc-400">Thành tiền</span>
                          <span className="text-xs font-bold text-blue-600">
                            {formatPrice(lineTotal > 0 ? lineTotal : 0)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setRows((prev) =>
                              prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev
                            )
                          }
                          className="p-2 text-zinc-400 hover:text-red-600 cursor-pointer"
                          title="Xóa dòng"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs text-zinc-500">Tổng giá trị phiếu nhập dự kiến:</p>
                <p className="text-2xl font-extrabold text-blue-600">{formatPrice(totalCost)}</p>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                <span>{editId ? "Lưu cập nhật chi tiết phiếu" : "Lưu phiếu nhập kho"}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default AdminImportCreateView;
