import CartView from "@/components/cart/CartView";
import { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Giỏ Hàng Công Nghệ | ElectroStore",
  description: "Xem và quản lý các thiết bị điện tử, laptop và phụ kiện trong giỏ hàng của bạn",
};

export default function CartPage() {
  return (
    <main className="min-h-screen w-full bg-neutral-100 dark:bg-neutral-950">
      <Suspense fallback={<div className="text-center py-20 text-sm text-zinc-500">Đang tải giỏ hàng...</div>}>
        <CartView />
      </Suspense>
    </main>
  );
}