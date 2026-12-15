import AdminRevenueView from "@/components/admin/AdminRevenueView";
import { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Thống Kê Doanh Thu | ElectroStore Admin",
  description: "Báo cáo doanh thu theo ngày, tuần, tháng, năm và tổng doanh thu từ đầu đến giờ",
};

export default function AdminRevenuePage() {
  return (
    <main className="min-h-screen w-full bg-neutral-100 dark:bg-neutral-950">
      <Suspense
        fallback={
          <div className="text-center py-20 text-sm text-zinc-500">
            Đang tải báo cáo doanh thu...
          </div>
        }
      >
        <AdminRevenueView />
      </Suspense>
    </main>
  );
}
