import { axiosClient } from "@/lib/axios";

export type RevenueMode = "paid" | "all_valid";

export interface RevenuePoint {
  key: string;
  label: string;
  revenue: number;
  orderCount: number;
}

export interface RevenueReportData {
  mode: RevenueMode;
  summary: {
    today: { revenue: number; orderCount: number };
    yesterday: { revenue: number; orderCount: number };
    thisWeek: { revenue: number; orderCount: number };
    thisMonth: { revenue: number; orderCount: number };
    thisYear: { revenue: number; orderCount: number };
    allTime: { revenue: number; orderCount: number };
    pendingPaymentAmount: number;
    pendingPaymentOrders: number;
    cancelledOrders: number;
  };
  customRange: {
    from: string | null;
    to: string | null;
    revenue: number;
    orderCount: number;
  };
  series: {
    daily: RevenuePoint[];
    weekly: RevenuePoint[];
    monthly: RevenuePoint[];
    yearly: RevenuePoint[];
  };
  methodBreakdown: {
    COD: { revenue: number; orderCount: number };
    ONLINE: { revenue: number; orderCount: number };
  };
  topProducts: Array<{
    productId: string;
    name: string;
    slug: string;
    brand: string;
    quantitySold: number;
    revenue: number;
  }>;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    recipientName: string;
    status: string;
    paymentMethod: string;
    paymentStatus: string;
    totalAmount: number;
    createdAt: string;
    paidAt: string | null;
  }>;
}

export const revenueApi = {
  getReport: async (
    adminId: string,
    params?: { mode?: RevenueMode; from?: string; to?: string }
  ): Promise<{ report: RevenueReportData }> => {
    return await axiosClient.get("/api/admin/revenue", {
      params: {
        adminId,
        ...(params?.mode ? { mode: params.mode } : {}),
        ...(params?.from ? { from: params.from } : {}),
        ...(params?.to ? { to: params.to } : {}),
      },
    });
  },

  getExportUrl: (adminId: string, mode: RevenueMode) =>
    `/api/admin/revenue/export?adminId=${encodeURIComponent(adminId)}&mode=${mode}`,
};
