import ProductCatalog from "@/components/products/ProductCatalog";
import { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Sản Phẩm Công Nghệ | ElectroStore",
  description: "Khám phá Laptop, Điện thoại, Tai nghe và Bàn phím cơ chính hãng",
};

export default function ProductsPage() {
  return (
    <main className="min-h-screen w-full bg-neutral-100 dark:bg-neutral-950">
      <Suspense fallback={<div className="text-center py-20 text-sm text-zinc-500">Đang tải cửa hàng...</div>}>
        <ProductCatalog />
      </Suspense>
    </main>
  );
}