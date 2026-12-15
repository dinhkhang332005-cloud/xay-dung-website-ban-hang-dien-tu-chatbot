import AdminImportDetailView from "@/components/admin/AdminImportDetailView";
import { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Xác Nhận Nhập Hàng | ElectroStore Admin",
  description: "Kiểm đếm chi tiết và xác nhận nhập hàng vào tồn kho",
};

export default function AdminImportDetailPage() {
  return (
    <main className="min-h-screen w-full bg-neutral-100 dark:bg-neutral-950">
      <Suspense
        fallback={
          <div className="text-center py-20 text-sm text-zinc-500">
            Đang tải chi tiết phiếu nhập kho...
          </div>
        }
      >
        <AdminImportDetailView />
      </Suspense>
    </main>
  );
}
