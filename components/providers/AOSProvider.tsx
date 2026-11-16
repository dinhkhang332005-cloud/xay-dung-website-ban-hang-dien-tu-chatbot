"use client";

import { useEffect } from "react";
import AOS from "aos";
import "aos/dist/aos.css";

export default function AOSProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Đợi 100ms để React hoàn thành Hydration xong xuôi mới kích hoạt AOS
    const timer = setTimeout(() => {
      AOS.init({
        duration: 700,
        once: true,
        easing: "ease-out-cubic",
        offset: 50,
      });
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  return <>{children}</>;
}