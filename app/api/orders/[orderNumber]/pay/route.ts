import { NextResponse } from "next/server";

// Vô hiệu hóa endpoint xác nhận thanh toán trực tiếp — bắt buộc nạp biên lai & kiểm duyệt
export async function POST() {
  return NextResponse.json(
    { message: "Vui lòng nạp ảnh biên lai chuyển khoản để nhân viên kiểm tra xác nhận!" },
    { status: 410 }
  );
}
