import CheckoutView from "@/components/checkout/CheckoutView";
import { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Thanh Toán & Đặt Hàng | ElectroStore",
  description: "Hoàn tất thông tin giao hàng và đặt mua sản phẩm công nghệ chính hãng",
};

export default function CheckoutPage() {
  return (
    <main className="min-h-screen w-full bg-neutral-100 dark:bg-neutral-950">
      <Suspense fallback={<div className="text-center py-20 text-sm text-zinc-500">Đang tải trang thanh toán...</div>}>
        <CheckoutView />
      </Suspense>
    </main>
  );
}
