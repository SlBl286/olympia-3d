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
          serverTime: Date.now(),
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
            gameState: row.game_state
              ? typeof row.game_state === "string"
                ? JSON.parse(row.game_state)
                : row.game_state
              : { phase: "WAITING", questionIndex: 0 },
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
          serverTime: Date.now(),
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

    // Auto clean up empty or abandoned rooms (khi không còn ai trong phòng hoặc phòng quá 3 tiếng)
    try {
      await query(`
        DELETE FROM live_rooms 
        WHERE (jsonb_array_length(CASE WHEN jsonb_typeof(players) = 'array' THEN players ELSE '[]'::jsonb END) = 0)
           OR created_at < NOW() - INTERVAL '3 hours'
      `);
    } catch {}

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
    const { action } = body;

    // Handle beacon LEAVE or CLOSE_ROOM sent via navigator.sendBeacon (which is always POST)
    if (action === "LEAVE" || action === "CLOSE_ROOM") {
      const { roomId, playerId } = body;
      if (roomId) {
        if (action === "CLOSE_ROOM") {
          // Chủ phòng rời -> Huỷ phòng
          await query("DELETE FROM live_rooms WHERE id = $1", [roomId]);
          return NextResponse.json({ success: true, action: "CLOSE_ROOM", deleted: true });
        }
        const roomRes = await query("SELECT players FROM live_rooms WHERE id = $1", [roomId]);
        if (roomRes.rowCount && roomRes.rowCount > 0) {
          let players = typeof roomRes.rows[0].players === "string" 
            ? JSON.parse(roomRes.rows[0].players) 
            : roomRes.rows[0].players;
          if (playerId) {
            players = players.filter((p: any) => p.id !== playerId);
          }
          const humanPlayers = players.filter((p: any) => !String(p.id).startsWith("bot-"));
          if (humanPlayers.length === 0) {
            // Không còn ai trong phòng -> Phòng tự huỷ ngay lập tức!
            await query("DELETE FROM live_rooms WHERE id = $1", [roomId]);
            return NextResponse.json({ success: true, action: "LEAVE", deleted: true, players: [] });
          } else {
            await query("UPDATE live_rooms SET players = $1 WHERE id = $2", [
              JSON.stringify(players),
              roomId,
            ]);
            return NextResponse.json({ success: true, action: "LEAVE", deleted: false, players });
          }
        }
      }
      return NextResponse.json({ success: true, action });
    }

    const {
      quizId,
      hostId,
      hostName = "Chủ phòng",
      hostAvatar,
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
        avatar: hostAvatar || "👑",
        score: 0,
        podiumIndex: 0,
        color: "#F59E0B",
        isHost: true,
      },
    ];

    await query(
      `INSERT INTO live_rooms (id, code, quiz_id, host_id, host_name, title, topic, format, is_public, status, players, game_state, questions, cnv_data)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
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
        JSON.stringify({ phase: "WAITING", questionIndex: 0, answers: {} }),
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
    let gameState = room.game_state
      ? typeof room.game_state === "string"
        ? JSON.parse(room.game_state)
        : room.game_state
      : { phase: "WAITING", questionIndex: 0, answers: {} };
    const questions = typeof room.questions === "string" ? JSON.parse(room.questions) : room.questions;

    // 1. HOST STARTS GAME (Synchronized Countdown for all players)
    if (action === "START_GAME" || action === "STARTING") {
      const initialGameState = {
        phase: "COUNTDOWN",
        phaseStartTime: Date.now(),
        phaseDuration: 3,
        questionIndex: 0,
        answers: {},
        isPaused: false,
      };
      // Reset player scores at beginning of match
      players = players.map((p: any) => ({
        ...p,
        score: 0,
        correctCount: 0,
        lastRoundPoints: 0,
      }));
      await query(
        "UPDATE live_rooms SET status = 'STARTING', game_state = $1, players = $2 WHERE id = $3",
        [JSON.stringify(initialGameState), JSON.stringify(players), roomId]
      );
      return NextResponse.json({
        success: true,
        serverTime: Date.now(),
        action: "START_GAME",
        status: "STARTING",
        gameState: initialGameState,
        players,
      });
    }

    // 1.1 PAUSE GAME (Host only)
    if (action === "PAUSE_GAME") {
      if (!gameState.isPaused) {
        const elapsed = Math.floor((Date.now() - (gameState.phaseStartTime || Date.now())) / 1000);
        const remaining = Math.max(0, (gameState.phaseDuration || 20) - elapsed);
        gameState.isPaused = true;
        gameState.pausedRemaining = remaining;
        await query("UPDATE live_rooms SET game_state = $1 WHERE id = $2", [
          JSON.stringify(gameState),
          roomId,
        ]);
      }
      return NextResponse.json({
        success: true,
        serverTime: Date.now(),
        action: "PAUSE_GAME",
        gameState,
        players,
      });
    }

    // 1.2 RESUME GAME (Host only)
    if (action === "RESUME_GAME") {
      if (gameState.isPaused) {
        const remaining = gameState.pausedRemaining ?? gameState.phaseDuration ?? 20;
        gameState.isPaused = false;
        gameState.phaseStartTime = Date.now();
        gameState.phaseDuration = Math.max(1, remaining);
        delete gameState.pausedRemaining;
        await query("UPDATE live_rooms SET game_state = $1 WHERE id = $2", [
          JSON.stringify(gameState),
          roomId,
        ]);
      }
      return NextResponse.json({
        success: true,
        serverTime: Date.now(),
        action: "RESUME_GAME",
        gameState,
        players,
      });
    }

    // 1.3 SKIP / FAST FORWARD CURRENT QUESTION (Host only)
    if (action === "SKIP_QUESTION") {
      const currentPhase = gameState.phase;
      const currentQIdx = gameState.questionIndex || 0;
      const totalQ = Array.isArray(questions) ? questions.length : 10;
      let nextGameState = { ...gameState, isPaused: false };
      delete nextGameState.pausedRemaining;

      if (currentPhase === "QUESTION") {
        // Skip question to answer reveal
        const currentQData = questions[currentQIdx];
        let revealDuration = 8;
        if (
          currentQData?.explanationYoutubeStart !== undefined &&
          currentQData?.explanationYoutubeEnd !== undefined
        ) {
          const clipLen = currentQData.explanationYoutubeEnd - currentQData.explanationYoutubeStart;
          revealDuration = Math.max(8, Math.min(30, clipLen + 2));
        } else if (currentQData?.explanationYoutubeUrl) {
          revealDuration = 15;
        } else if (currentQData?.explanationImageUrl || currentQData?.explanation) {
          revealDuration = 10;
        }

        nextGameState = {
          ...nextGameState,
          phase: "ANSWER_REVEAL",
          phaseStartTime: Date.now(),
          phaseDuration: revealDuration,
        };
      } else if (currentPhase === "ANSWER_REVEAL") {
        // Skip answer reveal to round leaderboard
        nextGameState = {
          ...nextGameState,
          phase: "ROUND_LEADERBOARD",
          phaseStartTime: Date.now(),
          phaseDuration: 7,
        };
      } else if (currentPhase === "ROUND_LEADERBOARD" || currentPhase === "COUNTDOWN") {
        if (currentQIdx + 1 >= totalQ) {
          nextGameState = {
            ...nextGameState,
            phase: "FINISHED",
            phaseStartTime: Date.now(),
            phaseDuration: 0,
          };
          await query(
            "UPDATE live_rooms SET status = 'FINISHED', game_state = $1 WHERE id = $2",
            [JSON.stringify(nextGameState), roomId]
          );
          return NextResponse.json({
            success: true,
            serverTime: Date.now(),
            action: "SKIP_QUESTION",
            status: "FINISHED",
            gameState: nextGameState,
            players,
          });
        } else {
          const nextQIdx = currentQIdx + 1;
          const nextLimit = questions[nextQIdx]?.timeLimit || 20;
          nextGameState = {
            phase: "QUESTION",
            phaseStartTime: Date.now(),
            phaseDuration: nextLimit,
            questionIndex: nextQIdx,
            answers: {},
            isPaused: false,
          };
          players = players.map((p: any) => ({
            ...p,
            lastRoundPoints: 0,
          }));
        }
      }

      await query("UPDATE live_rooms SET game_state = $1, players = $2, status = 'PLAYING' WHERE id = $3", [
        JSON.stringify(nextGameState),
        JSON.stringify(players),
        roomId,
      ]);

      return NextResponse.json({
        success: true,
        serverTime: Date.now(),
        action: "SKIP_QUESTION",
        status: "PLAYING",
        gameState: nextGameState,
        players,
      });
    }

    // 2. ADVANCE TO NEXT PHASE (QUESTION -> ANSWER REVEAL -> ROUND LEADERBOARD -> NEXT QUESTION)
    if (action === "NEXT_PHASE" || action === "START") {
      const currentPhase = gameState.phase;
      const currentQIdx = gameState.questionIndex || 0;
      const totalQ = Array.isArray(questions) ? questions.length : 10;
      const currentQTime = questions[currentQIdx]?.timeLimit || 20;

      // Anti-skip guard: prevent duplicate network calls within 1.2s from skipping through phases
      const phaseElapsed = Date.now() - (gameState.phaseStartTime || 0);
      if (action !== "START" && phaseElapsed < 1200) {
        return NextResponse.json({
          success: true,
          serverTime: Date.now(),
          action: "NEXT_PHASE_IGNORED_TOO_FAST",
          gameState,
          players,
        });
      }

      let nextGameState = { ...gameState, isPaused: false };
      delete nextGameState.pausedRemaining;

      if (currentPhase === "COUNTDOWN" || action === "START") {
        // Move to Question 0
        nextGameState = {
          phase: "QUESTION",
          phaseStartTime: Date.now(),
          phaseDuration: currentQTime,
          questionIndex: 0,
          answers: {},
          isPaused: false,
        };
      } else if (currentPhase === "QUESTION") {
        // Step 1: Move to Answer Reveal where correct answer, right/wrong contestants & explanation media are shown!
        const currentQData = questions[currentQIdx];
        let revealDuration = 8;
        if (
          currentQData?.explanationYoutubeStart !== undefined &&
          currentQData?.explanationYoutubeEnd !== undefined
        ) {
          const clipLen = currentQData.explanationYoutubeEnd - currentQData.explanationYoutubeStart;
          revealDuration = Math.max(8, Math.min(30, clipLen + 2));
        } else if (currentQData?.explanationYoutubeUrl) {
          revealDuration = 15;
        } else if (currentQData?.explanationImageUrl || currentQData?.explanation) {
          revealDuration = 10;
        }

        nextGameState = {
          ...gameState,
          phase: "ANSWER_REVEAL",
          phaseStartTime: Date.now(),
          phaseDuration: revealDuration,
          isPaused: false,
        };
      } else if (currentPhase === "ANSWER_REVEAL") {
        // Step 2: Move to Round Leaderboard (7s) where ranking pills & delta points are shown!
        nextGameState = {
          ...gameState,
          phase: "ROUND_LEADERBOARD",
          phaseStartTime: Date.now(),
          phaseDuration: 7,
          isPaused: false,
        };
      } else if (currentPhase === "ROUND_LEADERBOARD") {
        if (currentQIdx + 1 >= totalQ) {
          // All questions finished -> Show final championship
          nextGameState = {
            ...gameState,
            phase: "FINISHED",
            phaseStartTime: Date.now(),
            phaseDuration: 0,
            isPaused: false,
          };
          await query(
            "UPDATE live_rooms SET status = 'FINISHED', game_state = $1 WHERE id = $2",
            [JSON.stringify(nextGameState), roomId]
          );
          return NextResponse.json({
            success: true,
            serverTime: Date.now(),
            action: "NEXT_PHASE",
            status: "FINISHED",
            gameState: nextGameState,
            players,
          });
        } else {
          // Step 3: Advance to next question together!
          const nextQIdx = currentQIdx + 1;
          const nextLimit = questions[nextQIdx]?.timeLimit || 20;
          nextGameState = {
            phase: "QUESTION",
            phaseStartTime: Date.now(),
            phaseDuration: nextLimit,
            questionIndex: nextQIdx,
            answers: {},
            isPaused: false,
          };
          players = players.map((p: any) => ({
            ...p,
            lastRoundPoints: 0,
          }));
        }
      }

      await query(
        "UPDATE live_rooms SET game_state = $1, players = $2, status = 'PLAYING' WHERE id = $3",
        [JSON.stringify(nextGameState), JSON.stringify(players), roomId]
      );

      return NextResponse.json({
        success: true,
        serverTime: Date.now(),
        action: "NEXT_PHASE",
        status: "PLAYING",
        gameState: nextGameState,
        players,
      });
    }

    // 3. SUBMIT PLAYER ANSWER (Real-time scoring & sync)
    if (action === "SUBMIT_ANSWER") {
      const { playerId, playerName, answer, isCorrect, points = 0, timeTaken = 0 } = body;
      if (!gameState.answers) gameState.answers = {};

      const key = playerId || playerName || "unknown";
      if (!gameState.answers[key]) {
        gameState.answers[key] = {
          answer,
          isCorrect,
          points,
          timeTaken,
          submittedAt: Date.now(),
        };

        const pIdx = players.findIndex((p: any) => p.id === playerId || (playerName && p.name === playerName));
        if (pIdx !== -1) {
          if (isCorrect && points > 0) {
            players[pIdx].score = (players[pIdx].score || 0) + points;
            players[pIdx].correctCount = (players[pIdx].correctCount || 0) + 1;
            players[pIdx].lastRoundPoints = points;
          } else {
            players[pIdx].lastRoundPoints = 0;
          }
        }

        await query(
          "UPDATE live_rooms SET game_state = $1, players = $2 WHERE id = $3",
          [JSON.stringify(gameState), JSON.stringify(players), roomId]
        );
      }

      return NextResponse.json({
        success: true,
        serverTime: Date.now(),
        action: "SUBMIT_ANSWER",
        gameState,
        players,
      });
    }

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


    if (action === "UPDATE_PLAYER") {
      const { playerId, name, avatar } = body;
      if (playerId) {
        const pIdx = players.findIndex((p: any) => p.id === playerId);
        if (pIdx !== -1) {
          if (name && typeof name === "string") players[pIdx].name = name.trim();
          if (avatar && typeof avatar === "string") players[pIdx].avatar = avatar;
          await query("UPDATE live_rooms SET players = $1 WHERE id = $2", [
            JSON.stringify(players),
            roomId,
          ]);

          // Persist avatar to users table if playerId corresponds to an authenticated user
          if (avatar && typeof avatar === "string") {
            try {
              await query("UPDATE users SET avatar = $1 WHERE id = $2", [avatar, playerId]);
            } catch {}
          }
        }
      }
      return NextResponse.json({ success: true, action: "UPDATE_PLAYER", players });
    }

    if (action === "LEAVE") {
      const { playerId } = body;
      if (playerId) {
        players = players.filter((p: any) => p.id !== playerId);
      }
      // Lọc danh sách người chơi thật (loại trừ bot)
      const humanPlayers = players.filter((p: any) => !String(p.id).startsWith("bot-"));

      // KHI KHÔNG CÒN AI TRONG PHÒNG -> PHÒNG TỰ HUỶ NGAY LẬP TỨC!
      if (humanPlayers.length === 0) {
        await query("DELETE FROM live_rooms WHERE id = $1", [roomId]);
        return NextResponse.json({
          success: true,
          action: "LEAVE",
          deleted: true,
          message: "Phòng đã tự huỷ do không còn người chơi!",
          players: [],
        });
      } else {
        await query("UPDATE live_rooms SET players = $1 WHERE id = $2", [
          JSON.stringify(players),
          roomId,
        ]);
        return NextResponse.json({ success: true, action: "LEAVE", deleted: false, players });
      }
    }

    if (action === "CLOSE_ROOM") {
      // Chủ phòng đóng hoặc rời phòng -> Tự huỷ phòng khỏi CSDL
      await query("DELETE FROM live_rooms WHERE id = $1", [roomId]);
      return NextResponse.json({
        success: true,
        action: "CLOSE_ROOM",
        deleted: true,
        status: "FINISHED",
      });
    }

    if (action === "UPDATE_SCORE") {
      const { playerId, score, accuracy, highestStreak } = body;
      if (playerId) {
        const pIdx = players.findIndex((p: any) => p.id === playerId);
        if (pIdx !== -1) {
          players[pIdx].score = score ?? players[pIdx].score;
          if (accuracy !== undefined) players[pIdx].accuracy = accuracy;
          if (highestStreak !== undefined) players[pIdx].highestStreak = highestStreak;
          await query("UPDATE live_rooms SET players = $1 WHERE id = $2", [
            JSON.stringify(players),
            roomId,
          ]);
        }
      }
      return NextResponse.json({ success: true, action: "UPDATE_SCORE", players });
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

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ success: false, message: "Thiếu id phòng!" }, { status: 400 });
    }
    await query("DELETE FROM live_rooms WHERE id = $1", [id]);
    return NextResponse.json({ success: true, message: "Đã xoá phòng thi thành công!" });
  } catch (error: any) {
    console.error("DELETE Room Error:", error);
    return NextResponse.json(
      { success: false, message: error?.message || "Lỗi khi xoá phòng" },
      { status: 500 }
    );
  }
}

