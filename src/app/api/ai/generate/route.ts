import { NextResponse } from "next/server";
import { generateQuizQuestionsWithAI, AIGenerateRequest } from "@/lib/deepseek";

export async function POST(request: Request) {
  try {
    const body: AIGenerateRequest = await request.json();

    if (!body.topic || !body.topic.trim()) {
      return NextResponse.json(
        { success: false, message: "Vui lòng nhập chủ đề câu hỏi!" },
        { status: 400 }
      );
    }

    const result = await generateQuizQuestionsWithAI(body);
    return NextResponse.json(result);
  } catch (error: any) {
    console.error("AI Generation error:", error);
    return NextResponse.json(
      {
        success: false,
        message: error?.message || "Lỗi trong quá trình tạo câu hỏi từ AI.",
      },
      { status: 500 }
    );
  }
}

