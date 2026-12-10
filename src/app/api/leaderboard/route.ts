import { NextResponse } from "next/server";
import { query } from "@/lib/db";

async function ensureLeaderboardColumns() {
  try {
    await query("ALTER TABLE leaderboard ADD COLUMN IF NOT EXISTS correct_count INTEGER DEFAULT 0");
    await query("ALTER TABLE leaderboard ADD COLUMN IF NOT EXISTS total_questions INTEGER DEFAULT 0");
  } catch {}
}

export async function GET(request: Request) {
  try {
    await ensureLeaderboardColumns();
    const { searchParams } = new URL(request.url);
    const format = searchParams.get("format"); // ALL, STANDARD, OLYMPIA

    let sql = `
      SELECT id, user_id, username, room_id, room_title, format, score, accuracy, highest_streak, correct_count, total_questions, created_at
      FROM leaderboard
    `;
    const params: any[] = [];

    if (format && format !== "ALL") {
      sql += " WHERE format = $1";
      params.push(format);
    }

    sql += " ORDER BY score DESC, created_at DESC LIMIT 50";

    const res = await query(sql, params);

    return NextResponse.json({
      success: true,
      data: res.rows,
    });
  } catch (error: any) {
    console.error("Leaderboard GET Error:", error);
    return NextResponse.json(
      { success: false, message: error?.message || "Lỗi khi lấy dữ liệu bảng xếp hạng" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    await ensureLeaderboardColumns();
    const body = await request.json();
    const { userId, username, roomId, roomTitle, format, score, accuracy, highestStreak, correctCount, totalQuestions } = body;

    // Rule: Không login thì vẫn tự đặt tên được nhưng KHÔNG LƯU
    if (!userId || userId.startsWith("guest-")) {
      return NextResponse.json({
        success: true,
        saved: false,
        message:
          "Bạn đang tham gia với tư cách Khách. Tên hiển thị của bạn có hiệu lực trong trận đấu nhưng không được lưu vào Bảng Xếp Hạng máy chủ. Hãy đăng nhập để lưu thành tích!",
      });
    }

    // Check user exists
    const userCheck = await query("SELECT id, username FROM users WHERE id = $1", [userId]);
    if (userCheck.rowCount === 0) {
      return NextResponse.json(
        { success: false, saved: false, message: "Tài khoản không tồn tại trên hệ thống!" },
        { status: 404 }
      );
    }

    const playerName = username?.trim() || userCheck.rows[0].username;
    const entryId = `lb-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    await query(
      `INSERT INTO leaderboard (id, user_id, username, room_id, room_title, format, score, accuracy, highest_streak, correct_count, total_questions)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        entryId,
        userId,
        playerName,
        roomId || "default-room",
        roomTitle || "Trắc nghiệm 2D",
        format || "STANDARD",
        score || 0,
        accuracy || 0,
        highestStreak || 0,
        correctCount || 0,
        totalQuestions || 0,
      ]
    );

    return NextResponse.json({
      success: true,
      saved: true,
      message: "🎉 Chúc mừng! Thành tích của bạn đã được lưu vào Bảng Xếp Hạng chính thức!",
      entryId,
    });
  } catch (error: any) {
    console.error("Leaderboard POST Error:", error);
    return NextResponse.json(
      { success: false, message: error?.message || "Lỗi khi lưu bảng xếp hạng" },
      { status: 500 }
    );
  }
}

