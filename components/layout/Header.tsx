"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth.store";
import { useCartStore } from "@/stores/cart.store";
import { PERMISSION_DEFINITIONS, hasAdminPermission } from "@/lib/permissions";
import {
  ChevronDown,
  Cpu,
  LogOut,
  Search,
  ShieldCheck,
  ShoppingCart,
  User as UserIcon,
} from "lucide-react";

const Header = () => {
  const router = useRouter();
  const pathname = usePathname(); // Dòng này bị thiếu đã được thêm lại
  const { user, isHydrated, logout, initAuth } = useAuthStore();
  const { cart, fetchCart, resetCart } = useCartStore();
  const [quickSearch, setQuickSearch] = useState("");
  const [adminMenuOpen, setAdminMenuOpen] = useState(false);
  const adminMenuRef = useRef<HTMLDivElement | null>(null);

  const allowedAdminLinks = PERMISSION_DEFINITIONS.filter((def) =>
    hasAdminPermission(user, def.key)
  );

  useEffect(() => {
    setAdminMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (adminMenuRef.current && !adminMenuRef.current.contains(event.target as Node)) {
        setAdminMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  // Tự động tải giỏ hàng mỗi khi người dùng đăng nhập vào hệ thống
  useEffect(() => {
    if (user?.id) {
      fetchCart(user.id);
    }
  }, [user?.id, fetchCart]);

  const handleLogout = () => {
    logout();
    resetCart(); // Dọn sạch giỏ hàng trên giao diện khi đăng xuất
    router.push("/login");
  };

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const keyword = quickSearch.trim();
    router.push(keyword ? `/products?search=${encodeURIComponent(keyword)}` : "/products");
  };

  const navLinkClass = (href: string) =>
    `px-3 py-1.5 rounded-full text-sm font-medium transition ${
      pathname === href
        ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-sm"
        : "text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800/70"
    }`;

  return (
    <header className="sticky top-0 z-50 w-full bg-white/80 dark:bg-zinc-950/80 backdrop-blur-xl border-b border-zinc-200/70 dark:border-zinc-800/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Logo + Menu */}
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5 font-extrabold text-lg tracking-tight text-zinc-900 dark:text-white">
            <span className="p-1.5 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/25">
              <Cpu size={18} />
            </span>
            <span>Electro<span className="text-blue-600">Store</span></span>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            <Link href="/" className={navLinkClass("/")}>Trang chủ</Link>
            <Link href="/products" className={navLinkClass("/products")}>Sản phẩm</Link>
            {user && (
              <Link href="/orders" className={navLinkClass("/orders")}>Đơn hàng</Link>
            )}
            {user && allowedAdminLinks.length > 0 && (
              <div className="relative" ref={adminMenuRef}>
                <button
                  type="button"
                  onClick={() => setAdminMenuOpen((prev) => !prev)}
                  className={`px-3 py-1.5 rounded-full text-sm font-medium transition flex items-center gap-1.5 cursor-pointer ${
                    pathname.startsWith("/admin")
                      ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-sm"
                      : "text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800/70"
                  }`}
                >
                  <ShieldCheck size={15} />
                  <span>Quản trị</span>
                  <ChevronDown
                    size={14}
                    className={`transition-transform ${adminMenuOpen ? "rotate-180" : ""}`}
                  />
                </button>

                {adminMenuOpen && (
                  <div className="absolute left-0 mt-2 w-64 max-h-[75vh] overflow-y-auto rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xl py-2 z-50">
                    {allowedAdminLinks.map((item) => {
                      const isActiveItem =
                        pathname === item.href || pathname.startsWith(`${item.href}/`);
                      return (
                        <Link
                          key={item.key}
                          href={item.href}
                          onClick={() => setAdminMenuOpen(false)}
                          className={`block px-4 py-2 text-sm transition ${
                            isActiveItem
                              ? "bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 font-semibold"
                              : "text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                          }`}
                        >
                          {item.label}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </nav>
        </div>

        {/* Ô tìm kiếm nhanh ở giữa */}
        <form onSubmit={handleQuickSearch} className="hidden lg:flex relative w-72">
          <input
            type="text"
            suppressHydrationWarning
            value={quickSearch}
            onChange={(e) => setQuickSearch(e.target.value)}
            placeholder="Tìm MacBook, iPhone, Sony..."
            className="w-full pl-9 pr-4 py-1.5 rounded-full bg-zinc-100/90 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:bg-white dark:focus:bg-zinc-950 transition"
          />
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
        </form>

        {/* Giỏ hàng & Tài khoản */}
        <div className="flex items-center gap-3">
          <Link
            href="/cart"
            className="p-2 rounded-full text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-blue-600 transition relative"
            title="Giỏ hàng"
          >
            <ShoppingCart size={20} />
            {/* Quả cầu đỏ hiển thị số lượng món */}
            {cart && cart.totalItems > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-extrabold flex items-center justify-center shadow-md animate-in zoom-in-50 duration-200">
                {cart.totalItems > 99 ? "99+" : cart.totalItems}
              </span>
            )}
          </Link>

          {!isHydrated ? (
            <div className="w-24 h-8 bg-zinc-200 dark:bg-zinc-800 animate-pulse rounded-full"></div>
          ) : user ? (
            <div className="flex items-center gap-2">
              <Link
                href="/profile"
                title="Xem hồ sơ cá nhân"
                className="flex items-center gap-2 pl-2 pr-3 py-1 rounded-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 hover:border-blue-500 transition"
              >
                <span className="w-6 h-6 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white text-xs font-bold flex items-center justify-center">
                  {user.name ? user.name.charAt(0).toUpperCase() : <UserIcon size={12} />}
                </span>
                <span className="text-sm font-semibold text-zinc-800 dark:text-zinc-200 max-w-[110px] truncate">
                  {user.name || user.email}
                </span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                  {user.role}
                </span>
              </Link>

              <button
                onClick={handleLogout}
                title="Đăng xuất"
                className="p-2 text-zinc-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-full transition"
              >
                <LogOut size={18} />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="px-4 py-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-200 hover:text-blue-600 transition"
              >
                Đăng nhập
              </Link>
              <Link
                href="/register"
                className="px-4 py-1.5 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-90 rounded-full shadow-md shadow-blue-500/20 transition"
              >
                Đăng ký
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;