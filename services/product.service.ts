import prisma from "@/lib/prisma";
import { Prisma } from "@prisma/client";

export interface GetProductsParams {
  search?: string;
  categorySlug?: string;
  brand?: string;
  featured?: boolean;
  sort?: "newest" | "price_asc" | "price_desc";
  page?: number;
  limit?: number;
}

const SORT_MAP: Record<string, Prisma.ProductOrderByWithRelationInput> = {
  newest: { createdAt: "desc" },
  price_asc: { price: "asc" },
  price_desc: { price: "desc" },
};

// Chuyển đổi kiểu Decimal của Prisma thành số (number) chuẩn JavaScript để Frontend dễ hiển thị
function formatProduct<T extends { price: Prisma.Decimal; originalPrice: Prisma.Decimal | null }>(product: T) {
  return {
    ...product,
    price: Number(product.price),
    originalPrice: product.originalPrice ? Number(product.originalPrice) : null,
  };
}

export class ProductService {
  // 1. Lấy tất cả danh mục kèm số lượng sản phẩm bên trong
  async getCategories() {
    return await prisma.category.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: { products: { where: { isActive: true } } },
        },
      },
    });
  }

  // 2. Lấy danh sách sản phẩm (Hỗ trợ Tìm kiếm, Lọc danh mục/hãng, Sắp xếp, Phân trang)
  async getProducts(params: GetProductsParams = {}) {
    const {
      search,
      categorySlug,
      brand,
      featured,
      sort = "newest",
      page = 1,
      limit = 12,
    } = params;

    const where: Prisma.ProductWhereInput = {
      isActive: true,
    };

    if (search) {
      where.OR = [
        { name: { contains: search.trim(), mode: "insensitive" } },
        { brand: { contains: search.trim(), mode: "insensitive" } },
        { description: { contains: search.trim(), mode: "insensitive" } },
      ];
    }

    if (categorySlug) {
      where.category = { slug: categorySlug };
    }

    if (brand) {
      where.brand = { equals: brand, mode: "insensitive" };
    }

    if (featured) {
      where.isFeatured = true;
    }

    const orderBy = SORT_MAP[sort] || SORT_MAP.newest;
    const skip = (page - 1) * limit;

    // Chạy song song 2 truy vấn: Lấy danh sách + Đếm tổng số sản phẩm
    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        include: {
          category: {
            select: { id: true, name: true, slug: true },
          },
          specifications: true,
        },
      }),
      prisma.product.count({ where }),
    ]);

    return {
      products: products.map(formatProduct),
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // 3. Xem chi tiết 1 sản phẩm theo đường dẫn slug
  async getProductBySlug(slug: string) {
    const product = await prisma.product.findUnique({
      where: { slug },
      include: {
        category: {
          select: { id: true, name: true, slug: true },
        },
        specifications: true,
        reviews: {
          orderBy: { createdAt: "desc" },
          include: {
            user: {
              select: { id: true, name: true },
            },
          },
        },
      },
    });

    if (!product || !product.isActive) {
      throw new Error("PRODUCT_NOT_FOUND");
    }

    return formatProduct(product);
  }
}

export const productService = new ProductService();