import { axiosClient } from "@/lib/axios";

export interface OrderItemProduct {
  id: string;
  name: string;
  slug: string;
  images: string[];
  brand: string;
}

export interface OrderItemData {
  id: string;
  orderId: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  product: OrderItemProduct;
}

export interface PaymentMetadata {
  receiptUrl?: string;
  reviewStatus?: "PENDING_REVIEW" | "APPROVED" | "REJECTED";
  submittedAt?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  rejectReason?: string | null;
}

export interface OrderPaymentData {
  id: string;
  orderId: string;
  method: "COD" | "VNPAY" | "MOMO" | "BANK_TRANSFER";
  status: "UNPAID" | "PAID" | "REFUNDED" | "FAILED";
  transactionId?: string | null;
  amount: number;
  paidAt?: string | null;
  metadata?: PaymentMetadata | null;
}

export interface OrderData {
  id: string;
  orderNumber: string;
  userId: string;
  user?: {
    id: string;
    name?: string | null;
    email: string;
  };
  status: "PENDING" | "CONFIRMED" | "PROCESSING" | "SHIPPING" | "DELIVERED" | "CANCELLED";
  totalAmount: number;
  shippingFee: number;
  shippingAddress: string;
  recipientName: string;
  recipientPhone: string;
  note?: string | null;
  items: OrderItemData[];
  payment: OrderPaymentData | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrderPayload {
  userId: string;
  recipientName: string;
  recipientPhone: string;
  shippingAddress: string;
  note?: string;
  paymentMethod: "COD" | "VNPAY";
}

export const orderApi = {
  // Tạo đơn hàng mới: POST /api/orders
  createOrder: async (
    data: CreateOrderPayload
  ): Promise<{ message: string; order: OrderData }> => {
    return await axiosClient.post("/api/orders", data);
  },

  // Lấy lịch sử đơn hàng của user: GET /api/orders?userId=...
  getUserOrders: async (userId: string): Promise<{ orders: OrderData[] }> => {
    return await axiosClient.get("/api/orders", {
      params: { userId },
    });
  },

  // Xem chi tiết 1 đơn hàng theo mã đơn: GET /api/orders/[orderNumber]?userId=...
  getOrderByNumber: async (
    orderNumber: string,
    userId: string
  ): Promise<{ order: OrderData }> => {
    return await axiosClient.get(`/api/orders/${orderNumber}`, {
      params: { userId },
    });
  },

  // Khách hàng nạp ảnh biên lai chuyển khoản: POST /api/orders/[orderNumber]/receipt
  uploadReceipt: async (
    orderNumber: string,
    userId: string,
    file: File
  ): Promise<{ message: string; order: OrderData }> => {
    const formData = new FormData();
    formData.append("userId", userId);
    formData.append("receipt", file);

    return await axiosClient.post(`/api/orders/${orderNumber}/receipt`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  // Người kiểm tra (ADMIN/SUPPORT) lấy danh sách đơn chờ duyệt: GET /api/admin/payments
  getPaymentReviews: async (reviewerId: string): Promise<{ orders: OrderData[] }> => {
    return await axiosClient.get("/api/admin/payments", {
      params: { reviewerId },
    });
  },

  // Người kiểm tra Duyệt hoặc Từ chối biên lai: POST /api/admin/payments/[orderNumber]/review
  reviewPayment: async (
    orderNumber: string,
    data: { reviewerId: string; action: "APPROVE" | "REJECT"; rejectReason?: string }
  ): Promise<{ message: string; order: OrderData }> => {
    return await axiosClient.post(`/api/admin/payments/${orderNumber}/review`, data);
  },

  // Khách hàng hủy đơn hàng: POST /api/orders/[orderNumber]/cancel
  cancelOrder: async (
    orderNumber: string,
    userId: string
  ): Promise<{ message: string; order: OrderData }> => {
    return await axiosClient.post(`/api/orders/${orderNumber}/cancel`, { userId });
  },

  // Admin/Support lấy toàn bộ đơn hàng: GET /api/admin/orders
  getAdminOrders: async (
    adminId: string,
    status?: OrderData["status"]
  ): Promise<{ orders: OrderData[] }> => {
    return await axiosClient.get("/api/admin/orders", {
      params: status ? { adminId, status } : { adminId },
    });
  },

  // Admin/Support cập nhật trạng thái đơn hàng: PATCH /api/admin/orders/[orderNumber]/status
  updateAdminOrderStatus: async (
    orderNumber: string,
    data: { adminId: string; status: OrderData["status"] }
  ): Promise<{ message: string; order: OrderData }> => {
    return await axiosClient.patch(`/api/admin/orders/${orderNumber}/status`, data);
  },
};
