import { productService } from "@/services/product.service";
import { NextRequest, NextResponse } from "next/server";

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
};