import { axiosClient } from "@/lib/axios";
import { AdminPermissionKey, PermissionDefinition } from "@/lib/permissions";

export interface StaffAccountItem {
  id: string;
  name: string | null;
  email: string;
  phoneNumber: string | null;
  address: string | null;
  role: "ADMIN" | "SUPPORT";
  isActive: boolean;
  permissions: string[];
  effectivePermissions: AdminPermissionKey[];
  createdAt: string;
  updatedAt: string;
}

export interface RolePermissionConfig {
  role: "SUPPORT" | "ADMIN";
  permissions: AdminPermissionKey[];
  description: string;
  updatedAt: string | null;
}

export const staffApi = {
  getStaffList: async (
    adminId: string,
    search?: string
  ): Promise<{ staff: StaffAccountItem[] }> => {
    return await axiosClient.get("/api/admin/staff", {
      params: search ? { adminId, search } : { adminId },
    });
  },

  createStaff: async (data: {
    adminId: string;
    name: string;
    email: string;
    password: string;
    phoneNumber?: string;
    address?: string;
    role: "SUPPORT" | "ADMIN";
    isActive: boolean;
    permissions: AdminPermissionKey[];
  }): Promise<{ message: string; staff: StaffAccountItem }> => {
    return await axiosClient.post("/api/admin/staff", data);
  },

  updateStaff: async (
    staffId: string,
    data: {
      adminId: string;
      name?: string;
      phoneNumber?: string | null;
      address?: string | null;
      role?: "SUPPORT" | "ADMIN";
      isActive?: boolean;
      permissions?: AdminPermissionKey[];
      newPassword?: string;
    }
  ): Promise<{ message: string; staff: StaffAccountItem }> => {
    return await axiosClient.patch(`/api/admin/staff/${staffId}`, data);
  },

  getPermissionsOverview: async (
    adminId: string
  ): Promise<{
    definitions: PermissionDefinition[];
    roleConfigs: RolePermissionConfig[];
    staff: StaffAccountItem[];
  }> => {
    return await axiosClient.get("/api/admin/permissions", {
      params: { adminId },
    });
  },

  updateRolePermissions: async (data: {
    adminId: string;
    role: "SUPPORT" | "ADMIN";
    permissions: AdminPermissionKey[];
    description?: string;
  }): Promise<{ message: string; roleConfig: RolePermissionConfig }> => {
    return await axiosClient.put("/api/admin/permissions", data);
  },
};
