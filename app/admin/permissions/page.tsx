import AdminPermissionView from "@/components/admin/AdminPermissionView";
import { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Quản Lý Quyền Truy Cập | ElectroStore Admin",
  description: "Phân quyền module theo vai trò và từng tài khoản nhân viên",
};

export default function AdminPermissionsPage() {
  return (
    <main className="min-h-screen w-full bg-neutral-100 dark:bg-neutral-950">
      <Suspense
        fallback={
          <div className="text-center py-20 text-sm text-zinc-500">
            Đang tải trang phân quyền...
          </div>
        }
      >
        <AdminPermissionView />
      </Suspense>
    </main>
  );
}
