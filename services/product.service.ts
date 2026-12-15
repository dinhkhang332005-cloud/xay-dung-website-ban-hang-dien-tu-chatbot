import prisma from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { assertUserPermission } from "@/lib/server-permission";
import {
  CreateProductInput,
  UpdateProductInput,
  createProductSchema,
} from "@/validations/product.schema";
import { CreateCategoryInput, UpdateCategoryInput } from "@/validations/category.schema";

export interface ExcelProductRowInput {
  rowNumber: number;
  name: string;
  category: string;
  brand: string;
  price: number;
  originalPrice: number | null;
  stockQuantity: number;
  warrantyMonths: number;
  images: string[];
  specifications: Array<{ specKey: string; specValue: string }>;
  description: string;
  isFeatured: boolean;
  isActive: boolean;
}

function slugifyVietnamese(input: string): string {
  const slug = input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return slug || `san-pham-${Date.now()}`;
}

const ADMIN_PRODUCT_INCLUDE = {
  category: {
    select: { id: true, name: true, slug: true },
  },
  supplier: {
    select: { id: true, code: true, name: true },
  },
  specifications: true,
} as const;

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

  // Kiểm tra quyền quản lý kho & sản phẩm (ADMIN hoặc SUPPORT được cấp quyền PRODUCTS)
  async assertAdmin(adminId: string) {
    return await assertUserPermission(adminId, "PRODUCTS");
  }

  // 4. Admin lấy toàn bộ sản phẩm trong kho (bao gồm cả sản phẩm đang ẩn / hết hàng)
  async getAdminProducts(adminId: string, search?: string) {
    await this.assertAdmin(adminId);

    const where: Prisma.ProductWhereInput = search?.trim()
      ? {
          OR: [
            { name: { contains: search.trim(), mode: "insensitive" } },
            { brand: { contains: search.trim(), mode: "insensitive" } },
            { slug: { contains: search.trim(), mode: "insensitive" } },
          ],
        }
      : {};

    const products = await prisma.product.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: ADMIN_PRODUCT_INCLUDE,
    });

    return products.map(formatProduct);
  }

  // 5. Admin thêm sản phẩm mới vào kho kèm thông số kỹ thuật
  async createProductByAdmin(input: CreateProductInput) {
    await this.assertAdmin(input.adminId);

    const category = await prisma.category.findUnique({
      where: { id: input.categoryId },
      select: { id: true },
    });
    if (!category) {
      throw new Error("CATEGORY_NOT_FOUND");
    }

    const baseSlug = slugifyVietnamese(input.name);
    const existingSlug = await prisma.product.findUnique({
      where: { slug: baseSlug },
      select: { id: true },
    });
    const slug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-5)}` : baseSlug;

    const created = await prisma.product.create({
      data: {
        name: input.name,
        slug,
        description: input.description,
        price: input.price,
        originalPrice:
          input.originalPrice && input.originalPrice > input.price
            ? input.originalPrice
            : null,
        stockQuantity: input.stockQuantity,
        brand: input.brand,
        warrantyMonths: input.warrantyMonths,
        isFeatured: input.isFeatured,
        isActive: input.isActive,
        images: input.images,
        categoryId: input.categoryId,
        supplierId: input.supplierId || null,
        specifications:
          input.specifications.length > 0
            ? {
                create: input.specifications.map((s) => ({
                  specKey: s.specKey,
                  specValue: s.specValue,
                })),
              }
            : undefined,
      },
      include: ADMIN_PRODUCT_INCLUDE,
    });

    return formatProduct(created);
  }

  // 6. Admin chỉnh sửa sản phẩm hoặc nhập thêm tồn kho
  async updateProductByAdmin(productId: string, input: UpdateProductInput) {
    await this.assertAdmin(input.adminId);

    const existing = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true, price: true, stockQuantity: true },
    });
    if (!existing) {
      throw new Error("PRODUCT_NOT_FOUND");
    }

    if (input.categoryId) {
      const category = await prisma.category.findUnique({
        where: { id: input.categoryId },
        select: { id: true },
      });
      if (!category) {
        throw new Error("CATEGORY_NOT_FOUND");
      }
    }

    const nextStock =
      typeof input.stockDelta === "number"
        ? Math.max(0, existing.stockQuantity + input.stockDelta)
        : input.stockQuantity;

    const effectivePrice = input.price ?? Number(existing.price);
    const nextOriginalPrice =
      input.originalPrice === undefined
        ? undefined
        : input.originalPrice && input.originalPrice > effectivePrice
        ? input.originalPrice
        : null;

    const updated = await prisma.$transaction(async (tx) => {
      if (input.specifications !== undefined) {
        await tx.productSpecification.deleteMany({
          where: { productId },
        });
      }

      return await tx.product.update({
        where: { id: productId },
        data: {
          name: input.name,
          categoryId: input.categoryId,
          supplierId:
            input.supplierId === undefined ? undefined : input.supplierId || null,
          brand: input.brand,
          description: input.description,
          price: input.price,
          originalPrice: nextOriginalPrice,
          stockQuantity: nextStock,
          warrantyMonths: input.warrantyMonths,
          isFeatured: input.isFeatured,
          isActive: input.isActive,
          images: input.images,
          specifications:
            input.specifications !== undefined && input.specifications.length > 0
              ? {
                  create: input.specifications.map((s) => ({
                    specKey: s.specKey,
                    specValue: s.specValue,
                  })),
                }
              : undefined,
        },
        include: ADMIN_PRODUCT_INCLUDE,
      });
    });

    return formatProduct(updated);
  }

  // 7. Admin import hàng loạt sản phẩm từ các dòng Excel (tạo mới hoặc cộng dồn kho nếu trùng slug)
  async importProductsFromRows(adminId: string, rows: ExcelProductRowInput[]) {
    await this.assertAdmin(adminId);

    const categories = await prisma.category.findMany({
      select: { id: true, name: true, slug: true },
    });

    const categoryLookup = new Map<string, string>();
    for (const cat of categories) {
      categoryLookup.set(cat.slug.toLowerCase(), cat.id);
      categoryLookup.set(cat.name.trim().toLowerCase(), cat.id);
      categoryLookup.set(slugifyVietnamese(cat.name), cat.id);
    }

    let createdCount = 0;
    let updatedCount = 0;
    const errors: Array<{ rowNumber: number; name: string; reason: string }> = [];
    const importedProducts: ReturnType<typeof formatProduct>[] = [];

    for (const row of rows) {
      const catKey = row.category.trim().toLowerCase();
      const categoryId =
        categoryLookup.get(catKey) || categoryLookup.get(slugifyVietnamese(row.category));

      if (!categoryId) {
        errors.push({
          rowNumber: row.rowNumber,
          name: row.name || "(Không tên)",
          reason: `Danh mục "${row.category}" không tồn tại (VD hợp lệ: laptop, dien-thoai, tai-nghe, ban-phim-co).`,
        });
        continue;
      }

      const validation = createProductSchema.safeParse({
        adminId,
        name: row.name,
        categoryId,
        brand: row.brand,
        description: row.description,
        price: row.price,
        originalPrice: row.originalPrice,
        stockQuantity: row.stockQuantity,
        warrantyMonths: row.warrantyMonths,
        isFeatured: row.isFeatured,
        isActive: row.isActive,
        images: row.images,
        specifications: row.specifications,
      });

      if (!validation.success) {
        const firstErr = Object.values(validation.error.flatten().fieldErrors).flat()[0];
        errors.push({
          rowNumber: row.rowNumber,
          name: row.name || "(Không tên)",
          reason: firstErr || "Dữ liệu dòng chưa hợp lệ.",
        });
        continue;
      }

      const validData = validation.data;
      const baseSlug = slugifyVietnamese(validData.name);
      const existing = await prisma.product.findUnique({
        where: { slug: baseSlug },
        select: { id: true },
      });

      if (existing) {
        const updated = await prisma.$transaction(async (tx) => {
          if (validData.specifications.length > 0) {
            await tx.productSpecification.deleteMany({
              where: { productId: existing.id },
            });
          }

          return await tx.product.update({
            where: { id: existing.id },
            data: {
              categoryId: validData.categoryId,
              brand: validData.brand,
              description: validData.description,
              price: validData.price,
              originalPrice:
                validData.originalPrice && validData.originalPrice > validData.price
                  ? validData.originalPrice
                  : null,
              stockQuantity: { increment: validData.stockQuantity },
              warrantyMonths: validData.warrantyMonths,
              isFeatured: validData.isFeatured,
              isActive: validData.isActive,
              images: validData.images,
              specifications:
                validData.specifications.length > 0
                  ? { create: validData.specifications }
                  : undefined,
            },
            include: ADMIN_PRODUCT_INCLUDE,
          });
        });

        updatedCount += 1;
        importedProducts.push(formatProduct(updated));
      } else {
        const created = await prisma.product.create({
          data: {
            name: validData.name,
            slug: baseSlug,
            description: validData.description,
            price: validData.price,
            originalPrice:
              validData.originalPrice && validData.originalPrice > validData.price
                ? validData.originalPrice
                : null,
            stockQuantity: validData.stockQuantity,
            brand: validData.brand,
            warrantyMonths: validData.warrantyMonths,
            isFeatured: validData.isFeatured,
            isActive: validData.isActive,
            images: validData.images,
            categoryId: validData.categoryId,
            specifications:
              validData.specifications.length > 0
                ? { create: validData.specifications }
                : undefined,
          },
          include: ADMIN_PRODUCT_INCLUDE,
        });

        createdCount += 1;
        importedProducts.push(formatProduct(created));
      }
    }

    return {
      createdCount,
      updatedCount,
      errors,
      products: importedProducts,
    };
  }

  // 8. Thêm loại hàng / danh mục mới
  async createCategoryByAdmin(input: CreateCategoryInput) {
    await assertUserPermission(input.adminId, "CATEGORIES");

    const baseSlug = slugifyVietnamese(input.name);
    const existing = await prisma.category.findUnique({
      where: { slug: baseSlug },
      select: { id: true },
    });
    const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    return await prisma.category.create({
      data: {
        name: input.name,
        slug,
        description: input.description || null,
        imageUrl: input.imageUrl || null,
      },
      include: {
        _count: { select: { products: true } },
      },
    });
  }

  // 9. Sửa loại hàng / danh mục
  async updateCategoryByAdmin(categoryId: string, input: UpdateCategoryInput) {
    await assertUserPermission(input.adminId, "CATEGORIES");

    const existing = await prisma.category.findUnique({
      where: { id: categoryId },
      select: { id: true },
    });
    if (!existing) {
      throw new Error("CATEGORY_NOT_FOUND");
    }

    return await prisma.category.update({
      where: { id: categoryId },
      data: {
        name: input.name,
        description: input.description === undefined ? undefined : input.description || null,
        imageUrl: input.imageUrl === undefined ? undefined : input.imageUrl || null,
      },
      include: {
        _count: { select: { products: true } },
      },
    });
  }

  // 10. Xóa loại hàng (chặn nếu đang có sản phẩm thuộc loại này)
  async deleteCategoryByAdmin(categoryId: string, adminId: string) {
    await assertUserPermission(adminId, "CATEGORIES");

    const category = await prisma.category.findUnique({
      where: { id: categoryId },
      include: { _count: { select: { products: true } } },
    });
    if (!category) {
      throw new Error("CATEGORY_NOT_FOUND");
    }
    if (category._count.products > 0) {
      throw new Error("CATEGORY_HAS_PRODUCTS");
    }

    await prisma.category.delete({ where: { id: categoryId } });
  }
}

export const productService = new ProductService();