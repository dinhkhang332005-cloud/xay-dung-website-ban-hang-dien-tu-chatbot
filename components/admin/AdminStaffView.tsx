"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuthStore } from "@/stores/auth.store";
import {
  AdminPermissionKey,
  DEFAULT_ROLE_PERMISSIONS,
  PERMISSION_DEFINITIONS,
  hasAdminPermission,
} from "@/lib/permissions";
import { StaffAccountItem, staffApi } from "@/app/api_Client/staff.api";
import {
  CheckCircle2,
  Edit3,
  Loader2,
  Lock,
  Phone,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  Unlock,
  UserPlus,
  Users,
  X,
  XCircle,
} from "lucide-react";

interface StaffFormState {
  name: string;
  email: string;
  password: string;
  phoneNumber: string;
  address: string;
  role: "SUPPORT" | "ADMIN";
  isActive: boolean;
  permissions: AdminPermissionKey[];
}

const EMPTY_FORM = (): StaffFormState => ({
  name: "",
  email: "",
  password: "",
  phoneNumber: "",
  address: "",
  role: "SUPPORT",
  isActive: true,
  permissions: [...DEFAULT_ROLE_PERMISSIONS.SUPPORT],
});

function extractError(err: unknown, fallback: string): string {
  const axiosErr = err as { response?: { data?: { message?: string } } };
  return axiosErr?.response?.data?.message || fallback;
}

