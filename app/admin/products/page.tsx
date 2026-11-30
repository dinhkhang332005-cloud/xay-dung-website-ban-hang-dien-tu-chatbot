import AdminProductView from "@/components/admin/AdminProductView";
import { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Quản Lý Kho & Sản Phẩm | ElectroStore Admin",
  description: "Thêm sản phẩm mới, nhập số lượng tồn kho và cập nhật thông số kỹ thuật",
};

export default function AdminProductsPage() {
  return (
    <main className="min-h-screen w-full bg-neutral-100 dark:bg-neutral-950">
      <Suspense
        fallback={
          <div className="text-center py-20 text-sm text-zinc-500">
            Đang tải trang quản lý kho sản phẩm...
          </div>
        }
      >
        <AdminProductView />
      </Suspense>
    </main>
  );
}
