import { NextResponse } from "next/server";
import { searchYouTubeVideo } from "@/lib/youtube";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const query = body?.query;

    if (!query || typeof query !== "string" || !query.trim()) {
      return NextResponse.json(
        { success: false, message: "Vui lòng nhập tên bài hát hoặc từ khóa tìm kiếm!" },
        { status: 400 }
      );
    }

    const result = await searchYouTubeVideo(query);
    if (!result) {
      return NextResponse.json(
        { success: false, message: "Không tìm thấy video YouTube phù hợp." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || "Lỗi khi tìm kiếm video YouTube." },
      { status: 500 }
    );
  }
}
