import ExcelJS from "exceljs";
import { ExcelProductRowInput, productService } from "@/services/product.service";
import { createProductSchema, updateProductSchema } from "@/validations/product.schema";
import { createCategorySchema, updateCategorySchema } from "@/validations/category.schema";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB
const MAX_EXCEL_SIZE = 5 * 1024 * 1024; // 5MB

const TEMPLATE_HEADERS = [
  "name",
  "category",
  "brand",
  "price",
  "originalPrice",
  "stockQuantity",
  "warrantyMonths",
  "images",
  "specs",
  "description",
  "isFeatured",
  "isActive",
] as const;

const HEADER_ALIAS_MAP: Record<string, string> = {
  name: "name",
  ten: "name",
  "ten san pham": "name",
  category: "category",
  "danh muc": "category",
  brand: "brand",
  hang: "brand",
  "thuong hieu": "brand",
  price: "price",
  gia: "price",
  "gia ban": "price",
  originalprice: "originalPrice",
  "gia goc": "originalPrice",
  stockquantity: "stockQuantity",
  stock: "stockQuantity",
  "ton kho": "stockQuantity",
  "so luong": "stockQuantity",
  warrantymonths: "warrantyMonths",
  warranty: "warrantyMonths",
  "bao hanh": "warrantyMonths",
  images: "images",
  image: "images",
  anh: "images",
  "hinh anh": "images",
  specs: "specs",
  specifications: "specs",
  "thong so": "specs",
  description: "description",
  "mo ta": "description",
  isfeatured: "isFeatured",
  featured: "isFeatured",
  "noi bat": "isFeatured",
  isactive: "isActive",
  active: "isActive",
  "mo ban": "isActive",
};

function cellToString(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value).trim();
  }
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "object") {
    if ("hyperlink" in value && typeof value.hyperlink === "string") {
      return value.hyperlink.trim();
    }
    if ("text" in value && typeof value.text === "string") {
      return value.text.trim();
    }
    if ("richText" in value && Array.isArray(value.richText)) {
      return value.richText.map((part) => part.text || "").join("").trim();
    }
    if ("result" in value && value.result !== undefined && value.result !== null) {
      return String(value.result).trim();
    }
  }
  return "";
}

function parseExcelSpecs(raw: string): Array<{ specKey: string; specValue: string }> {
  if (!raw) return [];
  return raw
    .split(/[;\n]+/)
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const colonIdx = entry.indexOf(":");
      if (colonIdx === -1) return null;
      const specKey = entry.slice(0, colonIdx).trim();
      const specValue = entry.slice(colonIdx + 1).trim();
      return specKey && specValue ? { specKey, specValue } : null;
    })
    .filter((item): item is { specKey: string; specValue: string } => item !== null);
}

function parseBooleanFlag(raw: string, fallback: boolean): boolean {
  if (!raw) return fallback;
  const norm = raw.trim().toLowerCase();
  if (["true", "1", "yes", "co", "có"].includes(norm)) return true;
  if (["false", "0", "no", "khong", "không"].includes(norm)) return false;
  return fallback;
}

