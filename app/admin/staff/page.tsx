import AdminStaffView from "@/components/admin/AdminStaffView";
import { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Quản Lý Nhân Viên | ElectroStore Admin",
  description: "Tạo, chỉnh sửa, cấp quyền và khóa/mở khóa tài khoản nhân viên hệ thống",
};

export default function AdminStaffPage() {
  return (
    <main className="min-h-screen w-full bg-neutral-100 dark:bg-neutral-950">
      <Suspense
        fallback={
          <div className="text-center py-20 text-sm text-zinc-500">
            Đang tải danh sách nhân viên...
          </div>
        }
      >
        <AdminStaffView />
      </Suspense>
    </main>
  );
}
