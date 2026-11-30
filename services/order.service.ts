import prisma from "@/lib/prisma";
import { cartService } from "@/services/cart.service";
import { CreateOrderInput, ORDER_STATUS_VALUES } from "@/validations/order.schema";

type OrderStatusType = (typeof ORDER_STATUS_VALUES)[number];

const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatusType, OrderStatusType[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PROCESSING", "SHIPPING", "CANCELLED"],
  PROCESSING: ["SHIPPING", "CANCELLED"],
  SHIPPING: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

// Dùng chung cấu trúc lấy kèm món hàng & thông tin thanh toán cho đỡ viết lặp lại
const ORDER_INCLUDE = {
  items: {
    include: {
      product: {
        select: {
          id: true,
          name: true,
          slug: true,
          images: true,
          brand: true,
        },
      },
    },
  },
  payment: true,
} as const;

const ADMIN_ORDER_INCLUDE = {
  ...ORDER_INCLUDE,
  user: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
} as const;

export class OrderService {
  // Hàm phụ: Đổi các cột tiền Decimal của Prisma sang kiểu number chuẩn JS để Frontend dễ dùng
  private formatOrder(order: any) {
    return {
      ...order,
      totalAmount: Number(order.totalAmount),
      shippingFee: Number(order.shippingFee),
      payment: order.payment
        ? {
            ...order.payment,
            amount: Number(order.payment.amount),
          }
        : null,
      items: order.items
        ? order.items.map((item: any) => ({
            ...item,
            unitPrice: Number(item.unitPrice),
          }))
        : [],
    };
  }

  // 1. Tạo đơn hàng mới (Dùng Transaction để đảm bảo an toàn dữ liệu tuyệt đối)
  async createOrder(input: CreateOrderInput) {
    const { userId, recipientName, recipientPhone, shippingAddress, note, paymentMethod } = input;

    // Bước A: Lấy giỏ hàng hiện tại của khách
    const cart = await cartService.getCart(userId);

    // Bước B: Nếu giỏ trống thì chặn lại ngay
    if (!cart || cart.items.length === 0) {
      throw new Error("CART_IS_EMPTY");
    }

    // Bước C: Kiểm tra tồn kho của từng món hàng trước khi tạo đơn
    for (const item of cart.items) {
      if (!item.product.isActive || item.quantity > item.product.stockQuantity) {
        throw new Error(`OUT_OF_STOCK:${item.product.name}`);
      }
    }

    // Bước D: Sinh mã đơn hàng dễ đọc cho khách (VD: DH-849201-125)
    const orderNumber = `DH-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

    // Bước E: Chạy Transaction liên hoàn (Hoặc tất cả cùng thành công, hoặc lỗi 1 bước là hoàn tác hết)
    const createdOrder = await prisma.$transaction(async (tx) => {
      // 1. Tạo Đơn hàng + Chi tiết món hàng + Giao dịch thanh toán cùng lúc
      const order = await tx.order.create({
        data: {
          orderNumber,
          userId,
          recipientName,
          recipientPhone,
          shippingAddress,
          note: note || null,
          totalAmount: cart.totalPrice,
          shippingFee: 0, // Miễn phí vận chuyển toàn quốc
          status: "PENDING",
          items: {
            create: cart.items.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              unitPrice: item.product.price, // Lưu "giá chết" tại thời điểm đặt hàng
            })),
          },
          payment: {
            create: {
              method: paymentMethod,
              status: "UNPAID",
              amount: cart.totalPrice,
            },
          },
        },
        include: ORDER_INCLUDE,
      });

      // 2. Trừ số lượng tồn kho của từng sản phẩm
      for (const item of cart.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stockQuantity: {
              decrement: item.quantity,
            },
          },
        });
      }

      // 3. Xóa sạch các món trong giỏ hàng sau khi lên đơn thành công
      await tx.cartItem.deleteMany({
        where: { cartId: cart.cartId },
      });

      return order;
    });

    return this.formatOrder(createdOrder);
  }

  // 2. Lấy chi tiết 1 đơn hàng theo mã đơn (VD: DH-849201-125)
  async getOrderByNumber(orderNumber: string, userId: string) {
    const order = await prisma.order.findUnique({
      where: { orderNumber },
      include: ORDER_INCLUDE,
    });

    // Bảo mật: Đơn không tồn tại HOẶC không phải của user này thì chặn lại
    if (!order || order.userId !== userId) {
      throw new Error("ORDER_NOT_FOUND");
    }

    return this.formatOrder(order);
  }

  // 3. Lấy danh sách toàn bộ đơn hàng của một khách hàng (lịch sử mua hàng)
  async getUserOrders(userId: string) {
    const orders = await prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" }, // Đơn mới đặt hiện lên đầu tiên
      include: ORDER_INCLUDE,
    });

    return orders.map((order) => this.formatOrder(order));
  }

  // Hàm phụ: Kiểm tra quyền Người kiểm tra (ADMIN hoặc SUPPORT)
  private async assertReviewer(reviewerId: string) {
    const reviewer = await prisma.user.findUnique({
      where: { id: reviewerId },
      select: { id: true, email: true, role: true },
    });

    if (!reviewer || (reviewer.role !== "ADMIN" && reviewer.role !== "SUPPORT")) {
      throw new Error("FORBIDDEN");
    }

    return reviewer;
  }

  // 4. Khách hàng nạp ảnh biên lai chuyển khoản để chờ kiểm tra
  async submitPaymentReceipt(orderNumber: string, userId: string, receiptUrl: string) {
    const order = await prisma.order.findUnique({
      where: { orderNumber },
      include: { payment: true },
    });

    if (!order || order.userId !== userId) {
      throw new Error("ORDER_NOT_FOUND");
    }

    if (!order.payment) {
      throw new Error("PAYMENT_NOT_FOUND");
    }

    if (order.payment.method === "COD") {
      throw new Error("COD_NO_RECEIPT");
    }

    if (order.payment.status === "PAID") {
      throw new Error("ALREADY_PAID");
    }

    const prevMeta = (order.payment.metadata as Record<string, unknown>) || {};

    await prisma.payment.update({
      where: { id: order.payment.id },
      data: {
        status: "UNPAID",
        metadata: {
          ...prevMeta,
          receiptUrl,
          reviewStatus: "PENDING_REVIEW",
          submittedAt: new Date().toISOString(),
          rejectReason: null,
        },
      },
    });

    const updatedOrder = await prisma.order.findUnique({
      where: { id: order.id },
      include: ORDER_INCLUDE,
    });

    return this.formatOrder(updatedOrder);
  }

  // 5. Người kiểm tra (ADMIN/SUPPORT) lấy danh sách đơn chuyển khoản QR để đối soát
  async getOrdersForPaymentReview(reviewerId: string) {
    await this.assertReviewer(reviewerId);

    const orders = await prisma.order.findMany({
      where: {
        payment: {
          method: { not: "COD" },
        },
      },
      orderBy: { updatedAt: "desc" },
      include: {
        ...ORDER_INCLUDE,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return orders.map((order) => this.formatOrder(order));
  }

  // 6. Người kiểm tra xác nhận Duyệt (hợp lệ) hoặc Từ chối biên lai
  async reviewPaymentReceipt(
    orderNumber: string,
    reviewerId: string,
    action: "APPROVE" | "REJECT",
    rejectReason?: string
  ) {
    const reviewer = await this.assertReviewer(reviewerId);

    const order = await prisma.order.findUnique({
      where: { orderNumber },
      include: { payment: true },
    });

    if (!order) {
      throw new Error("ORDER_NOT_FOUND");
    }

    if (!order.payment) {
      throw new Error("PAYMENT_NOT_FOUND");
    }

    if (order.payment.status === "PAID") {
      throw new Error("ALREADY_PAID");
    }

    const prevMeta = (order.payment.metadata as Record<string, unknown>) || {};

    if (action === "APPROVE" && !prevMeta.receiptUrl) {
      throw new Error("RECEIPT_REQUIRED");
    }

    const updatedOrder = await prisma.$transaction(async (tx) => {
      if (action === "APPROVE") {
        await tx.payment.update({
          where: { id: order.payment!.id },
          data: {
            status: "PAID",
            paidAt: new Date(),
            transactionId: `VQR-${Date.now()}`,
            metadata: {
              ...prevMeta,
              reviewStatus: "APPROVED",
              reviewedBy: reviewer.email,
              reviewedAt: new Date().toISOString(),
              rejectReason: null,
            },
          },
        });

        return await tx.order.update({
          where: { id: order.id },
          data: {
            status: order.status === "PENDING" ? "CONFIRMED" : order.status,
          },
          include: {
            ...ORDER_INCLUDE,
            user: {
              select: { id: true, name: true, email: true },
            },
          },
        });
      }

      // Trường hợp Từ chối (REJECT)
      await tx.payment.update({
        where: { id: order.payment!.id },
        data: {
          status: "FAILED",
          metadata: {
            ...prevMeta,
            reviewStatus: "REJECTED",
            reviewedBy: reviewer.email,
            reviewedAt: new Date().toISOString(),
            rejectReason:
              rejectReason?.trim() ||
              "Ảnh biên lai chưa hợp lệ hoặc chưa khớp số tiền. Vui lòng kiểm tra và nạp lại!",
          },
        },
      });

      return await tx.order.findUnique({
        where: { id: order.id },
        include: {
          ...ORDER_INCLUDE,
          user: {
            select: { id: true, name: true, email: true },
          },
        },
      });
    });

    return this.formatOrder(updatedOrder);
  }

  private async restoreOrderStock(
    tx: Pick<typeof prisma, "product">,
    items: Array<{ productId: string; quantity: number }>
  ) {
    for (const item of items) {
      await tx.product.update({
        where: { id: item.productId },
        data: {
          stockQuantity: {
            increment: item.quantity,
          },
        },
      });
    }
  }

  // 7. Khách hàng hủy đơn hàng (chỉ khi đơn còn PENDING và chưa thanh toán PAID) -> tự hoàn lại tồn kho
  async cancelOrder(orderNumber: string, userId: string) {
    const order = await prisma.order.findUnique({
      where: { orderNumber },
      include: {
        items: true,
        payment: true,
      },
    });

    if (!order || order.userId !== userId) {
      throw new Error("ORDER_NOT_FOUND");
    }

    if (order.status !== "PENDING" || order.payment?.status === "PAID") {
      throw new Error("CANNOT_CANCEL_ORDER");
    }

    const cancelledOrder = await prisma.$transaction(async (tx) => {
      await this.restoreOrderStock(tx, order.items);

      return await tx.order.update({
        where: { id: order.id },
        data: { status: "CANCELLED" },
        include: ORDER_INCLUDE,
      });
    });

    return this.formatOrder(cancelledOrder);
  }

  // 8. Admin/Support lấy toàn bộ đơn hàng (có thể lọc theo trạng thái)
  async getAllOrdersForAdmin(adminId: string, status?: OrderStatusType) {
    await this.assertReviewer(adminId);

    const orders = await prisma.order.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: "desc" },
      include: ADMIN_ORDER_INCLUDE,
    });

    return orders.map((order) => this.formatOrder(order));
  }

  // 9. Admin/Support cập nhật trạng thái xử lý & giao hàng của đơn hàng
  async updateOrderStatusByAdmin(
    orderNumber: string,
    adminId: string,
    nextStatus: OrderStatusType
  ) {
    await this.assertReviewer(adminId);

    const order = await prisma.order.findUnique({
      where: { orderNumber },
      include: {
        items: true,
        payment: true,
      },
    });

    if (!order) {
      throw new Error("ORDER_NOT_FOUND");
    }

    const currentStatus = order.status as OrderStatusType;
    if (currentStatus === nextStatus) {
      throw new Error("SAME_STATUS");
    }

    const allowedNext = ALLOWED_ORDER_TRANSITIONS[currentStatus] || [];
    if (!allowedNext.includes(nextStatus)) {
      throw new Error("INVALID_STATUS_TRANSITION");
    }

    // Đơn chuyển khoản online phải được duyệt thanh toán PAID trước khi đóng gói/giao hàng
    const requiresOnlinePayment =
      order.payment &&
      order.payment.method !== "COD" &&
      order.payment.status !== "PAID" &&
      (nextStatus === "PROCESSING" || nextStatus === "SHIPPING" || nextStatus === "DELIVERED");

    if (requiresOnlinePayment) {
      throw new Error("PAYMENT_REQUIRED");
    }

    const updatedOrder = await prisma.$transaction(async (tx) => {
      if (nextStatus === "CANCELLED") {
        await this.restoreOrderStock(tx, order.items);
        if (order.payment && order.payment.status === "PAID") {
          await tx.payment.update({
            where: { id: order.payment.id },
            data: { status: "REFUNDED" },
          });
        }
      }

      // Giao thành công đơn COD -> tự động ghi nhận Đã thu tiền (PAID)
      if (nextStatus === "DELIVERED" && order.payment && order.payment.method === "COD") {
        await tx.payment.update({
          where: { id: order.payment.id },
          data: {
            status: "PAID",
            paidAt: order.payment.paidAt ?? new Date(),
            transactionId: order.payment.transactionId || `COD-${order.orderNumber}`,
          },
        });
      }

      return await tx.order.update({
        where: { id: order.id },
        data: { status: nextStatus },
        include: ADMIN_ORDER_INCLUDE,
      });
    });

    return this.formatOrder(updatedOrder);
  }
}

export const orderService = new OrderService();