export const ProductController = {
  // 1. Lấy danh sách danh mục
  getCategories: async () => {
    try {
      const categories = await productService.getCategories();
      return NextResponse.json({ categories }, { status: 200 });
    } catch (error) {
      console.error("Lỗi Controller Danh mục:", error);
      return NextResponse.json(
        { message: "Không thể tải danh sách danh mục!" },
        { status: 500 }
      );
    }
  },

  // 2. Lấy danh sách sản phẩm (Tìm kiếm, Lọc, Sắp xếp, Phân trang)
  getProducts: async (req: NextRequest) => {
    try {
      const { searchParams } = req.nextUrl;

      const search = searchParams.get("search") || undefined;
      const categorySlug = searchParams.get("category") || undefined;
      const brand = searchParams.get("brand") || undefined;
      const featured = searchParams.get("featured") === "true";
      const sort = (searchParams.get("sort") as "newest" | "price_asc" | "price_desc") || "newest";
      const page = Math.max(1, Number(searchParams.get("page")) || 1);
      const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit")) || 12));

      const result = await productService.getProducts({
        search,
        categorySlug,
        brand,
        featured,
        sort,
        page,
        limit,
      });

      return NextResponse.json(result, { status: 200 });
    } catch (error) {
      console.error("Lỗi Controller Sản phẩm:", error);
      return NextResponse.json(
        { message: "Không thể tải danh sách sản phẩm!" },
        { status: 500 }
      );
    }
  },

  // 3. Lấy chi tiết 1 sản phẩm theo slug
  getProductDetail: async (slug: string) => {
    try {
      const product = await productService.getProductBySlug(slug);
      return NextResponse.json({ product }, { status: 200 });
    } catch (error: any) {
      if (error.message === "PRODUCT_NOT_FOUND") {
        return NextResponse.json(
          { message: "Sản phẩm không tồn tại hoặc đã ngừng kinh doanh!" },
          { status: 404 }
        );
      }

      console.error("Lỗi Controller Chi tiết sản phẩm:", error);
      return NextResponse.json(
        { message: "Lỗi máy chủ khi tải chi tiết sản phẩm!" },
        { status: 500 }
      );
    }
  },

  // 4. GET /api/admin/products?adminId=...&search=...: Admin lấy danh sách toàn bộ kho hàng
  getAdminProducts: async (req: NextRequest) => {
    try {
      const adminId = req.nextUrl.searchParams.get("adminId");
      const search = req.nextUrl.searchParams.get("search") || undefined;

      if (!adminId) {
        return NextResponse.json(
          { message: "Vui lòng đăng nhập tài khoản quản trị!" },
          { status: 401 }
        );
      }

      const products = await productService.getAdminProducts(adminId, search);
      return NextResponse.json({ products }, { status: 200 });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "";
      if (message === "FORBIDDEN") {
        return NextResponse.json(
          { message: "Chỉ tài khoản ADMIN mới có quyền quản lý kho sản phẩm!" },
          { status: 403 }
        );
      }

      console.error("Lỗi Controller Kho sản phẩm Admin:", error);
      return NextResponse.json(
        { message: "Không thể tải danh sách kho sản phẩm!" },
        { status: 500 }
      );
    }
  },

  // 5. POST /api/admin/products: Admin thêm sản phẩm mới vào kho
  createProductByAdmin: async (req: NextRequest) => {
    try {
      const body = await req.json().catch(() => ({}));
      const validation = createProductSchema.safeParse(body);

      if (!validation.success) {
        const firstError = Object.values(validation.error.flatten().fieldErrors).flat()[0];
        return NextResponse.json(
          {
            message: firstError || "Thông tin sản phẩm chưa hợp lệ!",
            errors: validation.error.flatten().fieldErrors,
          },
          { status: 400 }
        );
      }

      const product = await productService.createProductByAdmin(validation.data);
      return NextResponse.json(
        { message: "Đã thêm sản phẩm mới vào kho thành công!", product },
        { status: 201 }
      );
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "";
      if (message === "FORBIDDEN") {
        return NextResponse.json(
          { message: "Chỉ tài khoản ADMIN mới có quyền thêm sản phẩm!" },
          { status: 403 }
        );
      }
      if (message === "CATEGORY_NOT_FOUND") {
        return NextResponse.json(
          { message: "Danh mục sản phẩm không tồn tại!" },
          { status: 400 }
        );
      }

      console.error("Lỗi Controller Thêm sản phẩm:", error);
      return NextResponse.json(
        { message: "Không thể thêm sản phẩm lúc này!" },
        { status: 500 }
      );
    }
  },

  // 6. PATCH /api/admin/products/[id]: Admin sửa sản phẩm hoặc nhập thêm tồn kho
  updateProductByAdmin: async (req: NextRequest, productId: string) => {
    try {
      const body = await req.json().catch(() => ({}));
      const validation = updateProductSchema.safeParse(body);

      if (!validation.success) {
        const firstError = Object.values(validation.error.flatten().fieldErrors).flat()[0];
        return NextResponse.json(
          {
            message: firstError || "Thông tin cập nhật sản phẩm chưa hợp lệ!",
            errors: validation.error.flatten().fieldErrors,
          },
          { status: 400 }
        );
      }

      const product = await productService.updateProductByAdmin(productId, validation.data);
      return NextResponse.json(
        { message: "Cập nhật sản phẩm thành công!", product },
        { status: 200 }
      );
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "";
      if (message === "FORBIDDEN") {
        return NextResponse.json(
          { message: "Chỉ tài khoản ADMIN mới có quyền sửa sản phẩm!" },
          { status: 403 }
        );
      }
      if (message === "PRODUCT_NOT_FOUND") {
        return NextResponse.json(
          { message: "Không tìm thấy sản phẩm trong kho!" },
          { status: 404 }
        );
      }
      if (message === "CATEGORY_NOT_FOUND") {
        return NextResponse.json(
          { message: "Danh mục sản phẩm không tồn tại!" },
          { status: 400 }
        );
      }

      console.error("Lỗi Controller Cập nhật sản phẩm:", error);
      return NextResponse.json(
        { message: "Không thể cập nhật sản phẩm lúc này!" },
        { status: 500 }
      );
    }
  },

  // 7. POST /api/admin/products/upload: Admin tải ảnh sản phẩm từ máy
  uploadProductImage: async (req: NextRequest) => {
    try {
      const formData = await req.formData();
      const adminId = String(formData.get("adminId") || "");
      const file = formData.get("image");

      if (!adminId) {
        return NextResponse.json(
          { message: "Vui lòng đăng nhập tài khoản quản trị!" },
          { status: 401 }
        );
      }

      await productService.assertAdmin(adminId);

      if (!(file instanceof File)) {
        return NextResponse.json(
          { message: "Vui lòng chọn file ảnh sản phẩm!" },
          { status: 400 }
        );
      }

      const ext = MIME_TO_EXT[file.type];
      if (!ext) {
        return NextResponse.json(
          { message: "Chỉ hỗ trợ định dạng ảnh JPG, PNG hoặc WebP!" },
          { status: 400 }
        );
      }

      if (file.size <= 0 || file.size > MAX_IMAGE_SIZE) {
        return NextResponse.json(
          { message: "Dung lượng ảnh không hợp lệ (tối đa 5MB)!" },
          { status: 400 }
        );
      }

      const uploadDir = path.join(process.cwd(), "uploads", "products");
      await mkdir(uploadDir, { recursive: true });

      const filename = `prod-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const fileBuffer = Buffer.from(await file.arrayBuffer());
      await writeFile(path.join(uploadDir, filename), fileBuffer);

      return NextResponse.json(
        { message: "Tải ảnh lên thành công!", url: `/api/uploads/products/${filename}` },
        { status: 201 }
      );
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "";
      if (message === "FORBIDDEN") {
        return NextResponse.json(
          { message: "Chỉ tài khoản ADMIN mới có quyền tải ảnh sản phẩm!" },
          { status: 403 }
        );
      }

      console.error("Lỗi Controller Upload ảnh sản phẩm:", error);
      return NextResponse.json(
        { message: "Không thể tải ảnh sản phẩm lúc này!" },
        { status: 500 }
      );
    }
  },

  // 8. GET /api/admin/products/template: Tải file Excel (.xlsx) mẫu để nhập sản phẩm
  downloadProductTemplate: async () => {
    try {
      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet("SanPham");

      sheet.columns = [
        { header: "name", key: "name", width: 34 },
        { header: "category", key: "category", width: 16 },
        { header: "brand", key: "brand", width: 14 },
        { header: "price", key: "price", width: 15 },
        { header: "originalPrice", key: "originalPrice", width: 15 },
        { header: "stockQuantity", key: "stockQuantity", width: 14 },
        { header: "warrantyMonths", key: "warrantyMonths", width: 15 },
        { header: "images", key: "images", width: 42 },
        { header: "specs", key: "specs", width: 40 },
        { header: "description", key: "description", width: 42 },
        { header: "isFeatured", key: "isFeatured", width: 12 },
        { header: "isActive", key: "isActive", width: 12 },
      ];

      sheet.getRow(1).font = { bold: true };

      const sampleRows = [
        {
          name: "Laptop Dell XPS 14 2025 (16GB / 1TB)",
          category: "laptop",
          brand: "Dell",
          price: 42990000,
          originalPrice: 45990000,
          stockQuantity: 10,
          warrantyMonths: 12,
          images: "https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=800",
          specs: "CPU: Intel Core Ultra 7; RAM: 16GB LPDDR5x; SSD: 1TB NVMe; Màn hình: 14.5 inch OLED",
          description:
            "Laptop cao cấp màn hình OLED sắc nét, vỏ nhôm CNC nguyên khối gọn nhẹ phù hợp lập trình và đồ họa.",
          isFeatured: true,
          isActive: true,
        },
        {
          name: "Laptop Lenovo ThinkPad X1 Carbon Gen 12 (32GB / 1TB)",
          category: "laptop",
          brand: "Lenovo",
          price: 46990000,
          originalPrice: 49990000,
          stockQuantity: 8,
          warrantyMonths: 24,
          images: "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800",
          specs: "CPU: Intel Core Ultra 7 155H; RAM: 32GB; SSD: 1TB PCIe 4.0; Trọng lượng: 1.09kg",
          description:
            "Ultrabook doanh nhân siêu bền nhẹ chuẩn quân đội, bàn phím ThinkPad trứ danh và bảo mật vân tay cao cấp.",
          isFeatured: false,
          isActive: true,
        },
        {
          name: "Laptop Acer Nitro V 15 Gaming (i5-13420H / RTX 4050)",
          category: "laptop",
          brand: "Acer",
          price: 21990000,
          originalPrice: 24990000,
          stockQuantity: 14,
          warrantyMonths: 12,
          images: "https://images.unsplash.com/photo-1603302576837-37561b2e2302?w=800",
          specs: "CPU: Intel Core i5-13420H; GPU: RTX 4050 6GB; RAM: 16GB DDR5; Màn hình: 15.6 inch 144Hz",
          description:
            "Laptop gaming quốc dân hiệu năng vượt tầm giá với RTX 4050 DLSS 3 và màn hình 144Hz mượt mà.",
          isFeatured: false,
          isActive: true,
        },
        {
          name: "iPhone 16 Pro Max 256GB Chính Hãng VN/A",
          category: "dien-thoai",
          brand: "Apple",
          price: 33490000,
          originalPrice: 34990000,
          stockQuantity: 20,
          warrantyMonths: 12,
          images: "https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=800",
          specs: "Chip: Apple A18 Pro; Bộ nhớ: 256GB; Màn hình: 6.9 inch Super Retina XDR; Camera: 48MP Fusion",
          description:
            "Flagship mới nhất từ Apple với nút Camera Control chuyên dụng, chip A18 Pro và khung Titan cấp 5 siêu nhẹ.",
          isFeatured: true,
          isActive: true,
        },
        {
          name: "Xiaomi 14 Ultra 5G (16GB / 512GB)",
          category: "dien-thoai",
          brand: "Xiaomi",
          price: 27990000,
          originalPrice: 31990000,
          stockQuantity: 12,
          warrantyMonths: 18,
          images: "https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=800",
          specs: "Chip: Snapdragon 8 Gen 3; RAM: 16GB; Bộ nhớ: 512GB; Camera: Ống kính Leica Summilux 50MP",
          description:
            "Smartphone chuyên nhiếp ảnh hợp tác Leica với cảm biến 1 inch, khẩu độ biến thiên và sạc nhanh 90W.",
          isFeatured: false,
          isActive: true,
        },
        {
          name: "Samsung Galaxy Z Fold6 5G (12GB / 256GB)",
          category: "dien-thoai",
          brand: "Samsung",
          price: 38990000,
          originalPrice: 43990000,
          stockQuantity: 9,
          warrantyMonths: 12,
          images: "https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=800",
          specs: "Chip: Snapdragon 8 Gen 3; RAM: 12GB; Màn hình chính: 7.6 inch Dynamic AMOLED 2X; Kháng nước: IP48",
          description:
            "Điện thoại gập đa nhiệm đỉnh cao với Galaxy AI, khung Armor Aluminum mỏng nhẹ và bản lề gập phẳng.",
          isFeatured: false,
          isActive: true,
        },
        {
          name: "Tai nghe Apple AirPods Pro 2 USB-C",
          category: "tai-nghe",
          brand: "Apple",
          price: 5690000,
          originalPrice: 6190000,
          stockQuantity: 25,
          warrantyMonths: 12,
          images: "https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?w=800",
          specs: "Chip: Apple H2; Chống ồn: ANC thế hệ 2; Cổng sạc: USB-C MagSafe; Pin: Tới 30 giờ kèm hộp",
          description:
            "Tai nghe True Wireless chống ồn chủ động gấp đôi thế hệ trước, âm thanh thích ứng thông minh và chống bụi nước IP54.",
          isFeatured: false,
          isActive: true,
        },
        {
          name: "Tai nghe Bose QuietComfort Ultra",
          category: "tai-nghe",
          brand: "Bose",
          price: 8490000,
          originalPrice: 9990000,
          stockQuantity: 15,
          warrantyMonths: 12,
          images: "https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?w=800",
          specs: "Công nghệ: CustomTune ANC; Âm thanh: Bose Immersive Audio; Pin: 24 giờ; Kết nối: Bluetooth 5.3",
          description:
            "Tai nghe chụp tai chống ồn hàng đầu của Bose với âm thanh không gian sống động và đệm tai siêu êm.",
          isFeatured: false,
          isActive: true,
        },
        {
          name: "Bàn phím cơ Logitech G Pro X TKL Lightspeed",
          category: "ban-phim-co",
          brand: "Logitech",
          price: 3990000,
          originalPrice: 4490000,
          stockQuantity: 16,
          warrantyMonths: 24,
          images: "https://images.unsplash.com/photo-1595225476474-87563907a212?w=800",
          specs: "Layout: TKL 87 phím; Kết nối: Lightspeed / Bluetooth / USB-C; Keycap: PBT Double-shot; Switch: GX Tactile",
          description:
            "Bàn phím cơ không dây chuẩn thi đấu eSports độ trễ siêu thấp 1ms, LED RGB LIGHTSYNC và hộp đựng đi kèm.",
          isFeatured: false,
          isActive: true,
        },
        {
          name: "Bàn phím cơ Akko 5075B Plus Không Dây",
          category: "ban-phim-co",
          brand: "Akko",
          price: 1890000,
          originalPrice: 2190000,
          stockQuantity: 22,
          warrantyMonths: 12,
          images: "https://images.unsplash.com/photo-1595225476474-87563907a212?w=800",
          specs: "Layout: 75% có núm xoay; Cấu trúc: Gasket Mount; Kết nối: 3 chế độ; Pin: 3000mAh",
          description:
            "Bàn phím cơ cấu trúc Gasket Mount gõ cực êm, có núm xoay âm lượng tiện lợi và hỗ trợ Hot-swap 5 pin.",
          isFeatured: false,
          isActive: true,
        },
      ];

      sheet.addRows(sampleRows);

      const buffer = await workbook.xlsx.writeBuffer();
      return new NextResponse(new Uint8Array(buffer), {
        status: 200,
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": 'attachment; filename="electrostore-products-template.xlsx"',
          "Cache-Control": "no-store, max-age=0",
        },
      });
    } catch (error) {
      console.error("Lỗi tạo file Excel mẫu:", error);
      return NextResponse.json(
        { message: "Không thể tạo file Excel mẫu lúc này!" },
        { status: 500 }
      );
    }
  },

  // 9. POST /api/admin/products/import: Import hàng loạt sản phẩm từ file Excel (.xlsx)
  importProductsExcel: async (req: NextRequest) => {
    try {
      const formData = await req.formData();
      const adminId = String(formData.get("adminId") || "");
      const file = formData.get("file");

      if (!adminId) {
        return NextResponse.json(
          { message: "Vui lòng đăng nhập tài khoản quản trị!" },
          { status: 401 }
        );
      }

      await productService.assertAdmin(adminId);

      if (!(file instanceof File)) {
        return NextResponse.json(
          { message: "Vui lòng chọn file Excel (.xlsx)!" },
          { status: 400 }
        );
      }

      if (!file.name.toLowerCase().endsWith(".xlsx")) {
        return NextResponse.json(
          { message: "Chỉ hỗ trợ định dạng file Excel .xlsx!" },
          { status: 400 }
        );
      }

      if (file.size <= 0 || file.size > MAX_EXCEL_SIZE) {
        return NextResponse.json(
          { message: "Dung lượng file Excel không hợp lệ (tối đa 5MB)!" },
          { status: 400 }
        );
      }

      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(await file.arrayBuffer());
      const sheet = workbook.worksheets[0];

      if (!sheet || sheet.rowCount < 2) {
        return NextResponse.json(
          { message: "File Excel chưa có dữ liệu sản phẩm nào (tối thiểu từ dòng 2)!" },
          { status: 400 }
        );
      }

      const headerRow = sheet.getRow(1);
      const columnFieldMap = new Map<number, string>();
      headerRow.eachCell((cell, colNumber) => {
        const rawHeader = cellToString(cell.value).toLowerCase();
        const mapped = HEADER_ALIAS_MAP[rawHeader];
        if (mapped) {
          columnFieldMap.set(colNumber, mapped);
        } else if (TEMPLATE_HEADERS.includes(rawHeader as (typeof TEMPLATE_HEADERS)[number])) {
          columnFieldMap.set(colNumber, rawHeader);
        }
      });

      if (!Array.from(columnFieldMap.values()).includes("name")) {
        return NextResponse.json(
          {
            message:
              'Không tìm thấy cột "name" ở dòng 1. Hãy bấm "Tải Excel mẫu" để dùng đúng định dạng!',
          },
          { status: 400 }
        );
      }

      const rows: ExcelProductRowInput[] = [];
      for (let r = 2; r <= sheet.rowCount; r++) {
        const excelRow = sheet.getRow(r);
        const record: Record<string, string> = {};
        let hasAnyContent = false;

        columnFieldMap.forEach((fieldName, colIndex) => {
          const val = cellToString(excelRow.getCell(colIndex).value);
          if (val) hasAnyContent = true;
          record[fieldName] = val;
        });

        if (!hasAnyContent) continue;

        const images = (record.images || "")
          .split(/[,;\n]+/)
          .map((item) => item.trim())
          .filter(Boolean);

        rows.push({
          rowNumber: r,
          name: record.name || "",
          category: record.category || "",
          brand: record.brand || "",
          price: Number(record.price || 0),
          originalPrice: record.originalPrice ? Number(record.originalPrice) : null,
          stockQuantity: Number(record.stockQuantity || 0),
          warrantyMonths: record.warrantyMonths ? Number(record.warrantyMonths) : 12,
          images,
          specifications: parseExcelSpecs(record.specs || ""),
          description: record.description || "",
          isFeatured: parseBooleanFlag(record.isFeatured || "", false),
          isActive: parseBooleanFlag(record.isActive || "", true),
        });
      }

      if (rows.length === 0) {
        return NextResponse.json(
          { message: "Không có dòng dữ liệu hợp lệ nào trong file Excel!" },
          { status: 400 }
        );
      }

      const result = await productService.importProductsFromRows(adminId, rows);
      return NextResponse.json(
        {
          message: `Đã xử lý xong: ${result.createdCount} sản phẩm mới, ${result.updatedCount} sản phẩm cập nhật/nhập thêm kho.`,
          ...result,
        },
        { status: 200 }
      );
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "";
      if (message === "FORBIDDEN") {
        return NextResponse.json(
          { message: "Chỉ tài khoản ADMIN mới có quyền import sản phẩm!" },
          { status: 403 }
        );
      }

      console.error("Lỗi Controller Import Excel:", error);
      return NextResponse.json(
        { message: "Không thể đọc file Excel lúc này. Vui lòng kiểm tra lại định dạng .xlsx!" },
        { status: 500 }
      );
    }
  },

  // 10. POST /api/admin/categories: Tạo loại hàng mới
  createCategoryByAdmin: async (req: NextRequest) => {
    try {
      const body = await req.json().catch(() => ({}));
      const validation = createCategorySchema.safeParse(body);
      if (!validation.success) {
        const firstErr = Object.values(validation.error.flatten().fieldErrors).flat()[0];
        return NextResponse.json(
          { message: firstErr || "Thông tin loại hàng chưa hợp lệ!" },
          { status: 400 }
        );
      }

      const category = await productService.createCategoryByAdmin(validation.data);
      return NextResponse.json(
        { message: "Đã thêm loại hàng mới thành công!", category },
        { status: 201 }
      );
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "";
      if (message === "FORBIDDEN" || message === "ACCOUNT_DISABLED") {
        return NextResponse.json(
          { message: "Bạn không có quyền quản lý Loại hàng!" },
          { status: 403 }
        );
      }
      console.error("Lỗi Controller Tạo Loại hàng:", error);
      return NextResponse.json(
        { message: "Không thể tạo loại hàng lúc này!" },
        { status: 500 }
      );
    }
  },

  // 11. PATCH /api/admin/categories/[id]: Sửa loại hàng
  updateCategoryByAdmin: async (req: NextRequest, categoryId: string) => {
    try {
      const body = await req.json().catch(() => ({}));
      const validation = updateCategorySchema.safeParse(body);
      if (!validation.success) {
        const firstErr = Object.values(validation.error.flatten().fieldErrors).flat()[0];
        return NextResponse.json(
          { message: firstErr || "Thông tin cập nhật loại hàng chưa hợp lệ!" },
          { status: 400 }
        );
      }

      const category = await productService.updateCategoryByAdmin(categoryId, validation.data);
      return NextResponse.json(
        { message: "Đã cập nhật loại hàng thành công!", category },
        { status: 200 }
      );
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "";
      if (message === "FORBIDDEN" || message === "ACCOUNT_DISABLED") {
        return NextResponse.json(
          { message: "Bạn không có quyền sửa Loại hàng!" },
          { status: 403 }
        );
      }
      if (message === "CATEGORY_NOT_FOUND") {
        return NextResponse.json(
          { message: "Không tìm thấy loại hàng!" },
          { status: 404 }
        );
      }
      console.error("Lỗi Controller Sửa Loại hàng:", error);
      return NextResponse.json(
        { message: "Không thể cập nhật loại hàng!" },
        { status: 500 }
      );
    }
  },

  // 12. DELETE /api/admin/categories/[id]?adminId=...: Xóa loại hàng
  deleteCategoryByAdmin: async (req: NextRequest, categoryId: string) => {
    try {
      const adminId = req.nextUrl.searchParams.get("adminId");
      if (!adminId) {
        return NextResponse.json(
          { message: "Vui lòng đăng nhập tài khoản quản trị!" },
          { status: 401 }
        );
      }

      await productService.deleteCategoryByAdmin(categoryId, adminId);
      return NextResponse.json(
        { message: "Đã xóa loại hàng thành công!" },
        { status: 200 }
      );
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "";
      if (message === "FORBIDDEN" || message === "ACCOUNT_DISABLED") {
        return NextResponse.json(
          { message: "Bạn không có quyền xóa Loại hàng!" },
          { status: 403 }
        );
      }
      if (message === "CATEGORY_NOT_FOUND") {
        return NextResponse.json(
          { message: "Không tìm thấy loại hàng!" },
          { status: 404 }
        );
      }
      if (message === "CATEGORY_HAS_PRODUCTS") {
        return NextResponse.json(
          { message: "Loại hàng này đang chứa sản phẩm, không thể xóa!" },
          { status: 400 }
        );
      }
      console.error("Lỗi Controller Xóa Loại hàng:", error);
      return NextResponse.json(
        { message: "Không thể xóa loại hàng lúc này!" },
        { status: 500 }
      );
    }
  },
};