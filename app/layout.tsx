import type { Metadata } from "next";
import { Suspense } from "react"; // 1. Thêm import Suspense
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import AOSProvider from "@/components/providers/AOSProvider";
import ChatWidget from "@/components/chat/ChatWidget";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ElectroStore - Thế Giới Công Nghệ Chính Hãng",
  description: "Website bán hàng đồ điện tử, laptop gaming, smartphone và phụ kiện công nghệ",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="vi"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        <AOSProvider>
          {/* 2. Bọc Header vào Suspense để Next.js 16 render luồng mượt mà */}
          <Suspense fallback={<div className="h-16 w-full bg-white/80 dark:bg-zinc-950/80 border-b border-zinc-200/70" />}>
            <Header />
          </Suspense>

          <div className="flex-1">{children}</div>
          <Footer />
          <ChatWidget />
        </AOSProvider>
      </body>
    </html>
  );
}