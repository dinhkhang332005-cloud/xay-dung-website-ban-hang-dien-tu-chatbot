import { axiosClient } from "@/lib/axios";

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  _count?: {
    products: number;
  };
}

export interface ProductSpec {
  id: string;
  specKey: string;
  specValue: string;
}

export interface ProductItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  originalPrice: number | null;
  stockQuantity: number;
  brand: string;
  warrantyMonths: number;
  isFeatured: boolean;
  images: string[];
  category: {
    id: string;
    name: string;
    slug: string;
  };
  specifications: ProductSpec[];
}

export interface ProductFilterParams {
  search?: string;
  category?: string;
  brand?: string;
  featured?: boolean;
  sort?: "newest" | "price_asc" | "price_desc";
  page?: number;
  limit?: number;
}

export const productApi = {
  getCategories: async (): Promise<{ categories: CategoryItem[] }> => {
    return await axiosClient.get("/api/categories");
  },

  getProducts: async (
    params: ProductFilterParams = {}
  ): Promise<{
    products: ProductItem[];
    pagination: { total: number; page: number; limit: number; totalPages: number };
  }> => {
    return await axiosClient.get("/api/products", { params });
  },

  getProductBySlug: async (
    slug: string
  ): Promise<{ product: ProductItem & { reviews: any[] } }> => {
    return await axiosClient.get(`/api/products/${slug}`);
  },
};