import { NextRequest, NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";

const EXT_TO_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

// GET /api/uploads/products/[filename] -> Trả file ảnh sản phẩm đã upload an toàn
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ filename: string }> }
) {
  try {
    const { filename } = await params;

    if (!/^[a-zA-Z0-9_-]+\.(jpg|png|webp)$/.test(filename)) {
      return NextResponse.json({ message: "Tên file không hợp lệ" }, { status: 400 });
    }

    const ext = filename.split(".").pop() || "";
    const contentType = EXT_TO_MIME[ext];
    if (!contentType) {
      return NextResponse.json({ message: "Định dạng không hỗ trợ" }, { status: 400 });
    }

    const filePath = path.join(process.cwd(), "uploads", "products", filename);
    const fileBuffer = await readFile(filePath);

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch {
    return NextResponse.json({ message: "Không tìm thấy ảnh sản phẩm" }, { status: 404 });
  }
}
