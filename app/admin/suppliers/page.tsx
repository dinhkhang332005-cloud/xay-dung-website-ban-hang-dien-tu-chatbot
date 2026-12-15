import AdminSupplierView from "@/components/admin/AdminSupplierView";
import { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Quản Lý Nhà Cung Cấp | ElectroStore Admin",
  description: "Quản lý đối tác phân phối và nguồn hàng của cửa hàng",
};

export default function AdminSuppliersPage() {
  return (
    <main className="min-h-screen w-full bg-neutral-100 dark:bg-neutral-950">
      <Suspense
        fallback={
          <div className="text-center py-20 text-sm text-zinc-500">
            Đang tải danh sách nhà cung cấp...
          </div>
        }
      >
        <AdminSupplierView />
      </Suspense>
    </main>
  );
}
