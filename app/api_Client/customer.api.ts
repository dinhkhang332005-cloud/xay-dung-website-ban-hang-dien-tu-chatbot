import { axiosClient } from "@/lib/axios";

export interface CustomerAdminItem {
  id: string;
  name: string | null;
  email: string;
  phoneNumber: string | null;
  address: string | null;
  isActive: boolean;
  createdAt: string;
  orderCount: number;
  validOrderCount: number;
  totalSpent: number;
  reviewCount: number;
}

export const customerApi = {
  getCustomers: async (
    adminId: string,
    search?: string
  ): Promise<{ customers: CustomerAdminItem[] }> => {
    return await axiosClient.get("/api/admin/customers", {
      params: search ? { adminId, search } : { adminId },
    });
  },

  updateCustomerStatus: async (
    customerId: string,
    adminId: string,
    isActive: boolean
  ): Promise<{ message: string; customer: { id: string; isActive: boolean } }> => {
    return await axiosClient.patch(`/api/admin/customers/${customerId}`, {
      adminId,
      isActive,
    });
  },
};
