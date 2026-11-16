import ProductDetail from "@/components/products/ProductDetail";
import { Suspense } from "react";

export default function ProductDetailPage() {
  return (
    <main className="min-h-screen w-full bg-neutral-100 dark:bg-neutral-950">
      <Suspense fallback={<div className="text-center py-20 text-sm text-zinc-500">Đang tải chi tiết sản phẩm...</div>}>
        <ProductDetail />
      </Suspense>
    </main>
  );
}