const AdminStaffView = () => {
  const { user, isHydrated } = useAuthStore();
  const canManageStaff = hasAdminPermission(user, "STAFF");

  const [staffList, setStaffList] = useState<StaffAccountItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );
  const [busyId, setBusyId] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffAccountItem | null>(null);
  const [form, setForm] = useState<StaffFormState>(EMPTY_FORM());
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchStaff = useCallback(async () => {
    if (!user || !canManageStaff) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      const res = await staffApi.getStaffList(user.id);
      setStaffList(res.staff || []);
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        text: extractError(err, "Không thể tải danh sách tài khoản nhân viên!"),
      });
    } finally {
      setIsLoading(false);
    }
  }, [user, canManageStaff]);

  useEffect(() => {
    if (!isHydrated) return;
    fetchStaff();
  }, [isHydrated, fetchStaff]);

  const filteredStaff = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return staffList;
    return staffList.filter(
      (s) =>
        (s.name || "").toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.phoneNumber || "").includes(q)
    );
  }, [staffList, searchQuery]);

  const openCreateModal = () => {
    setEditingStaff(null);
    setForm(EMPTY_FORM());
    setFormError("");
    setIsModalOpen(true);
  };

  const openEditModal = (staff: StaffAccountItem) => {
    setEditingStaff(staff);
    setForm({
      name: staff.name || "",
      email: staff.email,
      password: "",
      phoneNumber: staff.phoneNumber || "",
      address: staff.address || "",
      role: staff.role,
      isActive: staff.isActive,
      permissions: staff.effectivePermissions,
    });
    setFormError("");
    setIsModalOpen(true);
  };

  const togglePermission = (perm: AdminPermissionKey) => {
    setForm((prev) => ({
      ...prev,
      permissions: prev.permissions.includes(perm)
        ? prev.permissions.filter((p) => p !== perm)
        : [...prev.permissions, perm],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setFormError("");
    setIsSubmitting(true);

    try {
      if (editingStaff) {
        const res = await staffApi.updateStaff(editingStaff.id, {
          adminId: user.id,
          name: form.name,
          phoneNumber: form.phoneNumber || null,
          address: form.address || null,
          role: form.role,
          isActive: form.isActive,
          permissions: form.role === "ADMIN" ? [...DEFAULT_ROLE_PERMISSIONS.ADMIN] : form.permissions,
          newPassword: form.password.trim() || undefined,
        });
        setStaffList((prev) => prev.map((s) => (s.id === editingStaff.id ? res.staff : s)));
        setFeedback({ type: "success", text: res.message });
      } else {
        const res = await staffApi.createStaff({
          adminId: user.id,
          name: form.name,
          email: form.email,
          password: form.password,
          phoneNumber: form.phoneNumber,
          address: form.address,
          role: form.role,
          isActive: form.isActive,
          permissions: form.role === "ADMIN" ? [...DEFAULT_ROLE_PERMISSIONS.ADMIN] : form.permissions,
        });
        setStaffList((prev) => [res.staff, ...prev]);
        setFeedback({ type: "success", text: res.message });
      }
      setIsModalOpen(false);
    } catch (err: unknown) {
      setFormError(extractError(err, "Không thể lưu thông tin tài khoản nhân viên!"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleLock = async (staff: StaffAccountItem) => {
    if (!user) return;
    setBusyId(staff.id);
    setFeedback(null);

    try {
      const res = await staffApi.updateStaff(staff.id, {
        adminId: user.id,
        isActive: !staff.isActive,
      });
      setStaffList((prev) => prev.map((s) => (s.id === staff.id ? res.staff : s)));
      setFeedback({
        type: "success",
        text: res.staff.isActive
          ? `Đã mở khóa tài khoản ${staff.email}.`
          : `Đã khóa tài khoản ${staff.email}.`,
      });
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        text: extractError(err, "Không thể thay đổi trạng thái tài khoản!"),
      });
    } finally {
      setBusyId(null);
    }
  };

  if (!isHydrated || isLoading) {
    return (
      <div className="flex justify-center items-center py-32 text-zinc-500 text-sm">
        <Loader2 className="animate-spin mr-2" size={20} /> Đang tải danh sách nhân viên...
      </div>
    );
  }

  if (!canManageStaff) {
    return (
      <div className="max-w-xl mx-auto my-20 px-4 text-center">
        <div className="p-8 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-red-50 dark:bg-red-950/50 text-red-600 flex items-center justify-center">
            <ShieldAlert size={32} />
          </div>
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
            Bạn không có quyền Quản lý nhân viên
          </h2>
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
            Vui lòng đăng nhập tài khoản Quản trị viên có quyền <strong>STAFF</strong>.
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
            <Users className="text-blue-600" size={28} />
            <span>Quản lý Tài khoản Nhân viên</span>
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Tạo tài khoản nhân viên CSKH/Quản trị, cấp quyền module và khóa/mở khóa khi cần.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={fetchStaff}
            className="px-4 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-sm font-semibold flex items-center gap-2 transition cursor-pointer"
          >
            <RefreshCw size={15} /> Làm mới
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center gap-2 shadow-sm transition cursor-pointer"
          >
            <UserPlus size={16} /> Thêm nhân viên
          </button>
        </div>
      </div>

      {/* Tìm kiếm */}
      <div className="relative w-full sm:w-96 mb-6">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Tìm theo họ tên, email, SĐT..."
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

      {/* Danh sách nhân viên */}
      <div className="space-y-4">
        {filteredStaff.map((staff) => {
          const isSelf = staff.id === user?.id;
          const isBusy = busyId === staff.id;

          return (
            <div
              key={staff.id}
              className="p-5 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-base text-zinc-900 dark:text-zinc-100">
                    {staff.name || "(Chưa đặt tên)"}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      staff.role === "ADMIN"
                        ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                        : "bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300"
                    }`}
                  >
                    {staff.role}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      staff.isActive
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                    }`}
                  >
                    {staff.isActive ? "Đang hoạt động" : "Đã khóa"}
                  </span>
                  {isSelf && (
                    <span className="text-xs font-semibold text-blue-600">(Bạn)</span>
                  )}
                </div>

                <p className="text-sm text-zinc-600 dark:text-zinc-300">
                  {staff.email}
                  {staff.phoneNumber && (
                    <span className="ml-3 inline-flex items-center gap-1 text-zinc-500">
                      <Phone size={13} /> {staff.phoneNumber}
                    </span>
                  )}
                </p>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {staff.effectivePermissions.map((perm) => {
                    const def = PERMISSION_DEFINITIONS.find((d) => d.key === perm);
                    return (
                      <span
                        key={perm}
                        className="px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-[11px] font-medium text-zinc-700 dark:text-zinc-300"
                      >
                        {def?.label || perm}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => openEditModal(staff)}
                  className="px-3.5 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Edit3 size={14} /> Sửa &amp; Quyền
                </button>
                {!isSelf && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleToggleLock(staff)}
                    className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 border cursor-pointer disabled:opacity-50 ${
                      staff.isActive
                        ? "border-red-300 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                        : "border-emerald-300 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                    }`}
                  >
                    {staff.isActive ? <Lock size={14} /> : <Unlock size={14} />}
                    <span>{staff.isActive ? "Khóa TK" : "Mở khóa"}</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal thêm / sửa nhân viên */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-xl bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden my-8">
            <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-zinc-900 dark:text-zinc-100">
                {editingStaff ? `Cập nhật nhân viên: ${editingStaff.email}` : "Tạo tài khoản nhân viên"}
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
                  <label className="block text-xs font-semibold mb-1">Họ và tên *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Email đăng nhập *</label>
                  <input
                    required
                    type="email"
                    disabled={Boolean(editingStaff)}
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-sm disabled:opacity-60"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    {editingStaff ? "Mật khẩu mới (bỏ trống nếu giữ nguyên)" : "Mật khẩu *"}
                  </label>
                  <input
                    type="password"
                    required={!editingStaff}
                    value={form.password}
                    onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                    placeholder="Tối thiểu 6 ký tự"
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Vai trò *</label>
                  <select
                    value={form.role}
                    onChange={(e) => {
                      const nextRole = e.target.value as "SUPPORT" | "ADMIN";
                      setForm((p) => ({
                        ...p,
                        role: nextRole,
                        permissions: [...DEFAULT_ROLE_PERMISSIONS[nextRole]],
                      }));
                    }}
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-sm"
                  >
                    <option value="SUPPORT">SUPPORT (Nhân viên hỗ trợ)</option>
                    <option value="ADMIN">ADMIN (Quản trị toàn quyền)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Số điện thoại</label>
                  <input
                    value={form.phoneNumber}
                    onChange={(e) => setForm((p) => ({ ...p, phoneNumber: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Địa chỉ</label>
                  <input
                    value={form.address}
                    onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-sm"
                  />
                </div>
              </div>

              {form.role === "SUPPORT" && (
                <div className="pt-2">
                  <p className="text-xs font-bold mb-2 flex items-center gap-1.5">
                    <Shield size={14} className="text-blue-600" />
                    <span>Quyền truy cập cho nhân viên này:</span>
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {PERMISSION_DEFINITIONS.map((perm) => (
                      <label
                        key={perm.key}
                        className="p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 flex items-start gap-2 text-xs cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={form.permissions.includes(perm.key)}
                          onChange={() => togglePermission(perm.key)}
                          className="mt-0.5"
                        />
                        <span>
                          <strong className="block">{perm.label}</strong>
                          <span className="text-zinc-500">{perm.description}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <label className="flex items-center gap-2 text-sm cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
                />
                <span>Kích hoạt tài khoản cho phép đăng nhập</span>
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
                  <span>{editingStaff ? "Lưu cập nhật" : "Tạo nhân viên"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminStaffView;
