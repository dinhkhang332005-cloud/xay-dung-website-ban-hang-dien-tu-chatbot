"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuthStore } from "@/stores/auth.store";
import { hasAdminPermission } from "@/lib/permissions";
import { SupplierItem, supplierApi } from "@/app/api_Client/supplier.api";
import {
  Building2,
  CheckCircle2,
  Edit3,
  Loader2,
  Mail,
  MapPin,
  Package,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
  User as UserIcon,
  X,
  XCircle,
} from "lucide-react";

interface SupplierFormState {
  code: string;
  name: string;
  contactName: string;
  phone: string;
  email: string;
  address: string;
  taxCode: string;
  note: string;
  isActive: boolean;
}

const EMPTY_FORM = (): SupplierFormState => ({
  code: "",
  name: "",
  contactName: "",
  phone: "",
  email: "",
  address: "",
  taxCode: "",
  note: "",
  isActive: true,
});

function extractError(err: unknown, fallback: string): string {
  const axiosErr = err as { response?: { data?: { message?: string } } };
  return axiosErr?.response?.data?.message || fallback;
}

const AdminSupplierView = () => {
  const { user, isHydrated } = useAuthStore();
  const canManageSuppliers = hasAdminPermission(user, "SUPPLIERS");

  const [suppliers, setSuppliers] = useState<SupplierItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );
  const [busyId, setBusyId] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<SupplierItem | null>(null);
  const [form, setForm] = useState<SupplierFormState>(EMPTY_FORM());
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchSuppliers = useCallback(async () => {
    if (!user || !canManageSuppliers) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      const res = await supplierApi.getSuppliers(user.id);
      setSuppliers(res.suppliers || []);
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        text: extractError(err, "Không thể tải danh sách nhà cung cấp!"),
      });
    } finally {
      setIsLoading(false);
    }
  }, [user, canManageSuppliers]);

  useEffect(() => {
    if (!isHydrated) return;
    fetchSuppliers();
  }, [isHydrated, fetchSuppliers]);

  const filteredSuppliers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return suppliers;
    return suppliers.filter(
      (s) =>
        s.code.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        (s.contactName || "").toLowerCase().includes(q) ||
        (s.phone || "").includes(q)
    );
  }, [suppliers, searchQuery]);

  const openCreateModal = () => {
    setEditingSupplier(null);
    setForm(EMPTY_FORM());
    setFormError("");
    setIsModalOpen(true);
  };

  const openEditModal = (supplier: SupplierItem) => {
    setEditingSupplier(supplier);
    setForm({
      code: supplier.code,
      name: supplier.name,
      contactName: supplier.contactName || "",
      phone: supplier.phone || "",
      email: supplier.email || "",
      address: supplier.address || "",
      taxCode: supplier.taxCode || "",
      note: supplier.note || "",
      isActive: supplier.isActive,
    });
    setFormError("");
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setFormError("");
    setIsSubmitting(true);

    try {
      if (editingSupplier) {
        const res = await supplierApi.updateSupplier(editingSupplier.id, {
          adminId: user.id,
          ...form,
        });
        setSuppliers((prev) =>
          prev.map((s) => (s.id === editingSupplier.id ? res.supplier : s))
        );
        setFeedback({ type: "success", text: res.message });
      } else {
        const res = await supplierApi.createSupplier({
          adminId: user.id,
          ...form,
        });
        setSuppliers((prev) => [res.supplier, ...prev]);
        setFeedback({ type: "success", text: res.message });
      }
      setIsModalOpen(false);
    } catch (err: unknown) {
      setFormError(extractError(err, "Không thể lưu thông tin nhà cung cấp!"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (supplier: SupplierItem) => {
    if (!user) return;
    if (
      !window.confirm(
        `Xóa nhà cung cấp "${supplier.name}"? Các sản phẩm liên kết sẽ tự gỡ liên kết nhà cung cấp.`
      )
    ) {
      return;
    }

    setBusyId(supplier.id);
    setFeedback(null);
    try {
      const res = await supplierApi.deleteSupplier(supplier.id, user.id);
      setSuppliers((prev) => prev.filter((s) => s.id !== supplier.id));
      setFeedback({ type: "success", text: res.message });
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        text: extractError(err, "Không thể xóa nhà cung cấp!"),
      });
    } finally {
      setBusyId(null);
    }
  };

  if (!isHydrated || isLoading) {
    return (
      <div className="flex justify-center items-center py-32 text-zinc-500 text-sm">
        <Loader2 className="animate-spin mr-2" size={20} /> Đang tải danh sách nhà cung cấp...
      </div>
    );
  }

  if (!canManageSuppliers) {
    return (
      <div className="max-w-xl mx-auto my-20 px-4 text-center">
        <div className="p-8 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-red-50 dark:bg-red-950/50 text-red-600 flex items-center justify-center">
            <ShieldAlert size={32} />
          </div>
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
            Bạn không có quyền Quản lý nhà cung cấp
          </h2>
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
            Vui lòng đăng nhập tài khoản có quyền <strong>SUPPLIERS</strong>.
          </p>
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
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-2.5">
            <Building2 className="text-blue-600" size={28} />
            <span>Quản lý Nhà cung cấp</span>
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Quản lý đối tác phân phối nguồn hàng, thông tin liên hệ và số sản phẩm đang cung cấp.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={fetchSuppliers}
            className="px-4 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-sm font-semibold flex items-center gap-2 transition cursor-pointer"
          >
            <RefreshCw size={15} /> Làm mới
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center gap-2 shadow-sm transition cursor-pointer"
          >
            <Plus size={16} /> Thêm nhà cung cấp
          </button>
        </div>
      </div>

      <div className="relative w-full sm:w-96 mb-6">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Tìm mã NCC, tên công ty, SĐT..."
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

      {filteredSuppliers.length === 0 ? (
        <div className="p-14 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-center">
          <Building2 className="mx-auto text-zinc-400 mb-3" size={36} />
          <p className="font-semibold text-zinc-700 dark:text-zinc-300">
            Chưa có nhà cung cấp nào. Bấm &ldquo;Thêm nhà cung cấp&rdquo; để bắt đầu.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredSuppliers.map((supplier) => {
            const isBusy = busyId === supplier.id;
            return (
              <div
                key={supplier.id}
                className="p-5 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
                      {supplier.code}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-zinc-500 flex items-center gap-1">
                        <Package size={13} /> {supplier._count?.products ?? 0} sản phẩm
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          supplier.isActive
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : "bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
                        }`}
                      >
                        {supplier.isActive ? "Đang hợp tác" : "Tạm ngưng"}
                      </span>
                    </div>
                  </div>

                  <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
                    {supplier.name}
                  </h3>

                  <div className="text-xs text-zinc-600 dark:text-zinc-300 space-y-1">
                    {supplier.contactName && (
                      <p className="flex items-center gap-1.5">
                        <UserIcon size={13} className="text-zinc-400" />
                        <span>Liên hệ: {supplier.contactName}</span>
                      </p>
                    )}
                    {supplier.phone && (
                      <p className="flex items-center gap-1.5">
                        <Phone size={13} className="text-zinc-400" />
                        <span>{supplier.phone}</span>
                      </p>
                    )}
                    {supplier.email && (
                      <p className="flex items-center gap-1.5">
                        <Mail size={13} className="text-zinc-400" />
                        <span>{supplier.email}</span>
                      </p>
                    )}
                    {supplier.address && (
                      <p className="flex items-start gap-1.5">
                        <MapPin size={13} className="text-zinc-400 shrink-0 mt-0.5" />
                        <span>{supplier.address}</span>
                      </p>
                    )}
                    {supplier.taxCode && (
                      <p className="text-zinc-500">MST: {supplier.taxCode}</p>
                    )}
                    {supplier.note && (
                      <p className="italic text-zinc-500 pt-1">{supplier.note}</p>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex justify-end gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => openEditModal(supplier)}
                    className="px-3.5 py-1.5 rounded-xl border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 size={13} /> Sửa
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleDelete(supplier)}
                    className="px-3.5 py-1.5 rounded-xl border border-red-300 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 size={13} /> Xóa
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal thêm / sửa nhà cung cấp */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-xl bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden my-8">
            <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-zinc-900 dark:text-zinc-100">
                {editingSupplier ? "Chỉnh sửa nhà cung cấp" : "Thêm nhà cung cấp mới"}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[78vh] overflow-y-auto">
              {formError && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-600 dark:text-red-400">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Mã NCC *</label>
                  <input
                    required
                    value={form.code}
                    onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
                    placeholder="VD: NCC-APPLE-VN"
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-sm uppercase"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Tên nhà cung cấp *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="VD: Công ty TNHH Phân Phối Synnex FPT"
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Người liên hệ</label>
                  <input
                    value={form.contactName}
                    onChange={(e) => setForm((p) => ({ ...p, contactName: e.target.value }))}
                    placeholder="Nguyễn Văn A"
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Số điện thoại</label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="02838xxxxxx"
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="sales@nhacungcap.vn"
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Mã số thuế</label>
                  <input
                    value={form.taxCode}
                    onChange={(e) => setForm((p) => ({ ...p, taxCode: e.target.value }))}
                    placeholder="0301234567"
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">Địa chỉ</label>
                  <input
                    value={form.address}
                    onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                    placeholder="Số nhà, đường, quận/huyện, tỉnh/thành phố..."
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">Ghi chú hợp tác</label>
                  <textarea
                    rows={2}
                    value={form.note}
                    onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))}
                    placeholder="Chính sách chiết khấu, công nợ, thời gian giao hàng..."
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-sm"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
                />
                <span>Đang hợp tác nhập hàng</span>
              </label>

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
                  <span>{editingSupplier ? "Lưu cập nhật" : "Thêm nhà cung cấp"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminSupplierView;
