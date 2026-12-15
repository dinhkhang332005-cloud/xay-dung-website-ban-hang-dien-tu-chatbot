import prisma from "@/lib/prisma";
import { assertUserPermission } from "@/lib/server-permission";

export type RevenueMode = "paid" | "all_valid";

export interface RevenuePoint {
  key: string;
  label: string;
  revenue: number;
  orderCount: number;
}

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

function toVnDate(date: Date): Date {
  return new Date(date.getTime() + VN_OFFSET_MS);
}

function getVnDayKey(date: Date): string {
  const vn = toVnDate(date);
  const y = vn.getUTCFullYear();
  const m = String(vn.getUTCMonth() + 1).padStart(2, "0");
  const d = String(vn.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getVnMonthKey(date: Date): string {
  const vn = toVnDate(date);
  const y = vn.getUTCFullYear();
  const m = String(vn.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function getVnWeekMondayKey(date: Date): string {
  const vn = toVnDate(date);
  const dayOfWeek = vn.getUTCDay(); // 0=CN, 1=T2 ... 6=T7
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(
    Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate() + diffToMonday)
  );
  const y = monday.getUTCFullYear();
  const m = String(monday.getUTCMonth() + 1).padStart(2, "0");
  const d = String(monday.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDayLabel(dayKey: string): string {
  const [, m, d] = dayKey.split("-");
  return `${d}/${m}`;
}

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split("-");
  return `T${m}/${y}`;
}

export class RevenueService {
  /** Tính toàn bộ báo cáo doanh thu theo ngày, tuần, tháng, năm và tổng từ đầu đến giờ. */
  async getRevenueReport(
    actorId: string,
    options: { mode?: RevenueMode; from?: string; to?: string } = {}
  ) {
    await assertUserPermission(actorId, "REVENUE");

    const mode: RevenueMode = options.mode === "all_valid" ? "all_valid" : "paid";

    const [orders, cancelledCount] = await Promise.all([
      prisma.order.findMany({
        where: { status: { not: "CANCELLED" } },
        orderBy: { createdAt: "desc" },
        include: {
          payment: true,
          items: {
            include: {
              product: {
                select: { id: true, name: true, slug: true, brand: true },
              },
            },
          },
        },
      }),
      prisma.order.count({ where: { status: "CANCELLED" } }),
    ]);

    const qualifyingOrders = orders.filter((order) => {
      if (mode === "all_valid") return true;
      return order.payment?.status === "PAID";
    });

    const getOrderRevenueDate = (order: (typeof qualifyingOrders)[number]) =>
      mode === "paid" && order.payment?.paidAt ? order.payment.paidAt : order.createdAt;

    const now = new Date();
    const vnNow = toVnDate(now);
    const todayKey = getVnDayKey(now);
    const yesterdayKey = getVnDayKey(new Date(now.getTime() - 24 * 60 * 60 * 1000));
    const currentWeekKey = getVnWeekMondayKey(now);
    const currentMonthKey = getVnMonthKey(now);
    const currentYearKey = String(vnNow.getUTCFullYear());

    const summary = {
      today: { revenue: 0, orderCount: 0 },
      yesterday: { revenue: 0, orderCount: 0 },
      thisWeek: { revenue: 0, orderCount: 0 },
      thisMonth: { revenue: 0, orderCount: 0 },
      thisYear: { revenue: 0, orderCount: 0 },
      allTime: { revenue: 0, orderCount: 0 },
      pendingPaymentAmount: 0,
      pendingPaymentOrders: 0,
      cancelledOrders: cancelledCount,
    };

    const dailyMap = new Map<string, { revenue: number; orderCount: number }>();
    const weeklyMap = new Map<string, { revenue: number; orderCount: number }>();
    const monthlyMap = new Map<string, { revenue: number; orderCount: number }>();
    const yearlyMap = new Map<string, { revenue: number; orderCount: number }>();
    const methodBreakdown = {
      COD: { revenue: 0, orderCount: 0 },
      ONLINE: { revenue: 0, orderCount: 0 },
    };
    const productStatsMap = new Map<
      string,
      { productId: string; name: string; slug: string; brand: string; quantitySold: number; revenue: number }
    >();

    // Ghi nhận đơn chưa thu tiền (để chủ shop đối chiếu thêm)
    for (const order of orders) {
      if (order.payment?.status !== "PAID") {
        summary.pendingPaymentAmount += Number(order.totalAmount);
        summary.pendingPaymentOrders += 1;
      }
    }

    const customRange = {
      from: options.from || null,
      to: options.to || null,
      revenue: 0,
      orderCount: 0,
    };

    for (const order of qualifyingOrders) {
      const amount = Number(order.totalAmount);
      const revDate = getOrderRevenueDate(order);
      const dayKey = getVnDayKey(revDate);
      const weekKey = getVnWeekMondayKey(revDate);
      const monthKey = getVnMonthKey(revDate);
      const yearKey = String(toVnDate(revDate).getUTCFullYear());

      summary.allTime.revenue += amount;
      summary.allTime.orderCount += 1;

      if (dayKey === todayKey) {
        summary.today.revenue += amount;
        summary.today.orderCount += 1;
      }
      if (dayKey === yesterdayKey) {
        summary.yesterday.revenue += amount;
        summary.yesterday.orderCount += 1;
      }
      if (weekKey === currentWeekKey) {
        summary.thisWeek.revenue += amount;
        summary.thisWeek.orderCount += 1;
      }
      if (monthKey === currentMonthKey) {
        summary.thisMonth.revenue += amount;
        summary.thisMonth.orderCount += 1;
      }
      if (yearKey === currentYearKey) {
        summary.thisYear.revenue += amount;
        summary.thisYear.orderCount += 1;
      }

      if (
        (!customRange.from || dayKey >= customRange.from) &&
        (!customRange.to || dayKey <= customRange.to)
      ) {
        customRange.revenue += amount;
        customRange.orderCount += 1;
      }

      const addToBucket = (
        map: Map<string, { revenue: number; orderCount: number }>,
        key: string
      ) => {
        const cur = map.get(key) || { revenue: 0, orderCount: 0 };
        cur.revenue += amount;
        cur.orderCount += 1;
        map.set(key, cur);
      };

      addToBucket(dailyMap, dayKey);
      addToBucket(weeklyMap, weekKey);
      addToBucket(monthlyMap, monthKey);
      addToBucket(yearlyMap, yearKey);

      if (order.payment?.method === "COD") {
        methodBreakdown.COD.revenue += amount;
        methodBreakdown.COD.orderCount += 1;
      } else {
        methodBreakdown.ONLINE.revenue += amount;
        methodBreakdown.ONLINE.orderCount += 1;
      }

      for (const item of order.items) {
        const existingProd = productStatsMap.get(item.productId) || {
          productId: item.productId,
          name: item.product.name,
          slug: item.product.slug,
          brand: item.product.brand,
          quantitySold: 0,
          revenue: 0,
        };
        existingProd.quantitySold += item.quantity;
        existingProd.revenue += Number(item.unitPrice) * item.quantity;
        productStatsMap.set(item.productId, existingProd);
      }
    }

    // 14 ngày gần nhất liên tục
    const dailySeries: RevenuePoint[] = [];
    for (let i = 13; i >= 0; i--) {
      const dt = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const key = getVnDayKey(dt);
      const stat = dailyMap.get(key) || { revenue: 0, orderCount: 0 };
      dailySeries.push({ key, label: formatDayLabel(key), ...stat });
    }

    // 12 tuần gần nhất liên tục
    const weeklySeries: RevenuePoint[] = [];
    for (let i = 11; i >= 0; i--) {
      const dt = new Date(now.getTime() - i * 7 * 24 * 60 * 60 * 1000);
      const key = getVnWeekMondayKey(dt);
      const stat = weeklyMap.get(key) || { revenue: 0, orderCount: 0 };
      weeklySeries.push({ key, label: `Tuần ${formatDayLabel(key)}`, ...stat });
    }

    // 12 tháng gần nhất liên tục
    const monthlySeries: RevenuePoint[] = [];
    for (let i = 11; i >= 0; i--) {
      const dt = new Date(
        Date.UTC(vnNow.getUTCFullYear(), vnNow.getUTCMonth() - i, 15)
      );
      const y = dt.getUTCFullYear();
      const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
      const key = `${y}-${m}`;
      const stat = monthlyMap.get(key) || { revenue: 0, orderCount: 0 };
      monthlySeries.push({ key, label: formatMonthLabel(key), ...stat });
    }

    // Theo từng năm
    const yearsSet = new Set<string>([currentYearKey, ...Array.from(yearlyMap.keys())]);
    const yearlySeries: RevenuePoint[] = Array.from(yearsSet)
      .sort()
      .map((yearKey) => {
        const stat = yearlyMap.get(yearKey) || { revenue: 0, orderCount: 0 };
        return { key: yearKey, label: `Năm ${yearKey}`, ...stat };
      });

    const topProducts = Array.from(productStatsMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);

    const recentOrders = qualifyingOrders.slice(0, 20).map((order) => ({
      id: order.id,
      orderNumber: order.orderNumber,
      recipientName: order.recipientName,
      status: order.status,
      paymentMethod: order.payment?.method || "COD",
      paymentStatus: order.payment?.status || "UNPAID",
      totalAmount: Number(order.totalAmount),
      createdAt: order.createdAt.toISOString(),
      paidAt: order.payment?.paidAt?.toISOString() || null,
    }));

    return {
      mode,
      summary,
      customRange,
      series: {
        daily: dailySeries,
        weekly: weeklySeries,
        monthly: monthlySeries,
        yearly: yearlySeries,
      },
      methodBreakdown,
      topProducts,
      recentOrders,
    };
  }
}

export const revenueService = new RevenueService();
