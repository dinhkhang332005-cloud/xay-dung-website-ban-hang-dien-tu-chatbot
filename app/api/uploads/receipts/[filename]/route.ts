import { NextRequest, NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";

const EXT_TO_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

// GET /api/uploads/receipts/[filename] -> Trả file ảnh biên lai an toàn
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ filename: string }> }
) {
  try {
    const { filename } = await params;

    // Chặn path traversal (chỉ cho phép tên file hợp lệ)
    if (!/^[a-zA-Z0-9_-]+\.(jpg|png|webp)$/.test(filename)) {
      return NextResponse.json({ message: "Tên file không hợp lệ" }, { status: 400 });
    }

    const ext = filename.split(".").pop() || "";
    const contentType = EXT_TO_MIME[ext];
    if (!contentType) {
      return NextResponse.json({ message: "Định dạng không hỗ trợ" }, { status: 400 });
    }

    const filePath = path.join(process.cwd(), "uploads", "receipts", filename);
    const fileBuffer = await readFile(filePath);

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json({ message: "Không tìm thấy ảnh biên lai" }, { status: 404 });
  }
}
