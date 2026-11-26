import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { DEFAULT_ROOMS } from "@/data/defaultRooms";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const userId = searchParams.get("userId");
    const filter = searchParams.get("filter"); // "all" | "public" | "my"

    if (id) {
      const single = await query("SELECT * FROM quizzes WHERE id = $1", [id]);
      if (single.rowCount && single.rowCount > 0) {
        const row = single.rows[0];
        return NextResponse.json({
          success: true,
          data: {
            id: row.id,
            userId: row.user_id,
            title: row.title,
            topic: row.topic,
            format: row.format,
            difficulty: row.difficulty,
            timePerQuestion: row.time_per_question,
            isPublic: row.is_public,
            questions: typeof row.questions === "string" ? JSON.parse(row.questions) : row.questions,
            cnvData: row.cnv_data
              ? typeof row.cnv_data === "string"
                ? JSON.parse(row.cnv_data)
                : row.cnv_data
              : undefined,
            createdAt: row.created_at,
          },
        });
      }
      return NextResponse.json(
        { success: false, message: "Không tìm thấy bộ câu hỏi!" },
        { status: 404 }
      );
    }

    let sql = "SELECT * FROM quizzes";
    const params: any[] = [];

    if (filter === "my" && userId) {
      sql += " WHERE user_id = $1";
      params.push(userId);
    } else if (filter === "public" || !userId) {
      sql += " WHERE is_public = true";
    } else if (userId) {
      // User can see public quizzes + their own private quizzes
      sql += " WHERE is_public = true OR user_id = $1";
      params.push(userId);
    }

    sql += " ORDER BY created_at DESC LIMIT 50";

    const res = await query(sql, params);

    // If database is empty, return default seeded quizzes as public
    let quizzes = res.rows.map((row) => ({
      id: row.id,
      userId: row.user_id,
      title: row.title,
      topic: row.topic,
      format: row.format,
      difficulty: row.difficulty,
      timePerQuestion: row.time_per_question,
      isPublic: row.is_public,
      questions: typeof row.questions === "string" ? JSON.parse(row.questions) : row.questions,
      cnvData: row.cnv_data
        ? typeof row.cnv_data === "string"
          ? JSON.parse(row.cnv_data)
          : row.cnv_data
        : undefined,
      createdAt: row.created_at,
    }));

    if (quizzes.length === 0 && (!filter || filter !== "my")) {
      // Seed default rooms into database so they persist
      for (const dr of DEFAULT_ROOMS) {
        await query(
          `INSERT INTO quizzes (id, title, topic, format, difficulty, time_per_question, is_public, questions, cnv_data)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           ON CONFLICT (id) DO NOTHING`,
          [
            dr.id,
            dr.title,
            dr.topic,
            dr.format,
            dr.difficulty || "Trung bình",
            dr.timePerQuestion || 20,
            true,
            JSON.stringify(dr.questions),
            dr.cnvData ? JSON.stringify(dr.cnvData) : null,
          ]
        );
      }

      // Re-fetch
      const seeded = await query(sql, params);
      quizzes = seeded.rows.map((row) => ({
        id: row.id,
        userId: row.user_id,
        title: row.title,
        topic: row.topic,
        format: row.format,
        difficulty: row.difficulty,
        timePerQuestion: row.time_per_question,
        isPublic: row.is_public,
        questions: typeof row.questions === "string" ? JSON.parse(row.questions) : row.questions,
        cnvData: row.cnv_data
          ? typeof row.cnv_data === "string"
            ? JSON.parse(row.cnv_data)
            : row.cnv_data
          : undefined,
        createdAt: row.created_at,
      }));
    }

    return NextResponse.json({ success: true, data: quizzes });
  } catch (error: any) {
    console.error("GET Quizzes Error:", error);
    return NextResponse.json(
      { success: false, message: error?.message || "Lỗi khi lấy danh sách bộ đề" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      title,
      topic,
      format = "STANDARD",
      difficulty = "Trung bình",
      timePerQuestion = 20,
      isPublic = true,
      questions,
      cnvData,
      userId,
    } = body;

    if (!title || !topic || !questions || !Array.isArray(questions) || questions.length === 0) {
      return NextResponse.json(
        { success: false, message: "Vui lòng nhập đầy đủ tiêu đề, chủ đề và danh sách câu hỏi!" },
        { status: 400 }
      );
    }

    // Rule: Creating / saving a quiz STRICTLY REQUIRES login!
    if (!userId) {
      return NextResponse.json(
        {
          success: false,
          requireLogin: true,
          message: "Bạn cần đăng nhập tài khoản để tạo và lưu bộ câu hỏi vào hệ thống!",
        },
        { status: 401 }
      );
    }

    const quizId = `quiz-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    await query(
      `INSERT INTO quizzes (id, user_id, title, topic, format, difficulty, time_per_question, is_public, questions, cnv_data)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        quizId,
        userId || null,
        title.trim(),
        topic.trim(),
        format,
        difficulty,
        timePerQuestion,
        isPublic,
        JSON.stringify(questions),
        cnvData ? JSON.stringify(cnvData) : null,
      ]
    );

    return NextResponse.json({
      success: true,
      message: isPublic
        ? "Đã tạo bộ đề Công khai (Public) thành công!"
        : "Đã lưu bộ đề Riêng tư (Private) vào tài khoản của bạn!",
      quizId,
    });
  } catch (error: any) {
    console.error("POST Quiz Error:", error);
    return NextResponse.json(
      { success: false, message: error?.message || "Lỗi khi lưu bộ đề" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const {
      id,
      userId,
      title,
      topic,
      format = "STANDARD",
      difficulty = "Trung bình",
      timePerQuestion = 20,
      isPublic = true,
      questions,
      cnvData,
    } = body;

    if (!id || !title || !topic || !questions || !Array.isArray(questions) || questions.length === 0) {
      return NextResponse.json(
        { success: false, message: "Vui lòng nhập đầy đủ tiêu đề, chủ đề và danh sách câu hỏi!" },
        { status: 400 }
      );
    }

    // Update quiz in PostgreSQL
    const res = await query(
      `UPDATE quizzes
       SET title = $1, topic = $2, format = $3, difficulty = $4, time_per_question = $5, is_public = $6, questions = $7, cnv_data = $8
       WHERE id = $9
       RETURNING *`,
      [
        title.trim(),
        topic.trim(),
        format,
        difficulty,
        timePerQuestion,
        isPublic,
        JSON.stringify(questions),
        cnvData ? JSON.stringify(cnvData) : null,
        id,
      ]
    );

    if (res.rowCount === 0) {
      // If quiz didn't exist in quizzes table (e.g. was a mock or legacy), insert it
      await query(
        `INSERT INTO quizzes (id, user_id, title, topic, format, difficulty, time_per_question, is_public, questions, cnv_data)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         ON CONFLICT (id) DO UPDATE
         SET title = EXCLUDED.title, topic = EXCLUDED.topic, format = EXCLUDED.format, difficulty = EXCLUDED.difficulty, time_per_question = EXCLUDED.time_per_question, is_public = EXCLUDED.is_public, questions = EXCLUDED.questions, cnv_data = EXCLUDED.cnv_data`,
        [
          id,
          userId || null,
          title.trim(),
          topic.trim(),
          format,
          difficulty,
          timePerQuestion,
          isPublic,
          JSON.stringify(questions),
          cnvData ? JSON.stringify(cnvData) : null,
        ]
      );
    }

    return NextResponse.json({
      success: true,
      message: "Đã cập nhật bộ câu hỏi thành công!",
      quizId: id,
    });
  } catch (error: any) {
    console.error("PUT Quiz Error:", error);
    return NextResponse.json(
      { success: false, message: error?.message || "Lỗi khi cập nhật bộ đề" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ success: false, message: "Thiếu id bộ đề!" }, { status: 400 });
    }
    await query("DELETE FROM quizzes WHERE id = $1", [id]);
    return NextResponse.json({ success: true, message: "Đã xóa bộ câu hỏi thành công!" });
  } catch (error: any) {
    console.error("DELETE Quiz Error:", error);
    return NextResponse.json(
      { success: false, message: error?.message || "Lỗi khi xóa bộ đề" },
      { status: 500 }
    );
  }
}

