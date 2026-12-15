import AdminImportCreateView from "@/components/admin/AdminImportCreateView";
import { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Tạo Phiếu Nhập Kho | ElectroStore Admin",
  description: "Tạo phiếu nhập kho mới hoặc cập nhật chi tiết mặt hàng nhập",
};

export default function AdminImportCreatePage() {
  return (
    <main className="min-h-screen w-full bg-neutral-100 dark:bg-neutral-950">
      <Suspense
        fallback={
          <div className="text-center py-20 text-sm text-zinc-500">
            Đang tải trang tạo phiếu nhập kho...
          </div>
        }
      >
        <AdminImportCreateView />
      </Suspense>
    </main>
  );
}
