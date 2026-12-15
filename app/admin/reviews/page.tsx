import AdminReviewView from "@/components/admin/AdminReviewView";
import { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Quản Lý Đánh Giá | ElectroStore Admin",
  description: "Theo dõi và kiểm duyệt đánh giá sản phẩm từ khách hàng",
};

export default function AdminReviewsPage() {
  return (
    <main className="min-h-screen w-full bg-neutral-100 dark:bg-neutral-950">
      <Suspense
        fallback={
          <div className="text-center py-20 text-sm text-zinc-500">
            Đang tải danh sách đánh giá...
          </div>
        }
      >
        <AdminReviewView />
      </Suspense>
    </main>
  );
}
