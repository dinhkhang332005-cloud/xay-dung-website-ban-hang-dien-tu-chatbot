"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuthStore } from "@/stores/auth.store";
import {
  AdminPermissionKey,
  PermissionDefinition,
  hasAdminPermission,
} from "@/lib/permissions";
import {
  RolePermissionConfig,
  StaffAccountItem,
  staffApi,
} from "@/app/api_Client/staff.api";
import {
  CheckCircle2,
  KeyRound,
  Loader2,
  RefreshCw,
  Save,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";

function extractError(err: unknown, fallback: string): string {
  const axiosErr = err as { response?: { data?: { message?: string } } };
  return axiosErr?.response?.data?.message || fallback;
}

const AdminPermissionView = () => {
  const { user, isHydrated } = useAuthStore();
  const canManagePerms = hasAdminPermission(user, "PERMISSIONS");

  const [definitions, setDefinitions] = useState<PermissionDefinition[]>([]);
  const [roleConfigs, setRoleConfigs] = useState<RolePermissionConfig[]>([]);
  const [staffList, setStaffList] = useState<StaffAccountItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const fetchOverview = useCallback(async () => {
    if (!user || !canManagePerms) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      const res = await staffApi.getPermissionsOverview(user.id);
      setDefinitions(res.definitions || []);
      setRoleConfigs(res.roleConfigs || []);
      setStaffList(res.staff || []);
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        text: extractError(err, "Không thể tải cấu hình quyền truy cập!"),
      });
    } finally {
      setIsLoading(false);
    }
  }, [user, canManagePerms]);

  useEffect(() => {
    if (!isHydrated) return;
    fetchOverview();
  }, [isHydrated, fetchOverview]);

  const toggleRolePermission = (role: "SUPPORT" | "ADMIN", key: AdminPermissionKey) => {
    if (role === "ADMIN" && (key === "STAFF" || key === "PERMISSIONS")) return;
    setRoleConfigs((prev) =>
      prev.map((cfg) => {
        if (cfg.role !== role) return cfg;
        const has = cfg.permissions.includes(key);
        return {
          ...cfg,
          permissions: has
            ? cfg.permissions.filter((p) => p !== key)
            : [...cfg.permissions, key],
        };
      })
    );
  };

  const handleSaveRole = async (cfg: RolePermissionConfig) => {
    if (!user) return;
    setSavingKey(`role-${cfg.role}`);
    setFeedback(null);

    try {
      const res = await staffApi.updateRolePermissions({
        adminId: user.id,
        role: cfg.role,
        permissions: cfg.permissions,
        description: cfg.description,
      });
      setFeedback({ type: "success", text: res.message });
      await fetchOverview();
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        text: extractError(err, "Không thể lưu quyền vai trò!"),
      });
    } finally {
      setSavingKey(null);
    }
  };

  const toggleStaffPerm = (staffId: string, key: AdminPermissionKey) => {
    setStaffList((prev) =>
      prev.map((s) => {
        if (s.id !== staffId || s.role === "ADMIN") return s;
        const current = s.effectivePermissions;
        const next = current.includes(key)
          ? current.filter((p) => p !== key)
          : [...current, key];
        return { ...s, effectivePermissions: next, permissions: next };
      })
    );
  };

  const handleSaveStaffPerms = async (staff: StaffAccountItem) => {
    if (!user) return;
    setSavingKey(`staff-${staff.id}`);
    setFeedback(null);

    try {
      const res = await staffApi.updateStaff(staff.id, {
        adminId: user.id,
        permissions: staff.effectivePermissions,
      });
      setStaffList((prev) => prev.map((s) => (s.id === staff.id ? res.staff : s)));
      setFeedback({
        type: "success",
        text: `Đã cập nhật quyền truy cập riêng cho ${staff.email}.`,
      });
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        text: extractError(err, "Không thể cập nhật quyền cho nhân viên!"),
      });
    } finally {
      setSavingKey(null);
    }
  };

  if (!isHydrated || isLoading) {
    return (
      <div className="flex justify-center items-center py-32 text-zinc-500 text-sm">
        <Loader2 className="animate-spin mr-2" size={20} /> Đang tải cấu hình quyền truy cập...
      </div>
    );
  }

  if (!canManagePerms) {
    return (
      <div className="max-w-xl mx-auto my-20 px-4 text-center">
        <div className="p-8 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-red-50 dark:bg-red-950/50 text-red-600 flex items-center justify-center">
            <ShieldAlert size={32} />
          </div>
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
            Bạn không có quyền Quản lý phân quyền
          </h2>
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
            Vui lòng đăng nhập tài khoản có quyền <strong>PERMISSIONS</strong>.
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

  const supportStaff = staffList.filter((s) => s.role === "SUPPORT");

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-2.5">
            <KeyRound className="text-blue-600" size={28} />
            <span>Quản lý Quyền truy cập</span>
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Thiết lập quyền mặc định cho từng vai trò và tùy chỉnh quyền chi tiết theo từng nhân viên.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchOverview}
          className="self-start px-4 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-sm font-semibold flex items-center gap-2 transition cursor-pointer"
        >
          <RefreshCw size={15} /> Làm mới
        </button>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-2xl border text-sm flex items-center gap-2 ${
            feedback.type === "success"
              ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300"
              : "bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900 text-red-600 dark:text-red-400"
          }`}
        >
          {feedback.type === "success" ? <CheckCircle2 size={17} /> : <XCircle size={17} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Phần 1: Ma trận quyền theo Vai trò */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
          <ShieldCheck size={20} className="text-blue-600" />
          <span>1. Quyền mặc định theo Vai trò</span>
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {roleConfigs.map((cfg) => {
            const isSaving = savingKey === `role-${cfg.role}`;
            const isAdminRole = cfg.role === "ADMIN";

            return (
              <div
                key={cfg.role}
                className="p-6 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                      Vai trò: {cfg.role}
                    </span>
                    <p className="text-xs text-zinc-500 mt-1.5">{cfg.description}</p>
                  </div>
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleSaveRole(cfg)}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                    <span>Lưu vai trò</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {definitions.map((def) => {
                    const checked = cfg.permissions.includes(def.key);
                    const locked = isAdminRole && (def.key === "STAFF" || def.key === "PERMISSIONS");
                    return (
                      <label
                        key={def.key}
                        className={`p-3 rounded-2xl border text-xs flex items-start gap-2.5 transition ${
                          checked
                            ? "border-blue-300 dark:border-blue-800 bg-blue-50/60 dark:bg-blue-950/20"
                            : "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950"
                        } ${locked ? "opacity-75 cursor-not-allowed" : "cursor-pointer"}`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={locked}
                          onChange={() => toggleRolePermission(cfg.role, def.key)}
                          className="mt-0.5"
                        />
                        <span>
                          <strong className="block text-zinc-900 dark:text-zinc-100">
                            {def.label}
                          </strong>
                          <span className="text-zinc-500">{def.description}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Phần 2: Phân quyền chi tiết cho từng nhân viên SUPPORT */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
            2. Phân quyền riêng cho từng nhân viên SUPPORT ({supportStaff.length})
          </h2>
          <Link href="/admin/staff" className="text-sm font-semibold text-blue-600 hover:underline">
            + Tạo nhân viên mới
          </Link>
        </div>

        {supportStaff.length === 0 ? (
          <div className="p-8 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-center text-sm text-zinc-500">
            Chưa có tài khoản nhân viên SUPPORT nào. Bạn có thể tạo tại mục Quản lý Nhân viên.
          </div>
        ) : (
          <div className="space-y-4">
            {supportStaff.map((staff) => {
              const isSaving = savingKey === `staff-${staff.id}`;
              return (
                <div
                  key={staff.id}
                  className="p-5 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-zinc-900 dark:text-zinc-100">
                        {staff.name || staff.email}{" "}
                        <span className="text-xs font-normal text-zinc-500">({staff.email})</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleSaveStaffPerms(staff)}
                      className="px-4 py-1.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-bold flex items-center gap-1.5 hover:opacity-90 disabled:opacity-50 cursor-pointer"
                    >
                      {isSaving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
                      <span>Lưu quyền NV</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {definitions.map((def) => (
                      <label
                        key={def.key}
                        className="p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 flex items-center gap-2 text-xs cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={staff.effectivePermissions.includes(def.key)}
                          onChange={() => toggleStaffPerm(staff.id, def.key)}
                        />
                        <span className="font-medium truncate">{def.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

export default AdminPermissionView;
