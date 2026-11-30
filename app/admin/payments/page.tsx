import PaymentReviewView from "@/components/admin/PaymentReviewView";
import { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Kiểm Duyệt Thanh Toán | ElectroStore Admin",
  description: "Đối chiếu và phê duyệt ảnh biên lai chuyển khoản VietQR của khách hàng",
};

export default function AdminPaymentsPage() {
  return (
    <main className="min-h-screen w-full bg-neutral-100 dark:bg-neutral-950">
      <Suspense fallback={<div className="text-center py-20 text-sm text-zinc-500">Đang tải trang kiểm duyệt...</div>}>
        <PaymentReviewView />
      </Suspense>
    </main>
  );
}
