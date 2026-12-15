import ExcelJS from "exceljs";
import { NextRequest, NextResponse } from "next/server";
import { RevenueMode, revenueService } from "@/services/revenue.service";

function handleRevenueError(error: unknown, fallbackMessage: string) {
  const message = error instanceof Error ? error.message : "";
  if (message === "FORBIDDEN" || message === "ACCOUNT_DISABLED") {
    return NextResponse.json(
      { message: "Bạn không có quyền xem Thống kê doanh thu!" },
      { status: 403 }
    );
  }
  console.error("Lỗi RevenueController:", error);
  return NextResponse.json({ message: fallbackMessage }, { status: 500 });
}

export const RevenueController = {
  // GET /api/admin/revenue?adminId=...&mode=paid|all_valid&from=...&to=...
  getRevenueReport: async (req: NextRequest) => {
    try {
      const adminId = req.nextUrl.searchParams.get("adminId");
      if (!adminId) {
        return NextResponse.json(
          { message: "Vui lòng đăng nhập tài khoản quản trị!" },
          { status: 401 }
        );
      }

      const modeParam = req.nextUrl.searchParams.get("mode");
      const mode: RevenueMode = modeParam === "all_valid" ? "all_valid" : "paid";
      const from = req.nextUrl.searchParams.get("from") || undefined;
      const to = req.nextUrl.searchParams.get("to") || undefined;

      const report = await revenueService.getRevenueReport(adminId, { mode, from, to });
      return NextResponse.json({ report }, { status: 200 });
    } catch (error) {
      return handleRevenueError(error, "Không thể tải báo cáo doanh thu!");
    }
  },

  // GET /api/admin/revenue/export?adminId=...&mode=paid|all_valid
  exportRevenueExcel: async (req: NextRequest) => {
    try {
      const adminId = req.nextUrl.searchParams.get("adminId");
      if (!adminId) {
        return NextResponse.json(
          { message: "Vui lòng đăng nhập tài khoản quản trị!" },
          { status: 401 }
        );
      }

      const modeParam = req.nextUrl.searchParams.get("mode");
      const mode: RevenueMode = modeParam === "all_valid" ? "all_valid" : "paid";
      const report = await revenueService.getRevenueReport(adminId, { mode });

      const workbook = new ExcelJS.Workbook();
      const summarySheet = workbook.addWorksheet("TongQuanDoanhThu");
      summarySheet.columns = [
        { header: "Kỳ thống kê", key: "period", width: 32 },
        { header: "Số đơn hàng", key: "orderCount", width: 16 },
        { header: "Doanh thu (VNĐ)", key: "revenue", width: 22 },
      ];
      summarySheet.getRow(1).font = { bold: true };
      summarySheet.addRows([
        { period: "Hôm nay", ...report.summary.today },
        { period: "Hôm qua", ...report.summary.yesterday },
        { period: "Tuần này", ...report.summary.thisWeek },
        { period: "Tháng này", ...report.summary.thisMonth },
        { period: "Năm nay", ...report.summary.thisYear },
        { period: "Tổng từ đầu đến giờ", ...report.summary.allTime },
      ]);

      const monthlySheet = workbook.addWorksheet("TheoThang");
      monthlySheet.columns = [
        { header: "Tháng", key: "label", width: 18 },
        { header: "Số đơn", key: "orderCount", width: 14 },
        { header: "Doanh thu (VNĐ)", key: "revenue", width: 22 },
      ];
      monthlySheet.getRow(1).font = { bold: true };
      monthlySheet.addRows(report.series.monthly);

      const ordersSheet = workbook.addWorksheet("DonHangGanDay");
      ordersSheet.columns = [
        { header: "Mã đơn", key: "orderNumber", width: 24 },
        { header: "Người nhận", key: "recipientName", width: 24 },
        { header: "Phương thức", key: "paymentMethod", width: 16 },
        { header: "TT Thanh toán", key: "paymentStatus", width: 16 },
        { header: "TT Đơn hàng", key: "status", width: 16 },
        { header: "Tổng tiền (VNĐ)", key: "totalAmount", width: 20 },
      ];
      ordersSheet.getRow(1).font = { bold: true };
      ordersSheet.addRows(report.recentOrders);

      const buffer = await workbook.xlsx.writeBuffer();
      return new NextResponse(new Uint8Array(buffer), {
        status: 200,
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": 'attachment; filename="electrostore-bao-cao-doanh-thu.xlsx"',
          "Cache-Control": "no-store, max-age=0",
        },
      });
    } catch (error) {
      return handleRevenueError(error, "Không thể xuất báo cáo Excel doanh thu!");
    }
  },
};
