import AdminOrderView from "@/components/admin/AdminOrderView";
import { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Quản Lý Đơn Hàng | ElectroStore Admin",
  description: "Theo dõi và cập nhật trạng thái xử lý, đóng gói, giao hàng cho toàn bộ đơn hàng",
};

export default function AdminOrdersPage() {
  return (
    <main className="min-h-screen w-full bg-neutral-100 dark:bg-neutral-950">
      <Suspense
        fallback={
          <div className="text-center py-20 text-sm text-zinc-500">
            Đang tải trang quản lý đơn hàng...
          </div>
        }
      >
        <AdminOrderView />
      </Suspense>
    </main>
  );
}
