import { NextResponse } from "next/server";
import { DEFAULT_QUESTIONS } from "@/data/defaultQuestions";
import { Question } from "@/features/questions/types";

// In-memory / mocked store for questions
let questionsData: Question[] = [...DEFAULT_QUESTIONS];

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const round = searchParams.get("round");

  let filtered = questionsData;
  if (round) {
    filtered = questionsData.filter((q) => q.round === round);
  }

  return NextResponse.json({
    success: true,
    total: filtered.length,
    data: filtered,
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const newQuestion: Question = {
      id: `custom-q-${Date.now()}`,
      round: body.round || "KHOI_DONG",
      prompt: body.prompt,
      category: body.category || "Tổng hợp",
      options: body.options || [],
      correctAnswer: body.correctAnswer,
      timeLimit: body.timeLimit || 10,
      points: body.points || 10,
      explanation: body.explanation || "",
    };

    questionsData.unshift(newQuestion);

    return NextResponse.json({
      success: true,
      message: "Tạo câu hỏi thành công",
      data: newQuestion,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Lỗi dữ liệu câu hỏi không hợp lệ" },
      { status: 400 }
    );
  }
}

