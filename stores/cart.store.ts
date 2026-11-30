import { create } from "zustand";
import { cartApi, CartData } from "@/app/api_Client/cart.api";

interface CartState {
  cart: CartData | null;
  isLoading: boolean;

  // Các hành động (Actions) tương tác với giỏ hàng
  fetchCart: (userId: string) => Promise<void>;
  addToCart: (
    userId: string,
    productId: string,
    quantity?: number
  ) => Promise<{ success: boolean; message: string }>;
  updateQuantity: (
    userId: string,
    itemId: string,
    quantity: number
  ) => Promise<{ success: boolean; message: string }>;
  removeItem: (
    userId: string,
    itemId: string
  ) => Promise<{ success: boolean; message: string }>;
  clearCart: (userId: string) => Promise<void>;
  resetCart: () => void; // Reset khi đăng xuất
}

export const useCartStore = create<CartState>((set) => ({
  cart: null,
  isLoading: false,

  // 1. Tải giỏ hàng khi người dùng mở web
  fetchCart: async (userId: string) => {
    try {
      set({ isLoading: true });
      const res = await cartApi.getCart(userId);
      set({ cart: res.cart });
    } catch (error) {
      console.error("Lỗi tải giỏ hàng:", error);
    } finally {
      set({ isLoading: false });
    }
  },

  // 2. Thêm vào giỏ hàng
  addToCart: async (userId: string, productId: string, quantity = 1) => {
    try {
      set({ isLoading: true });
      const res = await cartApi.addToCart({ userId, productId, quantity });
      // Cập nhật lại giỏ hàng trong store ngay lập tức
      set({ cart: res.cart });
      return {
        success: true,
        message: res.message || "Đã thêm sản phẩm vào giỏ hàng!",
      };
    } catch (error: any) {
      const errorMsg =
        error.response?.data?.message || "Không thể thêm vào giỏ hàng!";
      return { success: false, message: errorMsg };
    } finally {
      set({ isLoading: false });
    }
  },

  // 3. Tăng/giảm số lượng (+/-)
  updateQuantity: async (userId: string, itemId: string, quantity: number) => {
    try {
      set({ isLoading: true });
      const res = await cartApi.updateQuantity(itemId, { userId, quantity });
      set({ cart: res.cart });
      return {
        success: true,
        message: res.message || "Cập nhật số lượng thành công!",
      };
    } catch (error: any) {
      const errorMsg =
        error.response?.data?.message || "Không thể cập nhật số lượng!";
      return { success: false, message: errorMsg };
    } finally {
      set({ isLoading: false });
    }
  },

  // 4. Xóa 1 món hàng
  removeItem: async (userId: string, itemId: string) => {
    try {
      set({ isLoading: true });
      const res = await cartApi.removeItem(itemId, userId);
      set({ cart: res.cart });
      return { success: true, message: "Đã xóa sản phẩm khỏi giỏ hàng!" };
    } catch (error: any) {
      const errorMsg =
        error.response?.data?.message || "Không thể xóa sản phẩm!";
      return { success: false, message: errorMsg };
    } finally {
      set({ isLoading: false });
    }
  },

  // 5. Xóa sạch giỏ hàng
  clearCart: async (userId: string) => {
    try {
      set({ isLoading: true });
      const res = await cartApi.clearCart(userId);
      set({ cart: res.cart });
    } catch (error) {
      console.error("Lỗi dọn sạch giỏ hàng:", error);
    } finally {
      set({ isLoading: false });
    }
  },

  // 6. Reset trắng giỏ hàng (khi khách bấm Đăng xuất)
  resetCart: () => {
    set({ cart: null, isLoading: false });
  },
}));