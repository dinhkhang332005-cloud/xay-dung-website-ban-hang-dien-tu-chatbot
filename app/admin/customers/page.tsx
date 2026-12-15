import AdminCustomerView from "@/components/admin/AdminCustomerView";
import { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Quản Lý Khách Hàng | ElectroStore Admin",
  description: "Quản lý danh sách khách hàng, lịch sử chi tiêu và khóa/mở khóa tài khoản",
};

export default function AdminCustomersPage() {
  return (
    <main className="min-h-screen w-full bg-neutral-100 dark:bg-neutral-950">
      <Suspense
        fallback={
          <div className="text-center py-20 text-sm text-zinc-500">
            Đang tải danh sách khách hàng...
          </div>
        }
      >
        <AdminCustomerView />
      </Suspense>
    </main>
  );
}
