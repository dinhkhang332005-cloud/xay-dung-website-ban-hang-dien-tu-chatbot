import { NextRequest, NextResponse } from "next/server";
import { cartService } from "@/services/cart.service";
import { addToCartSchema, updateCartItemSchema } from "@/validations/cart.schema";

export const CartController = {
  getCart: async (req: NextRequest) => {
    try {
      const userId = req.nextUrl.searchParams.get("userId");

      if (!userId) {
        return NextResponse.json(
          { message: "Vui lòng đăng nhập để xem giỏ hàng!" },
          { status: 401 } 
        );
      }

      const cart = await cartService.getCart(userId);

      return NextResponse.json({ cart }, { status: 200 });
    } catch (error: any) {
      console.error("Lỗi Controller Xem Giỏ hàng:", error);
      return NextResponse.json(
        { message: "Không thể lấy thông tin giỏ hàng lúc này!" },
      );
    }
  },

    // 2. POST: Thêm sản phẩm vào giỏ hàng
  addToCart: async (req: NextRequest) => {
    try {
      // Bước 1: Đọc dữ liệu JSON do người dùng gửi lên trong phần Body của request
      const body = await req.json();

      // Bước 2: Dùng Zod Schema kiểm tra tính hợp lệ của dữ liệu
      const validation = addToCartSchema.safeParse(body);

      // Nếu dữ liệu không hợp lệ (ví dụ: thiếu productId, quantity là số âm...)
      if (!validation.success) {
        return NextResponse.json(
          {
            message: "Dữ liệu thêm vào giỏ không hợp lệ!",
            errors: validation.error.flatten().fieldErrors,
          },
          { status: 400 } // 400 Bad Request: Dữ liệu gửi lên sai quy cách
        );
      }

      // Bước 3: Gọi Service để kiểm tra tồn kho, cộng dồn hoặc thêm mới vào DB
      const cart = await cartService.addToCart(validation.data);

      // Bước 4: Trả về kết quả thành công với mã 201 Created
      return NextResponse.json(
        { message: "Đã thêm sản phẩm vào giỏ hàng thành công!", cart },
        { status: 201 }
      );
    } catch (error: any) {
      // Phân loại các thông điệp lỗi nghiệp vụ từ Service ném ra:
      if (error.message === "PRODUCT_NOT_AVAILABLE") {
        return NextResponse.json(
          { message: "Sản phẩm không tồn tại hoặc đã ngừng kinh doanh!" },
          { status: 404 } // 404 Not Found
        );
      }
      if (error.message === "OUT_OF_STOCK") {
        return NextResponse.json(
          { message: "Sản phẩm hiện đang tạm hết hàng!" },
          { status: 400 }
        );
      }
      if (error.message === "EXCEEDS_STOCK") {
        return NextResponse.json(
          { message: "Số lượng trong giỏ hàng đã vượt quá tồn kho còn lại!" },
          { status: 400 }
        );
      }

      console.error("Lỗi Controller Thêm Giỏ hàng:", error);
      return NextResponse.json(
        { message: "Hệ thống gặp sự cố khi thêm vào giỏ hàng!" },
        { status: 500 }
      );
    }
  },

    // 3. PUT: Cập nhật số lượng (+ / -) của một món hàng
  updateItemQuantity: async (req: NextRequest, itemId: string) => {
    try {
      // Bước 1: Đọc dữ liệu JSON gửi lên (gồm userId và quantity mới)
      const body = await req.json();

      // Bước 2: Dùng updateCartItemSchema kiểm tra xem quantity có hợp lệ không
      const validation = updateCartItemSchema.safeParse(body);

      if (!validation.success) {
        return NextResponse.json(
          {
            message: "Dữ liệu cập nhật không hợp lệ!",
            errors: validation.error.flatten().fieldErrors,
          },
          { status: 400 } // 400 Bad Request
        );
      }

      // Bước 3: Gọi Service để cập nhật lại số lượng trong Database
      const cart = await cartService.updateItemQuantity(itemId, validation.data);

      // Bước 4: Trả về dữ liệu giỏ hàng mới kèm mã 200 OK
      return NextResponse.json(
        { message: "Đã cập nhật số lượng thành công!", cart },
        { status: 200 }
      );
    } catch (error: any) {
      if (error.message === "ITEM_NOT_FOUND") {
        return NextResponse.json(
          { message: "Món hàng không còn tồn tại trong giỏ!" },
          { status: 404 } // 404 Not Found
        );
      }
      if (error.message === "EXCEEDS_STOCK") {
        return NextResponse.json(
          { message: "Số lượng yêu cầu vượt quá tồn kho hiện có!" },
          { status: 400 }
        );
      }

      console.error("Lỗi Controller Cập nhật Giỏ hàng:", error);
      return NextResponse.json(
        { message: "Không thể cập nhật số lượng lúc này!" },
        { status: 500 }
      );
    }
  },

    // 4. DELETE: Xóa 1 món hàng khỏi giỏ
  removeItem: async (req: NextRequest, itemId: string) => {
    try {
      // Bước 1: Lấy userId từ query params trên URL (?userId=...)
      const userId = req.nextUrl.searchParams.get("userId");

      // Bước 2: Kiểm tra đăng nhập
      if (!userId) {
        return NextResponse.json(
          { message: "Vui lòng đăng nhập để thao tác!" },
          { status: 401 } // 401 Unauthorized
        );
      }

      // Bước 3: Gọi Service để xóa món hàng trong DB
      const cart = await cartService.removeItem(userId, itemId);

      // Bước 4: Trả về giỏ hàng mới sau khi xóa
      return NextResponse.json(
        { message: "Đã xóa sản phẩm khỏi giỏ hàng!", cart },
        { status: 200 }
      );
    } catch (error: any) {
      if (error.message === "ITEM_NOT_FOUND") {
        return NextResponse.json(
          { message: "Món hàng không tồn tại trong giỏ!" },
          { status: 404 }
        );
      }

      console.error("Lỗi Controller Xóa Món hàng:", error);
      return NextResponse.json(
        { message: "Không thể xóa món hàng lúc này!" },
        { status: 500 }
      );
    }
  },

  // 5. DELETE: Xóa sạch toàn bộ giỏ hàng
  clearCart: async (req: NextRequest) => {
    try {
      // Bước 1: Lấy userId từ URL (?userId=...)
      const userId = req.nextUrl.searchParams.get("userId");

      if (!userId) {
        return NextResponse.json(
          { message: "Vui lòng đăng nhập để thao tác!" },
          { status: 401 }
        );
      }

      // Bước 2: Gọi Service xóa sạch tất cả các món trong giỏ
      const cart = await cartService.clearCart(userId);

      // Bước 3: Trả về giỏ hàng rỗng
      return NextResponse.json(
        { message: "Đã làm trống giỏ hàng thành công!", cart },
        { status: 200 }
      );
    } catch (error: any) {
      console.error("Lỗi Controller Xóa Giỏ hàng:", error);
      return NextResponse.json(
        { message: "Không thể làm trống giỏ hàng lúc này!" },
        { status: 500 }
      );
    }
  },

};