import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Bắt đầu nạp dữ liệu mẫu vào PostgreSQL...");

  // 1. Tạo tài khoản ADMIN mẫu (Để dùng cho trang quản trị sau này)
  const adminPassword = await bcrypt.hash("Admin@123", 10);
  await prisma.user.upsert({
    where: { email: "admin@electrostore.com" },
    update: {},
    create: {
      name: "Quản Trị Viên",
      email: "admin@electrostore.com",
      password: adminPassword,
      role: "ADMIN",
      phoneNumber: "0901234567",
      address: "Quận 1, TP. Hồ Chí Minh",
    },
  });

  // 2. Tạo 4 Danh mục điện tử
  const categoriesData = [
    {
      name: "Laptop",
      slug: "laptop",
      description: "Laptop văn phòng, lập trình và Laptop Gaming hiệu năng cao",
      imageUrl: "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800",
    },
    {
      name: "Điện thoại",
      slug: "dien-thoai",
      description: "Smartphone chính hãng Apple, Samsung, Xiaomi mới nhất",
      imageUrl: "https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=800",
    },
    {
      name: "Tai nghe",
      slug: "tai-nghe",
      description: "Tai nghe chống ồn chủ động, tai nghe Bluetooth & Gaming",
      imageUrl: "https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?w=800",
    },
    {
      name: "Bàn phím cơ",
      slug: "ban-phim-co",
      description: "Bàn phím cơ Custom, không dây hỗ trợ Windows & Mac",
      imageUrl: "https://images.unsplash.com/photo-1595225476474-87563907a212?w=800",
    },
  ];

  const categoryMap: Record<string, string> = {};
  for (const cat of categoriesData) {
    const created = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { imageUrl: cat.imageUrl },
      create: cat,
    });
    categoryMap[cat.slug] = created.id;
  }

  // 3. Tạo 6 Sản phẩm điện tử kèm Thông số kỹ thuật chi tiết
  const productsData = [
    {
      name: "MacBook Air M3 13 inch 2024 (16GB / 512GB)",
      slug: "macbook-air-m3-13-inch-2024",
      description:
        "MacBook Air M3 siêu mỏng nhẹ với chip Apple M3 thế hệ mới mang lại hiệu năng vượt trội, thời lượng pin lên đến 18 giờ và màn hình Liquid Retina sắc nét.",
      price: 31990000,
      originalPrice: 34990000,
      stockQuantity: 15,
      brand: "Apple",
      warrantyMonths: 12,
      isFeatured: true,
      images: [
        "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800",
        "https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?w=800",
      ],
      categoryId: categoryMap["laptop"],
      specs: [
        { specKey: "CPU", specValue: "Apple M3 8 nhân" },
        { specKey: "RAM", specValue: "16GB Unified Memory" },
        { specKey: "Ổ cứng", specValue: "512GB SSD" },
        { specKey: "Màn hình", specValue: "13.6 inch Liquid Retina" },
      ],
    },
    {
      name: "Laptop Gaming Asus ROG Strix G16 (i7-13650HX / RTX 4060)",
      slug: "asus-rog-strix-g16-rtx-4060",
      description:
        "Chiến game AAA mượt mà với card đồ họa RTX 4060, tản nhiệt 3 quạt thông minh cùng màn hình tần số quét 165Hz chuẩn màu sRGB 100%.",
      price: 35490000,
      originalPrice: 38990000,
      stockQuantity: 8,
      brand: "Asus",
      warrantyMonths: 24,
      isFeatured: true,
      images: [
        "https://images.unsplash.com/photo-1603302576837-37561b2e2302?w=800",
      ],
      categoryId: categoryMap["laptop"],
      specs: [
        { specKey: "CPU", specValue: "Intel Core i7-13650HX" },
        { specKey: "Card đồ họa", specValue: "NVIDIA GeForce RTX 4060 8GB" },
        { specKey: "RAM", specValue: "16GB DDR5 4800MHz" },
        { specKey: "Ổ cứng", specValue: "512GB NVMe PCIe 4.0 SSD" },
        { specKey: "Màn hình", specValue: "16 inch FHD+ 165Hz" },
      ],
    },
    {
      name: "iPhone 15 Pro Max 256GB Chính Hãng VN/A",
      slug: "iphone-15-pro-max-256gb",
      description:
        "Thiết kế khung viền Titan chuẩn hàng không vũ trụ siêu bền, chip A17 Pro mạnh mẽ hỗ trợ chơi game console và camera zoom quang học 5x.",
      price: 29490000,
      originalPrice: 34990000,
      stockQuantity: 25,
      brand: "Apple",
      warrantyMonths: 12,
      isFeatured: true,
      images: [
        "https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=800",
      ],
      categoryId: categoryMap["dien-thoai"],
      specs: [
        { specKey: "Chip xử lý", specValue: "Apple A17 Pro" },
        { specKey: "Bộ nhớ trong", specValue: "256GB" },
        { specKey: "Màn hình", specValue: "6.7 inch Super Retina XDR 120Hz" },
        { specKey: "Cổng sạc", specValue: "USB-C" },
      ],
    },
    {
      name: "Samsung Galaxy S24 Ultra 5G (12GB / 256GB)",
      slug: "samsung-galaxy-s24-ultra-256gb",
      description:
        "Tích hợp quyền năng Galaxy AI dịch thuật trực tiếp, khoanh tròn tìm kiếm thông minh, bút S-Pen đi kèm và camera 200MP siêu nét.",
      price: 26990000,
      originalPrice: 33990000,
      stockQuantity: 18,
      brand: "Samsung",
      warrantyMonths: 12,
      isFeatured: true,
      images: [
        "https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=800",
      ],
      categoryId: categoryMap["dien-thoai"],
      specs: [
        { specKey: "Chip xử lý", specValue: "Snapdragon 8 Gen 3 for Galaxy" },
        { specKey: "RAM", specValue: "12GB" },
        { specKey: "Bộ nhớ trong", specValue: "256GB" },
        { specKey: "Pin", specValue: "5000 mAh, Sạc nhanh 45W" },
      ],
    },
    {
      name: "Tai nghe Chống Ồn Sony WH-1000XM5",
      slug: "tai-nghe-sony-wh-1000xm5",
      description:
        "Khả năng chống ồn chủ động hàng đầu thế giới với 8 micro thu âm, chất âm Hi-Res Audio và pin nghe nhạc liên tục 30 giờ.",
      price: 6990000,
      originalPrice: 8490000,
      stockQuantity: 30,
      brand: "Sony",
      warrantyMonths: 12,
      isFeatured: false,
      images: [
        "https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?w=800",
      ],
      categoryId: categoryMap["tai-nghe"],
      specs: [
        { specKey: "Công nghệ", specValue: "Chống ồn chủ động ANC, Bluetooth 5.2" },
        { specKey: "Thời lượng pin", specValue: "30 giờ (bật ANC)" },
        { specKey: "Trọng lượng", specValue: "250g" },
      ],
    },
    {
      name: "Bàn phím cơ Keychron Q1 Pro QMK/VIA Không Dây",
      slug: "ban-phim-co-keychron-q1-pro",
      description:
        "Bàn phím cơ Custom khung nhôm CNC nguyên khối, hỗ trợ Hot-swap thay switch dễ dàng và kết nối Bluetooth 3 thiết bị cùng lúc.",
      price: 4290000,
      originalPrice: 4890000,
      stockQuantity: 12,
      brand: "Keychron",
      warrantyMonths: 12,
      isFeatured: false,
      images: [
        "https://images.unsplash.com/photo-1595225476474-87563907a212?w=800",
      ],
      categoryId: categoryMap["ban-phim-co"],
      specs: [
        { specKey: "Layout", specValue: "75% (84 phím)" },
        { specKey: "Chất liệu khung", specValue: "Nhôm CNC nguyên khối" },
        { specKey: "Kết nối", specValue: "Bluetooth 5.1 / Dây USB-C" },
        { specKey: "Switch", specValue: "Keychron K Pro Red (Hot-swap)" },
      ],
    },
  ];

  for (const item of productsData) {
    const existing = await prisma.product.findUnique({ where: { slug: item.slug } });
    if (!existing) {
      const { specs, ...productFields } = item;
      await prisma.product.create({
        data: {
          ...productFields,
          specifications: {
            create: specs,
          },
        },
      });
    } else {
      await prisma.product.update({
        where: { id: existing.id },
        data: { images: item.images },
      });
    }
  }

  console.log("✅ Nạp dữ liệu mẫu thành công!");
  console.log("👉 Tài khoản Admin mẫu: admin@electrostore.com / Admin@123");
}

main()
  .catch((e) => {
    console.error("❌ Lỗi khi chạy seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });