import { axiosClient } from "@/lib/axios";

export interface StockImportItemData {
  id: string;
  importId: string;
  productId: string;
  quantity: number;
  importPrice: number;
  product: {
    id: string;
    name: string;
    slug: string;
    brand: string;
    stockQuantity: number;
    images: string[];
  };
}

export interface StockImportData {
  id: string;
  code: string;
  supplierId: string;
  supplier: {
    id: string;
    code: string;
    name: string;
    phone: string | null;
  };
  createdBy: {
    id: string;
    name: string | null;
    email: string;
  };
  confirmedBy?: {
    id: string;
    name: string | null;
    email: string;
  } | null;
  confirmedAt?: string | null;
  status: "DRAFT" | "CONFIRMED" | "CANCELLED";
  totalCost: number;
  note?: string | null;
  items: StockImportItemData[];
  createdAt: string;
  updatedAt: string;
}

export const importApi = {
  getImports: async (
    adminId: string,
    params?: { status?: string; search?: string }
  ): Promise<{ imports: StockImportData[] }> => {
    return await axiosClient.get("/api/admin/imports", {
      params: { adminId, ...params },
    });
  },

  getImportById: async (
    id: string,
    adminId: string
  ): Promise<{ stockImport: StockImportData }> => {
    return await axiosClient.get(`/api/admin/imports/${id}`, {
      params: { adminId },
    });
  },

  createImport: async (data: {
    adminId: string;
    supplierId: string;
    note?: string;
    items: Array<{ productId: string; quantity: number; importPrice: number }>;
  }): Promise<{ message: string; stockImport: StockImportData }> => {
    return await axiosClient.post("/api/admin/imports", data);
  },

  updateImport: async (
    id: string,
    data: {
      adminId: string;
      supplierId?: string;
      note?: string | null;
      items?: Array<{ productId: string; quantity: number; importPrice: number }>;
    }
  ): Promise<{ message: string; stockImport: StockImportData }> => {
    return await axiosClient.patch(`/api/admin/imports/${id}`, data);
  },

  confirmImport: async (
    id: string,
    adminId: string,
    action: "CONFIRM" | "CANCEL"
  ): Promise<{ message: string; stockImport: StockImportData }> => {
    return await axiosClient.post(`/api/admin/imports/${id}/confirm`, {
      adminId,
      action,
    });
  },
};
