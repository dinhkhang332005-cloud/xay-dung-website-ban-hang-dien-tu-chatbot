import { axiosClient } from "@/lib/axios";

export interface SupplierItem {
  id: string;
  code: string;
  name: string;
  contactName: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  taxCode: string | null;
  note: string | null;
  isActive: boolean;
  _count?: {
    products: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface SupplierPayload {
  adminId: string;
  code: string;
  name: string;
  contactName?: string;
  phone?: string;
  email?: string;
  address?: string;
  taxCode?: string;
  note?: string;
  isActive: boolean;
}

export const supplierApi = {
  getSuppliers: async (
    adminId: string,
    options?: { search?: string; forSelect?: boolean }
  ): Promise<{ suppliers: SupplierItem[] }> => {
    return await axiosClient.get("/api/admin/suppliers", {
      params: {
        adminId,
        ...(options?.search ? { search: options.search } : {}),
        ...(options?.forSelect ? { forSelect: "true" } : {}),
      },
    });
  },

  createSupplier: async (
    data: SupplierPayload
  ): Promise<{ message: string; supplier: SupplierItem }> => {
    return await axiosClient.post("/api/admin/suppliers", data);
  },

  updateSupplier: async (
    id: string,
    data: Partial<SupplierPayload> & { adminId: string }
  ): Promise<{ message: string; supplier: SupplierItem }> => {
    return await axiosClient.patch(`/api/admin/suppliers/${id}`, data);
  },

  deleteSupplier: async (
    id: string,
    adminId: string
  ): Promise<{ message: string }> => {
    return await axiosClient.delete(`/api/admin/suppliers/${id}`, {
      params: { adminId },
    });
  },
};
