import prisma from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { assertUserPermission } from "@/lib/server-permission";

export class CustomerService {
  /** Lấy danh sách khách hàng (role USER) kèm số đơn & tổng chi tiêu. */
  async getCustomers(actorId: string, search?: string) {
    await assertUserPermission(actorId, "CUSTOMERS");

    const where: Prisma.UserWhereInput = {
      role: "USER",
      ...(search?.trim()
        ? {
            OR: [
              { name: { contains: search.trim(), mode: "insensitive" } },
              { email: { contains: search.trim(), mode: "insensitive" } },
              { phoneNumber: { contains: search.trim(), mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const users = await prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        phoneNumber: true,
        address: true,
        isActive: true,
        createdAt: true,
        orders: {
          select: {
            status: true,
            totalAmount: true,
          },
        },
        _count: {
          select: { reviews: true },
        },
      },
    });

    return users.map((u) => {
      const validOrders = u.orders.filter((o) => o.status !== "CANCELLED");
      const totalSpent = validOrders.reduce((sum, o) => sum + Number(o.totalAmount), 0);

      return {
        id: u.id,
        name: u.name,
        email: u.email,
        phoneNumber: u.phoneNumber,
        address: u.address,
        isActive: u.isActive,
        createdAt: u.createdAt,
        orderCount: u.orders.length,
        validOrderCount: validOrders.length,
        totalSpent,
        reviewCount: u._count.reviews,
      };
    });
  }

  /** Khóa hoặc mở khóa tài khoản khách hàng. */
  async updateCustomerStatus(customerId: string, adminId: string, isActive: boolean) {
    await assertUserPermission(adminId, "CUSTOMERS");

    const customer = await prisma.user.findUnique({
      where: { id: customerId },
      select: { id: true, role: true },
    });

    if (!customer || customer.role !== "USER") {
      throw new Error("CUSTOMER_NOT_FOUND");
    }

    return await prisma.user.update({
      where: { id: customerId },
      data: { isActive },
      select: {
        id: true,
        name: true,
        email: true,
        isActive: true,
      },
    });
  }
}

export const customerService = new CustomerService();
