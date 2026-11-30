import { NextRequest, NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { orderService } from "@/services/order.service";
import {
  ORDER_STATUS_VALUES,
  createOrderSchema,
  updateOrderStatusSchema,
} from "@/validations/order.schema";

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const MAX_RECEIPT_SIZE = 5 * 1024 * 1024; // 5MB

export const OrderController = {
  // 1. POST /api/orders: Xác nhận đặt hàng mới
  createOrder: async (req: NextRequest) => {
    try {
      const body = await req.json();

      // Kiểm tra dữ liệu người nhận & phương thức thanh toán bằng Zod
      const validation = createOrderSchema.safeParse(body);
      if (!validation.success) {
        return NextResponse.json(
          {
            message: "Thông tin đặt hàng chưa hợp lệ!",
            errors: validation.error.flatten().fieldErrors,
          },
          { status: 400 }
        );
      }

      const order = await orderService.createOrder(validation.data);

      return NextResponse.json(
        { message: "Đặt hàng thành công!", order },
        { status: 201 }
      );
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "";

      if (message === "CART_IS_EMPTY") {
        return NextResponse.json(
          { message: "Giỏ hàng của bạn đang trống, không thể đặt hàng!" },
          { status: 400 }
        );
      }

      if (message.startsWith("OUT_OF_STOCK:")) {
        const productName = message.split(":")[1];
        return NextResponse.json(
          { message: `Sản phẩm "${productName}" hiện không đủ số lượng trong kho!` },
          { status: 400 }
        );
      }

      console.error("Lỗi Controller Tạo Đơn hàng:", error);
      return NextResponse.json(
        { message: "Hệ thống gặp sự cố khi tạo đơn hàng. Vui lòng thử lại sau!" },
        { status: 500 }
      );
    }
  },

  // 2. GET /api/orders?userId=...: Lấy lịch sử đơn hàng của khách
  getUserOrders: async (req: NextRequest) => {
    try {
      const userId = req.nextUrl.searchParams.get("userId");
      if (!userId) {
        return NextResponse.json(
          { message: "Vui lòng đăng nhập để xem lịch sử đơn hàng!" },
          { status: 401 }
        );
      }

      const orders = await orderService.getUserOrders(userId);
      return NextResponse.json({ orders }, { status: 200 });
    } catch (error: unknown) {
      console.error("Lỗi Controller Lấy Lịch sử Đơn:", error);
      return NextResponse.json(
        { message: "Không thể tải danh sách đơn hàng!" },
        { status: 500 }
      );
    }
  },

  // 3. GET /api/orders/[orderNumber]?userId=...: Xem chi tiết 1 đơn hàng theo mã
  getOrderByNumber: async (req: NextRequest, orderNumber: string) => {
    try {
      const userId = req.nextUrl.searchParams.get("userId");
      if (!userId) {
        return NextResponse.json(
          { message: "Vui lòng đăng nhập để xem chi tiết đơn hàng!" },
          { status: 401 }
        );
      }

      const order = await orderService.getOrderByNumber(orderNumber, userId);
      return NextResponse.json({ order }, { status: 200 });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "";

      if (message === "ORDER_NOT_FOUND") {
        return NextResponse.json(
          { message: "Không tìm thấy đơn hàng hoặc bạn không có quyền xem đơn hàng này!" },
          { status: 404 }
        );
      }

      console.error("Lỗi Controller Xem Chi tiết Đơn:", error);
      return NextResponse.json(
        { message: "Không thể lấy chi tiết đơn hàng!" },
        { status: 500 }
      );
    }
  },

  // 4. POST /api/orders/[orderNumber]/receipt: Khách nạp ảnh biên lai chuyển khoản
  submitReceipt: async (req: NextRequest, orderNumber: string) => {
    try {
      const formData = await req.formData();
      const userId = String(formData.get("userId") || "");
      const file = formData.get("receipt");

      if (!userId) {
        return NextResponse.json(
          { message: "Vui lòng đăng nhập để nạp ảnh biên lai!" },
          { status: 401 }
        );
      }

      if (!(file instanceof File)) {
        return NextResponse.json(
          { message: "Vui lòng chọn một file ảnh biên lai chuyển khoản!" },
          { status: 400 }
        );
      }

      const ext = MIME_TO_EXT[file.type];
      if (!ext) {
        return NextResponse.json(
          { message: "Định dạng ảnh không hợp lệ! Chỉ chấp nhận JPG, PNG hoặc WebP." },
          { status: 400 }
        );
      }

      if (file.size <= 0 || file.size > MAX_RECEIPT_SIZE) {
        return NextResponse.json(
          { message: "Dung lượng ảnh không hợp lệ (tối đa 5MB)!" },
          { status: 400 }
        );
      }

      // Tạo tên file an toàn và lưu vào uploads/receipts/
      const safeOrderNumber = orderNumber.replace(/[^a-zA-Z0-9_-]/g, "");
      const filename = `${safeOrderNumber}-${Date.now()}.${ext}`;
      const uploadDir = path.join(process.cwd(), "uploads", "receipts");
      await mkdir(uploadDir, { recursive: true });

      const buffer = Buffer.from(await file.arrayBuffer());
      await writeFile(path.join(uploadDir, filename), buffer);

      const receiptUrl = `/api/uploads/receipts/${filename}`;
      const order = await orderService.submitPaymentReceipt(orderNumber, userId, receiptUrl);

      return NextResponse.json(
        {
          message: "Đã gửi ảnh biên lai! Đơn hàng đang được chuyển tới người kiểm tra xác nhận.",
          order,
        },
        { status: 200 }
      );
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "";

      if (message === "ORDER_NOT_FOUND" || message === "PAYMENT_NOT_FOUND") {
        return NextResponse.json(
          { message: "Không tìm thấy đơn hàng!" },
          { status: 404 }
        );
      }
      if (message === "COD_NO_RECEIPT") {
        return NextResponse.json(
          { message: "Đơn thanh toán COD không cần nạp biên lai chuyển khoản!" },
          { status: 400 }
        );
      }
      if (message === "ALREADY_PAID") {
        return NextResponse.json(
          { message: "Đơn hàng này đã được xác nhận thanh toán trước đó!" },
          { status: 400 }
        );
      }

      console.error("Lỗi Controller Nạp Biên lai:", error);
      return NextResponse.json(
        { message: "Không thể tải ảnh biên lai lúc này. Vui lòng thử lại!" },
        { status: 500 }
      );
    }
  },

  // 5. GET /api/admin/payments?reviewerId=...: Người kiểm tra xem danh sách biên lai
  getPaymentReviews: async (req: NextRequest) => {
    try {
      const reviewerId = req.nextUrl.searchParams.get("reviewerId");
      if (!reviewerId) {
        return NextResponse.json(
          { message: "Vui lòng đăng nhập tài khoản kiểm duyệt!" },
          { status: 401 }
        );
      }

      const orders = await orderService.getOrdersForPaymentReview(reviewerId);
      return NextResponse.json({ orders }, { status: 200 });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "";
      if (message === "FORBIDDEN") {
        return NextResponse.json(
          { message: "Bạn không có quyền truy cập trang kiểm duyệt thanh toán!" },
          { status: 403 }
        );
      }

      console.error("Lỗi Controller Danh sách Kiểm duyệt:", error);
      return NextResponse.json(
        { message: "Không thể tải danh sách kiểm duyệt!" },
        { status: 500 }
      );
    }
  },

  // 6. POST /api/admin/payments/[orderNumber]/review: Người kiểm tra Duyệt hoặc Từ chối
  reviewPayment: async (req: NextRequest, orderNumber: string) => {
    try {
      const body = await req.json();
      const { reviewerId, action, rejectReason } = body || {};

      if (!reviewerId) {
        return NextResponse.json(
          { message: "Vui lòng đăng nhập tài khoản kiểm duyệt!" },
          { status: 401 }
        );
      }

      if (action !== "APPROVE" && action !== "REJECT") {
        return NextResponse.json(
          { message: "Hành động kiểm duyệt phải là APPROVE hoặc REJECT!" },
          { status: 400 }
        );
      }

      const order = await orderService.reviewPaymentReceipt(
        orderNumber,
        reviewerId,
        action,
        rejectReason
      );

      return NextResponse.json(
        {
          message:
            action === "APPROVE"
              ? "Đã duyệt thanh toán hợp lệ thành công!"
              : "Đã từ chối biên lai và thông báo cho khách hàng!",
          order,
        },
        { status: 200 }
      );
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "";

      if (message === "FORBIDDEN") {
        return NextResponse.json(
          { message: "Chỉ ADMIN hoặc SUPPORT mới có quyền kiểm duyệt thanh toán!" },
          { status: 403 }
        );
      }
      if (message === "ORDER_NOT_FOUND" || message === "PAYMENT_NOT_FOUND") {
        return NextResponse.json(
          { message: "Không tìm thấy đơn hàng!" },
          { status: 404 }
        );
      }
      if (message === "RECEIPT_REQUIRED") {
        return NextResponse.json(
          { message: "Khách hàng chưa nạp ảnh biên lai chuyển khoản, không thể duyệt!" },
          { status: 400 }
        );
      }
      if (message === "ALREADY_PAID") {
        return NextResponse.json(
          { message: "Đơn hàng này đã được duyệt thanh toán rồi!" },
          { status: 400 }
        );
      }

      console.error("Lỗi Controller Duyệt Thanh toán:", error);
      return NextResponse.json(
        { message: "Không thể xử lý kiểm duyệt lúc này!" },
        { status: 500 }
      );
    }
  },

  // 7. POST /api/orders/[orderNumber]/cancel: Khách hàng hủy đơn (hoàn kho)
  cancelOrder: async (req: NextRequest, orderNumber: string) => {
    try {
      const body = await req.json().catch(() => ({}));
      const userId = body?.userId || req.nextUrl.searchParams.get("userId");

      if (!userId) {
        return NextResponse.json(
          { message: "Vui lòng đăng nhập để hủy đơn hàng!" },
          { status: 401 }
        );
      }

      const order = await orderService.cancelOrder(orderNumber, userId);
      return NextResponse.json(
        { message: "Đã hủy đơn hàng và hoàn trả tồn kho thành công!", order },
        { status: 200 }
      );
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "";

      if (message === "ORDER_NOT_FOUND") {
        return NextResponse.json(
          { message: "Không tìm thấy đơn hàng hoặc bạn không có quyền hủy đơn này!" },
          { status: 404 }
        );
      }
      if (message === "CANNOT_CANCEL_ORDER") {
        return NextResponse.json(
          { message: "Chỉ có thể hủy đơn hàng đang ở trạng thái Chờ xác nhận và chưa thanh toán!" },
          { status: 400 }
        );
      }

      console.error("Lỗi Controller Hủy Đơn hàng:", error);
      return NextResponse.json(
        { message: "Không thể hủy đơn hàng lúc này!" },
        { status: 500 }
      );
    }
  },

  // 8. GET /api/admin/orders?adminId=...&status=...: Admin lấy danh sách toàn bộ đơn hàng
  getAllOrdersForAdmin: async (req: NextRequest) => {
    try {
      const adminId = req.nextUrl.searchParams.get("adminId");
      const statusParam = req.nextUrl.searchParams.get("status");

      if (!adminId) {
        return NextResponse.json(
          { message: "Vui lòng đăng nhập tài khoản quản trị!" },
          { status: 401 }
        );
      }

      const validStatus =
        statusParam &&
        ORDER_STATUS_VALUES.includes(statusParam as (typeof ORDER_STATUS_VALUES)[number])
          ? (statusParam as (typeof ORDER_STATUS_VALUES)[number])
          : undefined;

      const orders = await orderService.getAllOrdersForAdmin(adminId, validStatus);
      return NextResponse.json({ orders }, { status: 200 });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "";
      if (message === "FORBIDDEN") {
        return NextResponse.json(
          { message: "Chỉ ADMIN hoặc SUPPORT mới có quyền quản lý đơn hàng!" },
          { status: 403 }
        );
      }

      console.error("Lỗi Controller Lấy Danh sách Đơn Admin:", error);
      return NextResponse.json(
        { message: "Không thể tải danh sách đơn hàng!" },
        { status: 500 }
      );
    }
  },

  // 9. PATCH /api/admin/orders/[orderNumber]/status: Admin cập nhật trạng thái đơn hàng
  updateOrderStatusByAdmin: async (req: NextRequest, orderNumber: string) => {
    try {
      const body = await req.json().catch(() => ({}));
      const validation = updateOrderStatusSchema.safeParse(body);

      if (!validation.success) {
        return NextResponse.json(
          {
            message: "Dữ liệu cập nhật trạng thái chưa hợp lệ!",
            errors: validation.error.flatten().fieldErrors,
          },
          { status: 400 }
        );
      }

      const order = await orderService.updateOrderStatusByAdmin(
        orderNumber,
        validation.data.adminId,
        validation.data.status
      );

      return NextResponse.json(
        { message: "Cập nhật trạng thái đơn hàng thành công!", order },
        { status: 200 }
      );
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "";

      if (message === "FORBIDDEN") {
        return NextResponse.json(
          { message: "Chỉ ADMIN hoặc SUPPORT mới có quyền cập nhật đơn hàng!" },
          { status: 403 }
        );
      }
      if (message === "ORDER_NOT_FOUND") {
        return NextResponse.json(
          { message: "Không tìm thấy đơn hàng!" },
          { status: 404 }
        );
      }
      if (message === "SAME_STATUS") {
        return NextResponse.json(
          { message: "Đơn hàng đang ở trạng thái này rồi!" },
          { status: 400 }
        );
      }
      if (message === "INVALID_STATUS_TRANSITION") {
        return NextResponse.json(
          { message: "Không thể chuyển trạng thái đơn hàng theo bước này!" },
          { status: 400 }
        );
      }
      if (message === "PAYMENT_REQUIRED") {
        return NextResponse.json(
          {
            message:
              "Đơn thanh toán online chưa được duyệt thanh toán (PAID). Hãy duyệt tại mục Duyệt thanh toán trước!",
          },
          { status: 400 }
        );
      }

      console.error("Lỗi Controller Cập nhật Trạng thái Đơn:", error);
      return NextResponse.json(
        { message: "Không thể cập nhật trạng thái đơn hàng!" },
        { status: 500 }
      );
    }
  },
};
