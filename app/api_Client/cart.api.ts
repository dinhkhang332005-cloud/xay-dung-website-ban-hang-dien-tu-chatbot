import { axiosClient } from "@/lib/axios";

// 1. Kiểu dữ liệu sản phẩm nằm trong giỏ
export interface CartItemProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  originalPrice: number | null;
  stockQuantity: number;
  images: string[];
  brand: string;
  isActive: boolean;
}

// 2. Kiểu dữ liệu từng món hàng trong giỏ
export interface CartItemData {
  id: string;
  productId: string;
  quantity: number;
  product: CartItemProduct;
  subtotal: number;
}

// 3. Kiểu dữ liệu giỏ hàng hoàn chỉnh
export interface CartData {
  cartId: string;
  userId: string;
  items: CartItemData[];
  totalItems: number;
  totalPrice: number;
  updatedAt: string;
}

export interface CartResponse {
  message?: string;
  cart: CartData;
}

// 4. Đối tượng gọi API giỏ hàng qua Axios
export const cartApi = {
  // Lấy dữ liệu giỏ hàng: GET /api/cart?userId=...
  getCart: async (userId: string): Promise<CartResponse> => {
    return await axiosClient.get("/api/cart", {
      params: { userId },
    });
  },

  // Thêm vào giỏ: POST /api/cart
  addToCart: async (data: {
    userId: string;
    productId: string;
    quantity: number;
  }): Promise<CartResponse> => {
    return await axiosClient.post("/api/cart", data);
  },

  // Cập nhật số lượng (+/-): PUT /api/cart/[itemId]
  updateQuantity: async (
    itemId: string,
    data: { userId: string; quantity: number }
  ): Promise<CartResponse> => {
    return await axiosClient.put(`/api/cart/${itemId}`, data);
  },

  // Xóa 1 món: DELETE /api/cart/[itemId]?userId=...
  removeItem: async (itemId: string, userId: string): Promise<CartResponse> => {
    return await axiosClient.delete(`/api/cart/${itemId}`, {
      params: { userId },
    });
  },

  // Xóa sạch giỏ hàng: DELETE /api/cart?userId=...
  clearCart: async (userId: string): Promise<CartResponse> => {
    return await axiosClient.delete("/api/cart", {
      params: { userId },
    });
  },
};