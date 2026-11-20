import { NextResponse } from "next/server";
import { generateQuizQuestionsWithAI, AIGenerateRequest } from "@/lib/deepseek";

export async function POST(request: Request) {
  try {
    const body: AIGenerateRequest = await request.json();

    const userPrompt = body.prompt?.trim() || body.userPrompt?.trim() || body.topic?.trim();
    if (!userPrompt) {
      return NextResponse.json(
        { success: false, message: "Vui lòng nhập câu prompt yêu cầu tạo đề!" },
        { status: 400 }
      );
    }

    body.prompt = userPrompt;
    if (!body.topic) body.topic = userPrompt;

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

