import AdminCategoryView from "@/components/admin/AdminCategoryView";
import { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Quản Lý Loại Hàng | ElectroStore Admin",
  description: "Thêm, sửa, xóa các danh mục loại hàng điện tử",
};

export default function AdminCategoriesPage() {
  return (
    <main className="min-h-screen w-full bg-neutral-100 dark:bg-neutral-950">
      <Suspense
        fallback={
          <div className="text-center py-20 text-sm text-zinc-500">
            Đang tải danh sách loại hàng...
          </div>
        }
      >
        <AdminCategoryView />
      </Suspense>
    </main>
  );
}
