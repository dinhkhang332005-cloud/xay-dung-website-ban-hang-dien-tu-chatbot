import Link from "next/link";
import { Cpu, Mail, MapPin, Phone } from "lucide-react";

const Footer = () => {
  return (
    <footer className="bg-zinc-950 text-zinc-400 border-t border-zinc-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Cột 1: Thương hiệu */}
          <div className="md:col-span-1 space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5 text-white font-bold text-xl tracking-tight">
              <span className="p-1.5 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 text-white shadow-lg shadow-blue-500/30">
                <Cpu size={20} />
              </span>
              <span>ElectroStore</span>
            </Link>
            <p className="text-xs leading-relaxed text-zinc-400">
              Hệ thống bán lẻ thiết bị điện tử chính hãng hàng đầu, tích hợp Trợ lý AI tư vấn cấu hình thông minh 24/7.
            </p>
          </div>

          {/* Cột 2: Khám phá */}
          <div>
            <h4 className="text-sm font-semibold text-white mb-4">Sản phẩm</h4>
            <ul className="space-y-2.5 text-xs">
              <li><Link href="/products?category=laptop" className="hover:text-white transition">Laptop & MacBook</Link></li>
              <li><Link href="/products?category=dien-thoai" className="hover:text-white transition">Điện thoại Flagship</Link></li>
              <li><Link href="/products?category=tai-nghe" className="hover:text-white transition">Tai nghe & Âm thanh</Link></li>
              <li><Link href="/products?category=ban-phim-co" className="hover:text-white transition">Bàn phím cơ Custom</Link></li>
            </ul>
          </div>

          {/* Cột 3: Hỗ trợ */}
          <div>
            <h4 className="text-sm font-semibold text-white mb-4">Hỗ trợ khách hàng</h4>
            <ul className="space-y-2.5 text-xs">
              <li><Link href="/profile" className="hover:text-white transition">Tài khoản của tôi</Link></li>
              <li><Link href="/forgot-password" className="hover:text-white transition">Khôi phục mật khẩu</Link></li>
              <li><span className="cursor-default">Chính sách bảo hành 12–24 tháng</span></li>
              <li><span className="cursor-default">Giao hàng hỏa tốc toàn quốc</span></li>
            </ul>
          </div>

          {/* Cột 4: Liên hệ */}
          <div>
            <h4 className="text-sm font-semibold text-white mb-4">Liên hệ</h4>
            <ul className="space-y-2.5 text-xs">
              <li className="flex items-center gap-2"><MapPin size={14} className="text-blue-400 shrink-0" /> Quận 1, TP. Hồ Chí Minh</li>
              <li className="flex items-center gap-2"><Phone size={14} className="text-blue-400 shrink-0" /> 1900 6868 (Miễn phí)</li>
              <li className="flex items-center gap-2"><Mail size={14} className="text-blue-400 shrink-0" /> support@electrostore.vn</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-zinc-800/80 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-zinc-500">
          <p>© 2026 ElectroStore. Đồ án Website Bán Hàng Điện Tử Tích Hợp AI Chatbot.</p>
          <p>Thiết kế bởi Đình Khang</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;