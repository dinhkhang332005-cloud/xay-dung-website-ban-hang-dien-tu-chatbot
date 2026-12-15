import AdminImportListView from "@/components/admin/AdminImportListView";
import { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Quản Lý Phiếu Nhập Kho | ElectroStore Admin",
  description: "Danh sách phiếu nhập kho và trạng thái xác nhận nhập hàng",
};

export default function AdminImportsPage() {
  return (
    <main className="min-h-screen w-full bg-neutral-100 dark:bg-neutral-950">
      <Suspense
        fallback={
          <div className="text-center py-20 text-sm text-zinc-500">
            Đang tải phiếu nhập kho...
          </div>
        }
      >
        <AdminImportListView />
      </Suspense>
    </main>
  );
}
