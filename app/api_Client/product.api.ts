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
  isActive?: boolean;
  images: string[];
  category: {
    id: string;
    name: string;
    slug: string;
  };
  supplier?: {
    id: string;
    code: string;
    name: string;
  } | null;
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

  getAdminProducts: async (
    adminId: string,
    search?: string
  ): Promise<{ products: ProductItem[] }> => {
    return await axiosClient.get("/api/admin/products", {
      params: search ? { adminId, search } : { adminId },
    });
  },

  createAdminProduct: async (data: {
    adminId: string;
    name: string;
    categoryId: string;
    supplierId?: string | null;
    brand: string;
    description: string;
    price: number;
    originalPrice?: number | null;
    stockQuantity: number;
    warrantyMonths: number;
    isFeatured: boolean;
    isActive: boolean;
    images: string[];
    specifications: Array<{ specKey: string; specValue: string }>;
  }): Promise<{ message: string; product: ProductItem }> => {
    return await axiosClient.post("/api/admin/products", data);
  },

  updateAdminProduct: async (
    productId: string,
    data: {
      adminId: string;
      name?: string;
      categoryId?: string;
      supplierId?: string | null;
      brand?: string;
      description?: string;
      price?: number;
      originalPrice?: number | null;
      stockQuantity?: number;
      stockDelta?: number;
      warrantyMonths?: number;
      isFeatured?: boolean;
      isActive?: boolean;
      images?: string[];
      specifications?: Array<{ specKey: string; specValue: string }>;
    }
  ): Promise<{ message: string; product: ProductItem }> => {
    return await axiosClient.patch(`/api/admin/products/${productId}`, data);
  },

  uploadProductImage: async (
    adminId: string,
    file: File
  ): Promise<{ message: string; url: string }> => {
    const formData = new FormData();
    formData.append("adminId", adminId);
    formData.append("image", file);
    return await axiosClient.post("/api/admin/products/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  getExcelTemplateUrl: () => "/api/admin/products/template",

  importProductsExcel: async (
    adminId: string,
    file: File
  ): Promise<{
    message: string;
    createdCount: number;
    updatedCount: number;
    errors: Array<{ rowNumber: number; name: string; reason: string }>;
    products: ProductItem[];
  }> => {
    const formData = new FormData();
    formData.append("adminId", adminId);
    formData.append("file", file);
    return await axiosClient.post("/api/admin/products/import", formData, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 30000,
    });
  },

  createAdminCategory: async (data: {
    adminId: string;
    name: string;
    description?: string;
    imageUrl?: string;
  }): Promise<{ message: string; category: CategoryItem }> => {
    return await axiosClient.post("/api/admin/categories", data);
  },

  updateAdminCategory: async (
    categoryId: string,
    data: {
      adminId: string;
      name?: string;
      description?: string | null;
      imageUrl?: string | null;
    }
  ): Promise<{ message: string; category: CategoryItem }> => {
    return await axiosClient.patch(`/api/admin/categories/${categoryId}`, data);
  },

  deleteAdminCategory: async (
    categoryId: string,
    adminId: string
  ): Promise<{ message: string }> => {
    return await axiosClient.delete(`/api/admin/categories/${categoryId}`, {
      params: { adminId },
    });
  },
};