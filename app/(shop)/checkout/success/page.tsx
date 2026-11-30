import CheckoutSuccessView from "@/components/checkout/CheckoutSuccessView";
import { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Đặt Hàng Thành Công | ElectroStore",
  description: "Chi tiết xác nhận đơn hàng vừa đặt tại ElectroStore",
};

export default function CheckoutSuccessPage() {
  return (
    <main className="min-h-screen w-full bg-neutral-100 dark:bg-neutral-950">
      <Suspense fallback={<div className="text-center py-20 text-sm text-zinc-500">Đang tải thông tin đơn hàng...</div>}>
        <CheckoutSuccessView />
      </Suspense>
    </main>
  );
}
