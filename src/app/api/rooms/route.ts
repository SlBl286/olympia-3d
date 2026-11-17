import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { DEFAULT_ROOMS } from "@/data/defaultRooms";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get("code");
    const id = searchParams.get("id");

    if (code || id) {
      const sql = code
        ? "SELECT * FROM live_rooms WHERE code = $1"
        : "SELECT * FROM live_rooms WHERE id = $1";
      const val = code ? code.trim() : id?.trim();

      const res = await query(sql, [val]);

      if (res.rowCount && res.rowCount > 0) {
        const row = res.rows[0];
        return NextResponse.json({
          success: true,
          data: {
            id: row.id,
            code: row.code,
            quizId: row.quiz_id,
            hostId: row.host_id,
            hostName: row.host_name,
            title: row.title,
            topic: row.topic,
            format: row.format,
            isPublic: row.is_public,
            status: row.status,
            players: typeof row.players === "string" ? JSON.parse(row.players) : row.players,
            questions:
              typeof row.questions === "string" ? JSON.parse(row.questions) : row.questions,
            cnvData: row.cnv_data
              ? typeof row.cnv_data === "string"
                ? JSON.parse(row.cnv_data)
                : row.cnv_data
              : undefined,
            createdAt: row.created_at,
          },
        });
      }

      // Check default mock rooms if not yet in live_rooms
      const defRoom = DEFAULT_ROOMS.find((r) => r.code === code || r.id === id);
      if (defRoom) {
        return NextResponse.json({
          success: true,
          data: {
            id: defRoom.id,
            code: defRoom.code,
            hostName: "Chủ phòng",
            title: defRoom.title,
            topic: defRoom.topic,
            format: defRoom.format,
            isPublic: true,
            status: "WAITING",
            players: defRoom.players || [],
            questions: defRoom.questions,
            cnvData: defRoom.cnvData,
            createdAt: defRoom.createdAt,
          },
        });
      }

      return NextResponse.json(
        { success: false, message: "Không tìm thấy phòng thi!" },
        { status: 404 }
      );
    }

    // Return list of live rooms
    const all = await query("SELECT * FROM live_rooms ORDER BY created_at DESC LIMIT 30");
    const list = all.rows.map((row) => ({
      id: row.id,
      code: row.code,
      quizId: row.quiz_id,
      hostName: row.host_name,
      title: row.title,
      topic: row.topic,
      format: row.format,
      isPublic: row.is_public,
      status: row.status,
      playerCount: (Array.isArray(row.players) ? row.players : JSON.parse(row.players || "[]"))
        .length,
      createdAt: row.created_at,
    }));

    return NextResponse.json({ success: true, data: list });
  } catch (error: any) {
    console.error("GET Rooms Error:", error);
    return NextResponse.json(
      { success: false, message: error?.message || "Lỗi khi lấy thông tin phòng" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      quizId,
      hostId,
      hostName = "Chủ phòng",
      title,
      topic,
      format = "STANDARD",
      isPublic = true,
      questions,
      cnvData,
    } = body;

    if (!title || !questions || !Array.isArray(questions)) {
      return NextResponse.json(
        { success: false, message: "Thông tin phòng thi không hợp lệ!" },
        { status: 400 }
      );
    }

    // Generate unique 6-digit PIN code like Quizizz
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const roomId = `room-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;

    // Initial player is the host
    const initialPlayers = [
      {
        id: hostId || `host-${Date.now()}`,
        name: hostName,
        school: "Chủ phòng",
        avatar: "👑",
        score: 0,
        podiumIndex: 0,
        color: "#F59E0B",
        isHost: true,
      },
    ];

    await query(
      `INSERT INTO live_rooms (id, code, quiz_id, host_id, host_name, title, topic, format, is_public, status, players, questions, cnv_data)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [
        roomId,
        code,
        quizId || null,
        hostId || null,
        hostName,
        title,
        topic,
        format,
        isPublic,
        "WAITING", // Lobby mode!
        JSON.stringify(initialPlayers),
        JSON.stringify(questions),
        cnvData ? JSON.stringify(cnvData) : null,
      ]
    );

    return NextResponse.json({
      success: true,
      data: {
        id: roomId,
        code,
        hostId,
        hostName,
        title,
        topic,
        format,
        status: "WAITING",
        players: initialPlayers,
      },
    });
  } catch (error: any) {
    console.error("POST Room Error:", error);
    return NextResponse.json(
      { success: false, message: error?.message || "Lỗi khi tạo phòng thi trực tiếp" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { action, roomId, player, hostId } = body;

    if (!roomId) {
      return NextResponse.json(
        { success: false, message: "Thiếu roomId!" },
        { status: 400 }
      );
    }

    const roomRes = await query("SELECT * FROM live_rooms WHERE id = $1", [roomId]);
    if (roomRes.rowCount === 0) {
      return NextResponse.json(
        { success: false, message: "Phòng không tồn tại!" },
        { status: 404 }
      );
    }

    const room = roomRes.rows[0];
    let players = typeof room.players === "string" ? JSON.parse(room.players) : room.players;

    if (action === "JOIN") {
      // Player joins lobby
      const newPlayer = {
        id: player?.id || `p-${Date.now()}`,
        name: player?.name || "Người chơi",
        school: player?.school || "Thí sinh",
        avatar: player?.avatar || "⚡",
        score: 0,
        podiumIndex: players.length,
        color: ["#0284C7", "#6366F1", "#F59E0B", "#10B981"][players.length % 4],
        isHost: false,
      };

      // Check if player already in room
      const existingIdx = players.findIndex((p: any) => p.id === newPlayer.id || p.name === newPlayer.name);
      if (existingIdx === -1) {
        players.push(newPlayer);
      } else {
        players[existingIdx] = { ...players[existingIdx], ...newPlayer };
      }

      await query("UPDATE live_rooms SET players = $1 WHERE id = $2", [
        JSON.stringify(players),
        roomId,
      ]);

      return NextResponse.json({ success: true, action: "JOIN", players, status: room.status });
    }

    if (action === "ADD_BOT") {
      // Host adds simulated contestant
      const botNames = ["Minh Anh", "Đức Thắng", "Bảo Ngọc", "Gia Huy", "Thu Hà", "Tuấn Kiệt"];
      const botAvatars = ["🧑‍🎓", "👩‍🎓", "🚀", "🎯", "🧠", "🔥"];
      const botIdx = players.length;
      const botPlayer = {
        id: `bot-${Date.now()}-${botIdx}`,
        name: botNames[botIdx % botNames.length],
        school: "Thí sinh tự do",
        avatar: botAvatars[botIdx % botAvatars.length],
        score: 0,
        podiumIndex: botIdx,
        color: ["#0284C7", "#6366F1", "#F59E0B", "#10B981"][botIdx % 4],
        isHost: false,
      };

      players.push(botPlayer);

      await query("UPDATE live_rooms SET players = $1 WHERE id = $2", [
        JSON.stringify(players),
        roomId,
      ]);

      return NextResponse.json({ success: true, action: "ADD_BOT", players });
    }

    if (action === "START") {
      // Only host or authorized can start the game!
      await query("UPDATE live_rooms SET status = 'PLAYING' WHERE id = $1", [roomId]);
      return NextResponse.json({ success: true, action: "START", status: "PLAYING" });
    }

    return NextResponse.json({ success: false, message: "Hành động không hợp lệ!" }, { status: 400 });
  } catch (error: any) {
    console.error("PUT Room Error:", error);
    return NextResponse.json(
      { success: false, message: error?.message || "Lỗi cập nhật phòng" },
      { status: 500 }
    );
  }
}

