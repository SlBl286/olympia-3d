import { NextResponse } from "next/server";
import { generateQuizQuestionsWithAI, AIGenerateRequest } from "@/lib/deepseek";
import { query } from "@/lib/db";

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

    // Fetch recent quiz answers & CNV keywords from DB so AI never repeats old sets
    try {
      const recentRes = await query(
        "SELECT questions, cnv_data FROM quizzes ORDER BY created_at DESC LIMIT 12"
      );
      const ansSet = new Set<string>();
      const kwSet = new Set<string>();

      for (const row of recentRes.rows || []) {
        const cnv = typeof row.cnv_data === "string" ? JSON.parse(row.cnv_data) : row.cnv_data;
        if (cnv?.mainKeyword) kwSet.add(String(cnv.mainKeyword).trim());

        const qs = typeof row.questions === "string" ? JSON.parse(row.questions) : row.questions;
        if (Array.isArray(qs)) {
          for (const q of qs) {
            if (q?.correctAnswer && String(q.correctAnswer).trim().length > 2) {
              ansSet.add(String(q.correctAnswer).trim());
            }
            if (ansSet.size >= 80) break;
          }
        }
      }

      if (ansSet.size > 0) body.excludeAnswers = Array.from(ansSet).slice(0, 80);
      if (kwSet.size > 0) body.excludeKeywords = Array.from(kwSet).slice(0, 15);
    } catch {
      // Ignore DB lookup errors; AI generation still proceeds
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

