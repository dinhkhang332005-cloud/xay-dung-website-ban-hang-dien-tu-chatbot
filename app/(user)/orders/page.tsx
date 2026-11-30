import OrderHistoryView from "@/components/orders/OrderHistoryView";
import { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Đơn Hàng Của Tôi | ElectroStore",
  description: "Xem lịch sử mua hàng, theo dõi trạng thái xử lý và quản lý đơn hàng",
};

export default function OrdersPage() {
  return (
    <main className="min-h-screen w-full bg-neutral-100 dark:bg-neutral-950">
      <Suspense fallback={<div className="text-center py-20 text-sm text-zinc-500">Đang tải lịch sử đơn hàng...</div>}>
        <OrderHistoryView />
      </Suspense>
    </main>
  );
}
