import { NextResponse } from "next/server";
import { getOrCreateUserMcpToken, rotateUserMcpToken } from "@/lib/mcp-auth";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId")?.trim();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Bạn cần đăng nhập để lấy mã kết nối MCP!" },
        { status: 401 }
      );
    }

    const record = await getOrCreateUserMcpToken(userId);
    if (!record) {
      return NextResponse.json(
        { success: false, message: "Không tìm thấy tài khoản người dùng!" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: record,
    });
  } catch (error: any) {
    console.error("GET MCP Token Error:", error);
    return NextResponse.json(
      { success: false, message: error?.message || "Lỗi khi lấy mã MCP" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const userId = typeof body.userId === "string" ? body.userId.trim() : "";

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Thiếu thông tin tài khoản!" },
        { status: 401 }
      );
    }

    const record = await rotateUserMcpToken(userId);
    if (!record) {
      return NextResponse.json(
        { success: false, message: "Không tìm thấy tài khoản người dùng!" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Đã tạo mã MCP mới! Mã cũ đã bị vô hiệu hóa ngay lập tức.",
      data: record,
    });
  } catch (error: any) {
    console.error("POST Rotate MCP Token Error:", error);
    return NextResponse.json(
      { success: false, message: error?.message || "Lỗi khi tạo lại mã MCP" },
      { status: 500 }
    );
  }
}
