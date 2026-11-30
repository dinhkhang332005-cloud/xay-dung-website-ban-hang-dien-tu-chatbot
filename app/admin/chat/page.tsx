import AdminChatView from "@/components/admin/AdminChatView";
import { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Tổng Đài CSKH | ElectroStore Admin",
  description: "Tiếp nhận và hỗ trợ khách hàng trực tiếp từ Chatbox AI",
};

export default function AdminChatPage() {
  return (
    <main className="min-h-screen w-full bg-neutral-100 dark:bg-neutral-950">
      <Suspense fallback={<div className="text-center py-20 text-sm text-zinc-500">Đang tải tổng đài CSKH...</div>}>
        <AdminChatView />
      </Suspense>
    </main>
  );
}
