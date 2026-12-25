import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { DEFAULT_ROOMS } from "@/data/defaultRooms";
import { normalizeCnvAnswer, isVietnameseAnswerMatch, shuffleQuestionOptions, resolveVeDichQuestion, getKhoiDongTimeConfig, gradeQuestionAnswer } from "@/lib/utils";

const ROOM_EMPTY_TTL_MS = 5 * 60 * 1000; // 5 minutes
const PLAYER_REJOIN_TTL_MS = 5 * 60 * 1000; // 5 minutes

async function saveMatchToLeaderboard(room: any, players: any[], gameState: any, questions: any[]) {
  if (!room || !Array.isArray(players) || gameState?.leaderboardSaved) return;
  gameState.leaderboardSaved = true;

  try {
    await query("ALTER TABLE leaderboard ADD COLUMN IF NOT EXISTS correct_count INTEGER DEFAULT 0");
    await query("ALTER TABLE leaderboard ADD COLUMN IF NOT EXISTS total_questions INTEGER DEFAULT 0");
  } catch {}

  const candidatePlayers = players.filter((p: any) => {
    const pid = String(p?.id || "");
    return (
      pid.length > 0 &&
      !pid.startsWith("bot-") &&
      !pid.startsWith("guest-") &&
      !pid.startsWith("p-") &&
      !pid.startsWith("host-")
    );
  });

  if (candidatePlayers.length === 0) return;

  try {
    const candidateIds = candidatePlayers.map((p: any) => String(p.id));
    const userRes = await query("SELECT id, username FROM users WHERE id = ANY($1)", [candidateIds]);
    const verifiedUsers = new Map<string, string>();
    for (const u of userRes.rows || []) {
      verifiedUsers.set(String(u.id), String(u.username));
    }

    const totalQuestions = Array.isArray(questions) ? questions.length : 0;

    for (const p of candidatePlayers) {
      const pid = String(p.id);
      const dbUsername = verifiedUsers.get(pid);
      if (!dbUsername) continue;

      const correctCount = Math.max(0, Number(p.correctCount || 0));
      const accuracy = totalQuestions > 0 ? Math.min(100, Math.round((correctCount / totalQuestions) * 100)) : 0;
      const entryId = `lb-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

      await query(
        `INSERT INTO leaderboard (id, user_id, username, room_id, room_title, format, score, accuracy, highest_streak, correct_count, total_questions)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [
          entryId,
          pid,
          String(p.name || dbUsername).trim(),
          room.id || "default-room",
          room.title || "Trận đấu",
          room.format || "STANDARD",
          Number(p.score || 0),
          accuracy,
          Number(p.highestStreak || 0),
          correctCount,
          totalQuestions,
        ]
      );
    }
  } catch (err) {
    console.warn("Auto-save leaderboard failed:", err);
  }
}

function pruneExpiredLeftPlayers(gameState: any, now: number = Date.now()) {
  if (!gameState?.leftPlayers || typeof gameState.leftPlayers !== "object") return;
  for (const [pid, entry] of Object.entries<any>(gameState.leftPlayers)) {
    if (!entry || typeof entry.leftAt !== "number" || now - entry.leftAt > PLAYER_REJOIN_TTL_MS) {
      delete gameState.leftPlayers[pid];
    }
  }
}

async function handlePlayerLeave(roomId: string, playerId?: string) {
  const roomRes = await query("SELECT players, game_state, status FROM live_rooms WHERE id = $1", [roomId]);
  if (!roomRes.rowCount || roomRes.rowCount === 0) {
    return { found: false, deleted: false, players: [] };
  }

  const row = roomRes.rows[0];
  let players = typeof row.players === "string" ? JSON.parse(row.players) : row.players || [];
  const gameState = row.game_state
    ? typeof row.game_state === "string"
      ? JSON.parse(row.game_state)
      : row.game_state
    : { phase: "WAITING", questionIndex: 0, answers: {} };

  const now = Date.now();
  pruneExpiredLeftPlayers(gameState, now);

  if (playerId) {
    const leavingPlayer = players.find((p: any) => p.id === playerId);
    if (leavingPlayer && row.status !== "WAITING" && !String(leavingPlayer.id).startsWith("bot-")) {
      if (!gameState.leftPlayers || typeof gameState.leftPlayers !== "object") {
        gameState.leftPlayers = {};
      }
      gameState.leftPlayers[leavingPlayer.id] = {
        player: { ...leavingPlayer },
        leftAt: now,
      };
    }
    players = players.filter((p: any) => p.id !== playerId);
  }

  const humanPlayers = players.filter((p: any) => !String(p.id).startsWith("bot-"));
  if (humanPlayers.length === 0) {
    // Keep room alive for 5 minutes when empty so players can rejoin
    gameState.emptySince = gameState.emptySince || now;
  } else {
    delete gameState.emptySince;
  }

  await query("UPDATE live_rooms SET players = $1, game_state = $2 WHERE id = $3", [
    JSON.stringify(players),
    JSON.stringify(gameState),
    roomId,
  ]);

  return { found: true, deleted: false, players };
}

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
        const parsedState = row.game_state
          ? typeof row.game_state === "string"
            ? JSON.parse(row.game_state)
            : row.game_state
          : { phase: "WAITING", questionIndex: 0 };

        if (parsedState?.emptySince && Date.now() - Number(parsedState.emptySince) >= ROOM_EMPTY_TTL_MS) {
          await query("DELETE FROM live_rooms WHERE id = $1", [row.id]).catch(() => {});
          return NextResponse.json(
            { success: false, message: "Phòng thi đã đóng do không có người chơi trong 5 phút!" },
            { status: 404 }
          );
        }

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
            gameState: parsedState,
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

    // Auto clean up rooms empty for > 5 minutes or older than 3 hours
    try {
      const emptyCutoff = Date.now() - ROOM_EMPTY_TTL_MS;
      await query(
        `
        DELETE FROM live_rooms 
        WHERE (
          game_state->>'emptySince' IS NOT NULL
          AND (game_state->>'emptySince')::bigint < $1
        )
        OR (
          game_state->>'emptySince' IS NULL
          AND jsonb_array_length(CASE WHEN jsonb_typeof(players) = 'array' THEN players ELSE '[]'::jsonb END) = 0
          AND created_at < NOW() - INTERVAL '5 minutes'
        )
        OR created_at < NOW() - INTERVAL '3 hours'
        `,
        [emptyCutoff]
      );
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
        const leaveRes = await handlePlayerLeave(roomId, playerId);
        return NextResponse.json({
          success: true,
          action: "LEAVE",
          deleted: leaveRes.deleted,
          players: leaveRes.players,
        });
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
      veDichPerPlayer,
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

    const randomizedQuestions = shuffleQuestionOptions(questions);

    const resolvedVdPerPlayer = Math.max(1, Math.floor(Number(veDichPerPlayer) || 2));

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
        JSON.stringify({ phase: "WAITING", questionIndex: 0, answers: {}, veDichPerPlayer: resolvedVdPerPlayer }),
        JSON.stringify(randomizedQuestions),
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
      const vdPerPlayer = Math.max(1, Number(gameState?.veDichPerPlayer || 2));
      const initialGameState: any = {
        phase: "COUNTDOWN",
        phaseStartTime: Date.now(),
        phaseDuration: 3,
        questionIndex: 0,
        answers: {},
        isPaused: false,
        veDichPerPlayer: vdPerPlayer,
      };
      if (room.format === "OLYMPIA") {
        const firstKdQ = Array.isArray(questions)
          ? questions.find((q: any) => q.round === "KHOI_DONG")
          : null;
        const firstKdMainTime = Math.max(
          5,
          Number(firstKdQ?.timeLimit) || getKhoiDongTimeConfig(firstKdQ?.type).mainTime
        );
        initialGameState.olympia = {
          round: "KHOI_DONG",
          questionIndex: 0,
          subPhase: "ANNOUNCE",
          phaseStartTime: Date.now() + 3000,
          phaseDuration: 1.5,
          mainRemainingOnBuzz: firstKdMainTime,
          answeringPlayerId: null,
          attemptedPlayerIds: [],
          winnerPlayerId: null,
          selectedOption: null,
          statusMessage: null,
          isPaused: false,
          veDichPerPlayer: vdPerPlayer,
        };
      }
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

        if (gameState.olympia && !gameState.olympia.isPaused) {
          const olyElapsed = (Date.now() - (gameState.olympia.phaseStartTime || Date.now())) / 1000;
          const olyRemaining = Math.max(0, (gameState.olympia.phaseDuration || 20) - olyElapsed);
          gameState.olympia.isPaused = true;
          gameState.olympia.pausedRemaining = Number(olyRemaining.toFixed(2));
        }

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

        if (gameState.olympia && gameState.olympia.isPaused) {
          const olyRem = gameState.olympia.pausedRemaining ?? gameState.olympia.phaseDuration ?? 20;
          gameState.olympia.isPaused = false;
          gameState.olympia.phaseStartTime = Date.now();
          gameState.olympia.phaseDuration = Math.max(0.5, olyRem);
          delete gameState.olympia.pausedRemaining;
        }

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

    // 1.2b OLYMPIA REALTIME ACTIONS (Sync buzzer, dynamic timers per type, answers, scores across all players)
    if (action === "OLYMPIA_ACTION") {
      const { subAction, playerId: actorId, option, round: targetRound, delta } = body;
      const kdQuestions = questions.filter((q: any) => q.round === "KHOI_DONG");
      const getKdTimings = (q: any) => {
        const cfg = getKhoiDongTimeConfig(q?.type);
        return {
          mainTime: Math.max(5, Number(q?.timeLimit) || cfg.mainTime),
          answerTime: cfg.answerTime,
        };
      };

      if (!gameState.olympia) {
        const firstKdTimings = getKdTimings(kdQuestions[0]);
        gameState.olympia = {
          round: "KHOI_DONG",
          questionIndex: 0,
          subPhase: "ANNOUNCE",
          phaseStartTime: Date.now(),
          phaseDuration: 1.5,
          mainRemainingOnBuzz: firstKdTimings.mainTime,
          answeringPlayerId: null,
          attemptedPlayerIds: [],
          winnerPlayerId: null,
          selectedOption: null,
          statusMessage: null,
          isPaused: Boolean(gameState.isPaused),
        };
      }

      const oly = gameState.olympia;

      if (subAction === "BUZZ") {
        const currentQ = kdQuestions[oly.questionIndex || 0];
        const { mainTime: kdMainTime, answerTime: kdAnswerTime } = getKdTimings(currentQ);
        const nowMs = Date.now();
        const announceEndMs = (oly.phaseStartTime || 0) + (oly.phaseDuration || 1.5) * 1000;
        const canAutoOpenFromAnnounce =
          oly.subPhase === "ANNOUNCE" && nowMs >= announceEndMs - 50;
        const isOpenAndReady =
          oly.subPhase === "OPEN" && (!oly.buzzOpenAt || nowMs >= oly.buzzOpenAt);
        const isBuzzedPhase = oly.subPhase === "BUZZED";

        if (
          !oly.isPaused &&
          !gameState.isPaused &&
          oly.round === "KHOI_DONG" &&
          (isOpenAndReady || canAutoOpenFromAnnounce || isBuzzedPhase) &&
          actorId &&
          !(oly.attemptedPlayerIds || []).includes(actorId)
        ) {
          if (canAutoOpenFromAnnounce) {
            oly.subPhase = "OPEN";
            oly.phaseStartTime = announceEndMs;
            oly.openStartTime = announceEndMs;
            oly.phaseDuration = kdMainTime;
            oly.openDuration = kdMainTime;
            oly.buzzOpenAt = 0;
            oly.kdBuzzes = [];
          }
          if (!Array.isArray(oly.kdBuzzes)) oly.kdBuzzes = [];
          const openStartMs = oly.openStartTime || oly.phaseStartTime || nowMs;
          const alreadyBuzzed = oly.kdBuzzes.some((b: any) => b.playerId === actorId);
          let elapsedMs = Math.max(0, Math.round(nowMs - openStartMs));
          if (!alreadyBuzzed) {
            oly.kdBuzzes.push({ playerId: actorId, reactionMs: elapsedMs });
          } else {
            const existing = oly.kdBuzzes.find((b: any) => b.playerId === actorId);
            if (existing) elapsedMs = existing.reactionMs;
          }

          // As soon as 1 person presses, they can answer immediately;
          // subsequent buzzers while someone is answering are queued in oly.kdBuzzes.
          if (!oly.answeringPlayerId) {
            const elapsedSec = Math.max(0, (nowMs - openStartMs) / 1000);
            const mainRem = Math.max(0, Math.ceil((oly.openDuration || oly.phaseDuration || kdMainTime) - elapsedSec));
            oly.mainRemainingOnBuzz = mainRem;
            oly.subPhase = "BUZZED";
            oly.answeringPlayerId = actorId;
            oly.buzzOpenAt = 0;
            oly.phaseStartTime = nowMs;
            oly.phaseDuration = kdAnswerTime;
            const p = players.find((x: any) => x.id === actorId);
            oly.statusMessage = `🔔 ${p?.name || "Thí sinh"} bấm chuông giành quyền trả lời (${(elapsedMs / 1000).toFixed(2)}s — có ${kdAnswerTime}s)!`;
          }
        }
      } else if (subAction === "ANSWER" || subAction === "BUZZ_TIMEOUT") {
        if (oly.round === "KHOI_DONG" && oly.subPhase === "BUZZED" && oly.answeringPlayerId) {
          const activeId = oly.answeringPlayerId;
          if (subAction === "ANSWER" && actorId && actorId !== activeId) {
            return NextResponse.json({ success: false, message: "Không phải lượt của bạn" }, { status: 403 });
          }

          const currentQ = kdQuestions[oly.questionIndex || 0];
          const { answerTime: kdAnswerTime } = getKdTimings(currentQ);
          const isTimeout = subAction === "BUZZ_TIMEOUT";
          const submittedAnswer = body.answer !== undefined ? body.answer : option;
          const submittedStr =
            typeof submittedAnswer === "string"
              ? submittedAnswer
              : submittedAnswer !== undefined && submittedAnswer !== null
              ? JSON.stringify(submittedAnswer)
              : null;
          const isCorrect =
            !isTimeout &&
            Boolean(
              typeof body.isCorrect === "boolean"
                ? body.isCorrect
                : gradeQuestionAnswer(currentQ, submittedAnswer)
            );

          if (isCorrect) {
            const pts = currentQ?.points || 10;
            const pIdx = players.findIndex((p: any) => p.id === activeId);
            if (pIdx !== -1) {
              players[pIdx].score = (players[pIdx].score || 0) + pts;
              players[pIdx].correctCount = (players[pIdx].correctCount || 0) + 1;
            }
            const winner = players.find((p: any) => p.id === activeId);
            oly.selectedOption = submittedStr;
            oly.winnerPlayerId = activeId;
            oly.answeringPlayerId = null;
            oly.subPhase = "REVEAL";
            oly.phaseStartTime = Date.now();
            oly.phaseDuration = 6;
            oly.statusMessage = `🎉 CHÍNH XÁC! ${winner?.name || "Thí sinh"} giành được +${pts} điểm!`;
          } else {
            const pIdx = players.findIndex((p: any) => p.id === activeId);
            if (pIdx !== -1) {
              players[pIdx].score = (players[pIdx].score || 0) - 5;
            }
            const attempted = [...(oly.attemptedPlayerIds || []), activeId];
            oly.attemptedPlayerIds = attempted;
            oly.answeringPlayerId = null;
            oly.selectedOption = isTimeout ? null : submittedStr;
            const failed = players.find((p: any) => p.id === activeId);
            const mainRem = oly.mainRemainingOnBuzz ?? 0;

            const remainingBuzzes = (oly.kdBuzzes || [])
              .filter((b: any) => !attempted.includes(b.playerId))
              .sort((a: any, b: any) => a.reactionMs - b.reactionMs);

            if (remainingBuzzes.length > 0) {
              const nextBuzzer = remainingBuzzes[0];
              oly.subPhase = "BUZZED";
              oly.answeringPlayerId = nextBuzzer.playerId;
              oly.phaseStartTime = Date.now();
              oly.phaseDuration = kdAnswerTime;
              const nextP = players.find((p: any) => p.id === nextBuzzer.playerId);
              oly.statusMessage = `🔔 ${nextP?.name || "Thí sinh"} bấm nhanh tiếp theo (${(nextBuzzer.reactionMs / 1000).toFixed(2)}s — có ${kdAnswerTime}s)!`;
            } else if (attempted.length >= players.length || mainRem <= 0) {
              oly.subPhase = "REVEAL";
              oly.phaseStartTime = Date.now();
              oly.phaseDuration = 6;
              oly.statusMessage = `❌ ${failed?.name || "Thí sinh"} ${isTimeout ? `hết ${kdAnswerTime} giây` : "trả lời sai"} (-5đ). Đáp án đúng là: ${currentQ?.correctAnswer || ""}`;
            } else {
              const openAt = Date.now() + 450;
              oly.kdBuzzes = [];
              oly.subPhase = "OPEN";
              oly.buzzOpenAt = openAt;
              oly.phaseStartTime = openAt;
              oly.openStartTime = openAt;
              oly.phaseDuration = mainRem;
              oly.openDuration = mainRem;
              oly.statusMessage = `❌ ${failed?.name || "Thí sinh"} ${isTimeout ? `hết ${kdAnswerTime} giây` : "trả lời sai"} (-5đ) và mất quyền ở câu này. Chuông mở lại (${mainRem}s)!`;
            }
          }
        }
      } else if (subAction === "ADVANCE") {
        if (!oly.isPaused && !gameState.isPaused && oly.round === "KHOI_DONG") {
          const elapsed = (Date.now() - (oly.phaseStartTime || Date.now())) / 1000;
          if (elapsed >= (oly.phaseDuration || 0) - 0.35) {
            const currentQ = kdQuestions[oly.questionIndex || 0];
            const { mainTime: kdMainTime, answerTime: kdAnswerTime } = getKdTimings(currentQ);
            if (oly.subPhase === "ANNOUNCE") {
              const nowMs = Date.now();
              oly.subPhase = "OPEN";
              oly.buzzOpenAt = 0;
              oly.kdBuzzes = [];
              oly.phaseStartTime = nowMs;
              oly.openStartTime = nowMs;
              oly.phaseDuration = kdMainTime;
              oly.openDuration = kdMainTime;
              oly.mainRemainingOnBuzz = kdMainTime;
              oly.statusMessage = `⏱️ Bắt đầu đếm ngược ${kdMainTime} giây! Hãy bấm chuông giành quyền trả lời!`;
            } else if (oly.subPhase === "OPEN") {
              const attemptedIds: string[] = oly.attemptedPlayerIds || [];
              const sortedBuzzes = [...(oly.kdBuzzes || [])]
                .filter((b: any) => !attemptedIds.includes(b.playerId))
                .sort((a: any, b: any) => a.reactionMs - b.reactionMs);
              if (sortedBuzzes.length > 0) {
                const fastest = sortedBuzzes[0];
                oly.kdBuzzes = sortedBuzzes;
                oly.mainRemainingOnBuzz = 0;
                oly.subPhase = "BUZZED";
                oly.answeringPlayerId = fastest.playerId;
                oly.buzzOpenAt = 0;
                oly.phaseStartTime = Date.now();
                oly.phaseDuration = kdAnswerTime;
                const p = players.find((x: any) => x.id === fastest.playerId);
                oly.statusMessage = `🔔 ${p?.name || "Thí sinh"} bấm chuông nhanh nhất (${(fastest.reactionMs / 1000).toFixed(2)}s — có ${kdAnswerTime}s)!`;
              } else {
                oly.subPhase = "REVEAL";
                oly.phaseStartTime = Date.now();
                oly.phaseDuration = 6;
                oly.statusMessage = `⏰ Hết ${kdMainTime} giây! Đáp án đúng là: ${currentQ?.correctAnswer || ""}`;
              }
            } else if (oly.subPhase === "BUZZED" && oly.answeringPlayerId) {
              const activeId = oly.answeringPlayerId;
              const pIdx = players.findIndex((p: any) => p.id === activeId);
              if (pIdx !== -1) {
                players[pIdx].score = (players[pIdx].score || 0) - 5;
              }
              const attempted = [...(oly.attemptedPlayerIds || []), activeId];
              oly.attemptedPlayerIds = attempted;
              oly.answeringPlayerId = null;
              const failed = players.find((p: any) => p.id === activeId);
              const mainRem = oly.mainRemainingOnBuzz ?? 0;
              const remainingBuzzes = (oly.kdBuzzes || [])
                .filter((b: any) => !attempted.includes(b.playerId))
                .sort((a: any, b: any) => a.reactionMs - b.reactionMs);

              if (remainingBuzzes.length > 0) {
                const nextBuzzer = remainingBuzzes[0];
                oly.subPhase = "BUZZED";
                oly.answeringPlayerId = nextBuzzer.playerId;
                oly.phaseStartTime = Date.now();
                oly.phaseDuration = kdAnswerTime;
                const nextP = players.find((p: any) => p.id === nextBuzzer.playerId);
                oly.statusMessage = `🔔 ${nextP?.name || "Thí sinh"} bấm nhanh tiếp theo (${(nextBuzzer.reactionMs / 1000).toFixed(2)}s — có ${kdAnswerTime}s)!`;
              } else if (attempted.length >= players.length || mainRem <= 0) {
                oly.subPhase = "REVEAL";
                oly.phaseStartTime = Date.now();
                oly.phaseDuration = 6;
                oly.statusMessage = `⏰ ${failed?.name || "Thí sinh"} hết ${kdAnswerTime} giây (-5đ)! Đáp án đúng là: ${currentQ?.correctAnswer || ""}`;
              } else {
                const openAt = Date.now() + 450;
                oly.kdBuzzes = [];
                oly.subPhase = "OPEN";
                oly.buzzOpenAt = openAt;
                oly.phaseStartTime = openAt;
                oly.openStartTime = openAt;
                oly.phaseDuration = mainRem;
                oly.openDuration = mainRem;
                oly.statusMessage = `⏰ ${failed?.name || "Thí sinh"} hết ${kdAnswerTime} giây (-5đ) và mất quyền. Chuông mở lại (${mainRem}s)!`;
              }
            } else if (oly.subPhase === "REVEAL") {
              const nextIdx = (oly.questionIndex || 0) + 1;
              if (nextIdx >= kdQuestions.length) {
                oly.round = "VUOT_CNV";
                oly.questionIndex = 0;
                oly.statusMessage = null;
                oly.phaseStartTime = Date.now();
                oly.phaseDuration = 10;
                oly.cnv = {
                  subPhase: "PICKING",
                  currentTurnIdx: 0,
                  turnOrderPlayerIds: [...players]
                    .sort((a: any, b: any) => (a.score || 0) - (b.score || 0))
                    .map((p: any) => p.id),
                  playedRowIndices: [],
                  openedPieceIndices: [],
                  revealedAnswerRowIndices: [],
                  activeRowIndex: null,
                  submittedAnswers: {},
                  rowGradingResult: null,
                  guessedPlayerIds: [],
                  isCnvSolved: false,
                  cnvWinnerPlayerId: null,
                };
              } else {
                const nextKdTimings = getKdTimings(kdQuestions[nextIdx]);
                oly.questionIndex = nextIdx;
                oly.subPhase = "ANNOUNCE";
                oly.phaseStartTime = Date.now();
                oly.phaseDuration = 1.5;
                oly.mainRemainingOnBuzz = nextKdTimings.mainTime;
                oly.kdBuzzes = [];
                oly.answeringPlayerId = null;
                oly.attemptedPlayerIds = [];
                oly.winnerPlayerId = null;
                oly.selectedOption = null;
                oly.statusMessage = null;
              }
            }
          }
        } else if (oly.round === "TANG_TOC") {
          const ttQuestions = questions.filter((q: any) => q.round === "TANG_TOC");
          const elapsed = (Date.now() - (oly.phaseStartTime || Date.now())) / 1000;
          if (elapsed >= (oly.phaseDuration || 0) - 0.35) {
            const currentQ = ttQuestions[oly.questionIndex || 0];
            if (oly.subPhase === "ANNOUNCE") {
              oly.subPhase = "OPEN";
              oly.phaseStartTime = Date.now();
              oly.phaseDuration = currentQ?.timeLimit || 30;
              oly.tangToc = { answers: {} };
            } else if (oly.subPhase === "OPEN") {
              if (!oly.tangToc?.scoresApplied) {
                const ttAnsMap = oly.tangToc?.answers || {};
                for (const [pid, rec] of Object.entries<any>(ttAnsMap)) {
                  if (rec?.isCorrect && rec?.points > 0) {
                    const pIdx = players.findIndex((p: any) => p.id === pid);
                    if (pIdx !== -1) {
                      players[pIdx].score = (players[pIdx].score || 0) + rec.points;
                      players[pIdx].correctCount = (players[pIdx].correctCount || 0) + 1;
                    }
                  }
                }
                if (!oly.tangToc) oly.tangToc = { answers: {} };
                oly.tangToc.scoresApplied = true;
              }
              oly.subPhase = "REVEAL";
              oly.phaseStartTime = Date.now();
              oly.phaseDuration = 6;
            } else if (oly.subPhase === "REVEAL") {
              const nextIdx = (oly.questionIndex || 0) + 1;
              if (nextIdx >= ttQuestions.length) {
                const vdTurnOrderPlayerIds = [...players]
                  .sort((a: any, b: any) => (b.score || 0) - (a.score || 0))
                  .map((p: any) => p.id);
                oly.round = "VE_DICH";
                oly.questionIndex = 0;
                oly.subPhase = "STAR_CHOICE";
                oly.phaseStartTime = Date.now();
                oly.phaseDuration = 10;
                oly.veDich = {
                  turnIdx: 0,
                  subPhase: "STAR_CHOICE",
                  turnOrderPlayerIds: vdTurnOrderPlayerIds,
                  activePlayerId: vdTurnOrderPlayerIds[0] || players[0]?.id || null,
                  starActive: false,
                  starsUsedByPlayer: {},
                  stealerId: null,
                  stealAnswers: {},
                  stealSkippedPlayerIds: [],
                  mainPlayerStealDeducted: false,
                  selectedOption: null,
                  stealerOption: null,
                  resultMessage: null,
                };
              } else {
                oly.questionIndex = nextIdx;
                oly.subPhase = "ANNOUNCE";
                oly.phaseStartTime = Date.now();
                oly.phaseDuration = 1.5;
                oly.tangToc = { answers: {} };
              }
            }
          }
        } else if (oly.round === "VE_DICH") {
          const vdQuestions = questions.filter((q: any) => q.round === "VE_DICH");
          const questionsPerPlayer = Math.max(1, Number(oly.veDichPerPlayer ?? gameState.veDichPerPlayer ?? 2));
          const fallbackTurnOrderPlayerIds = [...players]
            .sort((a: any, b: any) => (b.score || 0) - (a.score || 0))
            .map((p: any) => p.id);
          const vd = oly.veDich || {
            turnIdx: 0,
            subPhase: "STAR_CHOICE",
            turnOrderPlayerIds: fallbackTurnOrderPlayerIds,
            activePlayerId: fallbackTurnOrderPlayerIds[0] || players[0]?.id || null,
            starActive: false,
            starsUsedByPlayer: {},
            stealerId: null,
            stealAnswers: {},
            stealSkippedPlayerIds: [],
            mainPlayerStealDeducted: false,
            selectedOption: null,
            stealerOption: null,
            resultMessage: null,
          };
          const turnOrderPlayerIds: string[] =
            Array.isArray(vd.turnOrderPlayerIds) && vd.turnOrderPlayerIds.length > 0
              ? vd.turnOrderPlayerIds
              : fallbackTurnOrderPlayerIds;
          const totalTurns = Math.max(1, turnOrderPlayerIds.length || players.length) * questionsPerPlayer;
          const turnIdx = vd.turnIdx || 0;
          const baseQ = vdQuestions.length > 0 ? vdQuestions[turnIdx % vdQuestions.length] : null;
          const currentQ = resolveVeDichQuestion(baseQ, Boolean(vd.starActive));
          const basePts = currentQ?.points || 20;
          const activeId =
            vd.activePlayerId ||
            turnOrderPlayerIds[Math.floor(turnIdx / questionsPerPlayer) % Math.max(1, turnOrderPlayerIds.length)] ||
            players[Math.floor(turnIdx / questionsPerPlayer) % Math.max(1, players.length)]?.id;
          const activePlayer = players.find((p: any) => p.id === activeId);

          const elapsed = (Date.now() - (oly.phaseStartTime || Date.now())) / 1000;
          if (elapsed >= (oly.phaseDuration || 0) - 0.35) {
            if (vd.subPhase === "STAR_CHOICE") {
              vd.starActive = false;
              vd.subPhase = "MAIN_ANSWER";
              oly.subPhase = "MAIN_ANSWER";
              oly.phaseStartTime = Date.now();
              oly.phaseDuration = currentQ?.timeLimit || 20;
              vd.resultMessage = `⏱️ ${activePlayer?.name || "Thí sinh"} bắt đầu trả lời câu hỏi ${basePts}đ!`;
            } else if (vd.subPhase === "MAIN_ANSWER") {
              if (vd.starActive && activeId) {
                const pIdx = players.findIndex((p: any) => p.id === activeId);
                if (pIdx !== -1) players[pIdx].score = (players[pIdx].score || 0) - basePts;
              }
              if (players.length > 1) {
                const openAt = Date.now() + 450;
                vd.subPhase = "STEAL_OPEN";
                vd.stealerId = null;
                vd.stealerOption = null;
                vd.stealAnswers = {};
                vd.stealSkippedPlayerIds = [];
                vd.mainPlayerStealDeducted = false;
                vd.buzzOpenAt = openAt;
                oly.subPhase = "STEAL_OPEN";
                oly.phaseStartTime = openAt;
                oly.phaseDuration = 30;
                vd.resultMessage = `⏰ Hết giờ! Mở chuông cướp điểm 30 giây (+${Math.round(basePts * 0.5)}đ) — mỗi người bấm tối đa 1 lần, đúng là dừng!`;
              } else {
                vd.subPhase = "REVEAL";
                oly.subPhase = "REVEAL";
                oly.phaseStartTime = Date.now();
                oly.phaseDuration = 6;
                vd.resultMessage = `⏰ Hết giờ! Đáp án đúng là: ${currentQ?.correctAnswer || ""}`;
              }
            } else if (vd.subPhase === "STEAL_OPEN") {
              const stealEntries = Object.entries<any>(vd.stealAnswers || {});
              vd.subPhase = "REVEAL";
              oly.subPhase = "REVEAL";
              oly.phaseStartTime = Date.now();
              oly.phaseDuration = 6;
              vd.resultMessage =
                stealEntries.length === 0
                  ? `⏰ Hết 30s! Không có thí sinh nào bấm chuông cướp điểm. Đáp án đúng: ${currentQ?.correctAnswer || ""}`
                  : `⏰ Hết giờ cướp điểm! Không có thí sinh nào cướp điểm thành công. Đáp án đúng: ${currentQ?.correctAnswer || ""}`;
            } else if (vd.subPhase === "STEAL_ANSWER") {
              const stealPts = Math.round(basePts * 0.5);
              const timedOutStealerId = vd.stealerId;
              const stealer = players.find((p: any) => p.id === timedOutStealerId);
              if (!vd.stealAnswers) vd.stealAnswers = {};
              if (timedOutStealerId && !vd.stealAnswers[timedOutStealerId]) {
                vd.stealAnswers[timedOutStealerId] = {
                  answer: "",
                  isCorrect: false,
                  pointsDelta: -stealPts,
                };
                const pIdx = players.findIndex((p: any) => p.id === timedOutStealerId);
                if (pIdx !== -1) {
                  players[pIdx].score = (players[pIdx].score || 0) - stealPts;
                }
              }
              vd.stealerId = null;

              const otherPlayers = players.filter(
                (p: any) => p.id !== vd.activePlayerId && !String(p.id).startsWith("bot-")
              );
              const skippedIds: string[] = vd.stealSkippedPlayerIds || [];
              const allOtherDone =
                otherPlayers.length === 0 ||
                otherPlayers.every((p: any) => Boolean(vd.stealAnswers[p.id]) || skippedIds.includes(p.id));
              const remSec = vd.stealRemainingOnBuzz ?? 0;

              if (allOtherDone || remSec <= 0) {
                vd.subPhase = "REVEAL";
                oly.subPhase = "REVEAL";
                oly.phaseStartTime = Date.now();
                oly.phaseDuration = 6;
                vd.resultMessage = `⏰ ${stealer?.name || "Thí sinh"} hết 15 giây cướp điểm (-${stealPts}đ)! Đáp án đúng: ${currentQ?.correctAnswer || ""}`;
              } else {
                const openAt = Date.now() + 450;
                vd.subPhase = "STEAL_OPEN";
                vd.buzzOpenAt = openAt;
                oly.subPhase = "STEAL_OPEN";
                oly.phaseStartTime = openAt;
                oly.phaseDuration = remSec;
                vd.resultMessage = `⏰ ${stealer?.name || "Thí sinh"} hết 15 giây cướp điểm (-${stealPts}đ) và mất quyền! Chuông mở lại (${remSec}s) cho thí sinh khác!`;
              }
            } else if (vd.subPhase === "REVEAL") {
              const nextTurn = turnIdx + 1;
              if (nextTurn >= totalTurns || vdQuestions.length === 0) {
                oly.round = "FINISHED";
                oly.questionIndex = 0;
              } else {
                const nextPlayerId =
                  turnOrderPlayerIds[Math.floor(nextTurn / questionsPerPlayer) % Math.max(1, turnOrderPlayerIds.length)] ||
                  players[Math.floor(nextTurn / questionsPerPlayer) % Math.max(1, players.length)]?.id ||
                  null;
                oly.questionIndex = nextTurn % vdQuestions.length;
                oly.subPhase = "STAR_CHOICE";
                oly.phaseStartTime = Date.now();
                oly.phaseDuration = 10;
                oly.veDich = {
                  turnIdx: nextTurn,
                  subPhase: "STAR_CHOICE",
                  turnOrderPlayerIds,
                  activePlayerId: nextPlayerId,
                  starActive: false,
                  starsUsedByPlayer: vd.starsUsedByPlayer || {},
                  stealerId: null,
                  stealAnswers: {},
                  stealSkippedPlayerIds: [],
                  mainPlayerStealDeducted: false,
                  selectedOption: null,
                  stealerOption: null,
                  resultMessage: null,
                };
              }
            }
            if (oly.round === "VE_DICH" && vd.subPhase !== "REVEAL") {
              oly.veDich = vd;
            }
          }
        }
      } else if (subAction === "SKIP") {
        if (oly.round === "KHOI_DONG") {
          const currentQ = kdQuestions[oly.questionIndex || 0];
          oly.answeringPlayerId = null;
          oly.subPhase = "REVEAL";
          oly.phaseStartTime = Date.now();
          oly.phaseDuration = 6;
          oly.statusMessage = `Đã đóng câu hỏi. Đáp án đúng là: ${currentQ?.correctAnswer || ""}`;
        }
      } else if (subAction === "SET_ROUND" && targetRound) {
        oly.round = targetRound;
        oly.questionIndex = 0;
        if (targetRound === "TANG_TOC") {
          oly.subPhase = "ANNOUNCE";
          oly.phaseStartTime = Date.now();
          oly.phaseDuration = 1.5;
          oly.tangToc = { answers: {} };
        }
        if (targetRound === "VE_DICH") {
          const vdTurnOrderPlayerIds = [...players]
            .sort((a: any, b: any) => (b.score || 0) - (a.score || 0))
            .map((p: any) => p.id);
          oly.subPhase = "STAR_CHOICE";
          oly.phaseStartTime = Date.now();
          oly.phaseDuration = 10;
          oly.veDich = {
            turnIdx: 0,
            subPhase: "STAR_CHOICE",
            turnOrderPlayerIds: vdTurnOrderPlayerIds,
            activePlayerId: vdTurnOrderPlayerIds[0] || players[0]?.id || null,
            starActive: false,
            starsUsedByPlayer: {},
            stealerId: null,
            stealAnswers: {},
            stealSkippedPlayerIds: [],
            mainPlayerStealDeducted: false,
            selectedOption: null,
            stealerOption: null,
            resultMessage: null,
          };
        }
        if (targetRound === "VUOT_CNV" && !oly.cnv) {
          oly.phaseStartTime = Date.now();
          oly.phaseDuration = 10;
          oly.cnv = {
            subPhase: "PICKING",
            currentTurnIdx: 0,
            turnOrderPlayerIds: [...players]
              .sort((a: any, b: any) => (a.score || 0) - (b.score || 0))
              .map((p: any) => p.id),
            playedRowIndices: [],
            openedPieceIndices: [],
            revealedAnswerRowIndices: [],
            activeRowIndex: null,
            submittedAnswers: {},
            rowGradingResult: null,
            guessedPlayerIds: [],
            isCnvSolved: false,
            cnvWinnerPlayerId: null,
          };
        }
      } else if (subAction === "VD_CHOOSE_STAR") {
        const vd = oly.veDich;
        if (oly.round === "VE_DICH" && vd && vd.subPhase === "STAR_CHOICE" && !oly.isPaused && !gameState.isPaused) {
          if (actorId && vd.activePlayerId && actorId !== vd.activePlayerId) {
            return NextResponse.json({ success: false, message: "Không phải lượt của bạn" }, { status: 403 });
          }
          const vdQuestions = questions.filter((q: any) => q.round === "VE_DICH");
          const baseQ = vdQuestions[(vd.turnIdx || 0) % Math.max(1, vdQuestions.length)];
          const currentQ = resolveVeDichQuestion(baseQ, Boolean(vd.starActive));
          const starsUsedByPlayer: Record<string, number> = { ...(vd.starsUsedByPlayer || {}) };
          const activePid = vd.activePlayerId || "";
          const usedCount = starsUsedByPlayer[activePid] || 0;
          const wantsStar = Boolean(body.useStar);
          if (wantsStar && usedCount >= 2) {
            return NextResponse.json(
              { success: false, message: "Mỗi thí sinh chỉ được đặt tối đa 2 Ngôi sao hy vọng!" },
              { status: 400 }
            );
          }
          vd.starActive = wantsStar;
          if (wantsStar && activePid) {
            starsUsedByPlayer[activePid] = usedCount + 1;
          }
          vd.starsUsedByPlayer = starsUsedByPlayer;
          vd.subPhase = "MAIN_ANSWER";
          oly.subPhase = "MAIN_ANSWER";
          oly.phaseStartTime = Date.now();
          oly.phaseDuration = currentQ?.timeLimit || 20;
          const activePlayer = players.find((p: any) => p.id === vd.activePlayerId);
          vd.resultMessage = vd.starActive
            ? `⭐ ${activePlayer?.name || "Thí sinh"} ĐÃ ĐẶT NGÔI SAO HY VỌNG! (Đúng x2 điểm!)`
            : `${activePlayer?.name || "Thí sinh"} bắt đầu trả lời câu hỏi!`;
        }
      } else if (subAction === "VD_MAIN_ANSWER") {
        const vd = oly.veDich;
        if (oly.round === "VE_DICH" && vd && vd.subPhase === "MAIN_ANSWER" && !oly.isPaused && !gameState.isPaused) {
          if (actorId && vd.activePlayerId && actorId !== vd.activePlayerId) {
            return NextResponse.json({ success: false, message: "Không phải lượt của bạn" }, { status: 403 });
          }
          const vdQuestions = questions.filter((q: any) => q.round === "VE_DICH");
          const baseQ = vdQuestions[(vd.turnIdx || 0) % Math.max(1, vdQuestions.length)];
          const currentQ = resolveVeDichQuestion(baseQ, Boolean(vd.starActive));
          const basePts = currentQ?.points || 20;
          const opt = body.answer !== undefined ? body.answer : String(body.option || "");
          const isCorrect =
            typeof body.isCorrect === "boolean"
              ? body.isCorrect
              : Boolean(
                  currentQ &&
                    isVietnameseAnswerMatch(String(opt), String(currentQ.correctAnswer || ""), currentQ.acceptedAnswers)
                );
          vd.selectedOption = typeof opt === "string" ? opt : JSON.stringify(opt);
          const activePlayer = players.find((p: any) => p.id === vd.activePlayerId);

          if (isCorrect) {
            const pts = vd.starActive ? basePts * 2 : basePts;
            const pIdx = players.findIndex((p: any) => p.id === vd.activePlayerId);
            if (pIdx !== -1) {
              players[pIdx].score = (players[pIdx].score || 0) + pts;
              players[pIdx].correctCount = (players[pIdx].correctCount || 0) + 1;
            }
            vd.subPhase = "REVEAL";
            oly.subPhase = "REVEAL";
            oly.phaseStartTime = Date.now();
            oly.phaseDuration = 6;
            vd.resultMessage = `🎉 CHÍNH XÁC! ${activePlayer?.name || "Thí sinh"} giành được +${pts}đ!`;
          } else {
            if (vd.starActive) {
              const pIdx = players.findIndex((p: any) => p.id === vd.activePlayerId);
              if (pIdx !== -1) players[pIdx].score = (players[pIdx].score || 0) - basePts;
            }
            if (players.length > 1) {
              const openAt = Date.now() + 450;
              vd.subPhase = "STEAL_OPEN";
              vd.stealerId = null;
              vd.stealerOption = null;
              vd.stealAnswers = {};
              vd.stealSkippedPlayerIds = [];
              vd.mainPlayerStealDeducted = false;
              vd.buzzOpenAt = openAt;
              oly.subPhase = "STEAL_OPEN";
              oly.phaseStartTime = openAt;
              oly.phaseDuration = 30;
              vd.resultMessage = `❌ ${activePlayer?.name || "Thí sinh"} trả lời sai! Mở chuông cướp điểm 30 giây (+${Math.round(basePts * 0.5)}đ) — mỗi người bấm tối đa 1 lần, đúng là dừng!`;
            } else {
              vd.subPhase = "REVEAL";
              oly.subPhase = "REVEAL";
              oly.phaseStartTime = Date.now();
              oly.phaseDuration = 6;
              vd.resultMessage = `❌ Chưa chính xác! Đáp án đúng là: ${currentQ?.correctAnswer || ""}`;
            }
          }
        }
      } else if (subAction === "VD_STEAL_BUZZ") {
        const vd = oly.veDich;
        const nowMs = Date.now();
        if (
          oly.round === "VE_DICH" &&
          vd &&
          vd.subPhase === "STEAL_OPEN" &&
          (!vd.buzzOpenAt || nowMs >= vd.buzzOpenAt) &&
          !vd.stealerId &&
          !oly.isPaused &&
          !gameState.isPaused &&
          actorId &&
          actorId !== vd.activePlayerId &&
          !(vd.stealAnswers && vd.stealAnswers[actorId]) &&
          !(vd.stealSkippedPlayerIds || []).includes(actorId)
        ) {
          const elapsed = Math.max(0, (nowMs - (oly.phaseStartTime || nowMs)) / 1000);
          vd.stealRemainingOnBuzz = Math.max(1, Math.ceil((oly.phaseDuration || 30) - elapsed));
          vd.stealerId = actorId;
          vd.stealerOption = null;
          vd.buzzOpenAt = 0;
          vd.subPhase = "STEAL_ANSWER";
          oly.subPhase = "STEAL_ANSWER";
          oly.phaseStartTime = nowMs;
          oly.phaseDuration = 15;
          const stealer = players.find((p: any) => p.id === actorId);
          vd.resultMessage = `🔔 ${stealer?.name || "Thí sinh"} đã bấm chuông cướp điểm! (Có 15 giây trả lời)`;
        }
      } else if (subAction === "VD_STEAL_SKIP") {
        const vd = oly.veDich;
        if (
          oly.round === "VE_DICH" &&
          vd &&
          vd.subPhase === "STEAL_OPEN" &&
          !vd.stealerId &&
          !oly.isPaused &&
          !gameState.isPaused &&
          actorId &&
          actorId !== vd.activePlayerId &&
          !(vd.stealAnswers && vd.stealAnswers[actorId])
        ) {
          if (!Array.isArray(vd.stealSkippedPlayerIds)) vd.stealSkippedPlayerIds = [];
          if (!vd.stealSkippedPlayerIds.includes(actorId)) {
            vd.stealSkippedPlayerIds.push(actorId);
          }

          const otherPlayers = players.filter(
            (p: any) => p.id !== vd.activePlayerId && !String(p.id).startsWith("bot-")
          );
          const allOtherDone =
            otherPlayers.length === 0 ||
            otherPlayers.every(
              (p: any) => Boolean(vd.stealAnswers?.[p.id]) || vd.stealSkippedPlayerIds.includes(p.id)
            );

          if (allOtherDone) {
            const vdQuestions = questions.filter((q: any) => q.round === "VE_DICH");
            const currentQ = vdQuestions[(vd.turnIdx || 0) % Math.max(1, vdQuestions.length)];
            vd.subPhase = "REVEAL";
            oly.subPhase = "REVEAL";
            oly.phaseStartTime = Date.now();
            oly.phaseDuration = 6;
            vd.resultMessage =
              Object.keys(vd.stealAnswers || {}).length === 0
                ? `⏭️ Tất cả thí sinh đã bỏ qua quyền cướp điểm. Đáp án đúng: ${currentQ?.correctAnswer || ""}`
                : `⏭️ Các thí sinh còn lại đã bỏ qua quyền cướp điểm. Đáp án đúng: ${currentQ?.correctAnswer || ""}`;
          }
        }
      } else if (subAction === "VD_STEAL_ANSWER") {
        const vd = oly.veDich;
        if (
          oly.round === "VE_DICH" &&
          vd &&
          vd.subPhase === "STEAL_ANSWER" &&
          !oly.isPaused &&
          !gameState.isPaused
        ) {
          if (!actorId || (vd.stealerId && actorId !== vd.stealerId) || actorId === vd.activePlayerId) {
            return NextResponse.json({ success: false, message: "Không phải lượt cướp điểm của bạn" }, { status: 403 });
          }
          if (!vd.stealAnswers) vd.stealAnswers = {};
          if (vd.stealAnswers[actorId]) {
            return NextResponse.json({ success: false, message: "Bạn đã trả lời cướp điểm cho câu này rồi!" }, { status: 400 });
          }

          const vdQuestions = questions.filter((q: any) => q.round === "VE_DICH");
          const baseQ = vdQuestions[(vd.turnIdx || 0) % Math.max(1, vdQuestions.length)];
          const currentQ = resolveVeDichQuestion(baseQ, Boolean(vd.starActive));
          const basePts = currentQ?.points || 20;
          const stealPts = Math.round(basePts * 0.5);
          const opt = body.answer !== undefined ? body.answer : String(body.option || "");
          const isCorrect =
            typeof body.isCorrect === "boolean"
              ? body.isCorrect
              : Boolean(
                  currentQ &&
                    isVietnameseAnswerMatch(String(opt), String(currentQ.correctAnswer || ""), currentQ.acceptedAnswers)
                );
          const answerStr = typeof opt === "string" ? opt : JSON.stringify(opt);
          vd.stealerOption = answerStr;

          const stealer = players.find((p: any) => p.id === actorId);
          const activePlayer = players.find((p: any) => p.id === vd.activePlayerId);
          vd.stealAnswers[actorId] = {
            answer: answerStr,
            isCorrect,
            pointsDelta: isCorrect ? stealPts : -stealPts,
          };
          vd.stealerId = null;

          if (isCorrect) {
            const pIdx = players.findIndex((p: any) => p.id === actorId);
            if (pIdx !== -1) {
              players[pIdx].score = (players[pIdx].score || 0) + stealPts;
              players[pIdx].correctCount = (players[pIdx].correctCount || 0) + 1;
            }
            if (!vd.mainPlayerStealDeducted && vd.activePlayerId) {
              const mIdx = players.findIndex((p: any) => p.id === vd.activePlayerId);
              if (mIdx !== -1) players[mIdx].score = (players[mIdx].score || 0) - stealPts;
              vd.mainPlayerStealDeducted = true;
            }
            vd.subPhase = "REVEAL";
            oly.subPhase = "REVEAL";
            oly.phaseStartTime = Date.now();
            oly.phaseDuration = 6;
            vd.resultMessage = `⚡ CƯỚP ĐIỂM THÀNH CÔNG! ${stealer?.name || "Thí sinh"} giành +${stealPts}đ từ ${activePlayer?.name || "thí sinh chính"}! Đáp án đúng: ${currentQ?.correctAnswer || ""}`;
          } else {
            const pIdx = players.findIndex((p: any) => p.id === actorId);
            if (pIdx !== -1) {
              players[pIdx].score = (players[pIdx].score || 0) - stealPts;
            }

            const otherPlayers = players.filter((p: any) => p.id !== vd.activePlayerId && !String(p.id).startsWith("bot-"));
            const skippedIds: string[] = vd.stealSkippedPlayerIds || [];
            const doneCount = otherPlayers.filter(
              (p: any) => Boolean(vd.stealAnswers[p.id]) || skippedIds.includes(p.id)
            ).length;
            const allOtherDone =
              otherPlayers.length === 0 ||
              otherPlayers.every((p: any) => Boolean(vd.stealAnswers[p.id]) || skippedIds.includes(p.id));
            const remSec = vd.stealRemainingOnBuzz ?? 0;

            if (allOtherDone || remSec <= 0) {
              vd.subPhase = "REVEAL";
              oly.subPhase = "REVEAL";
              oly.phaseStartTime = Date.now();
              oly.phaseDuration = 6;
              vd.resultMessage = `❌ ${stealer?.name || "Thí sinh"} trả lời sai (-${stealPts}đ)! Hết lượt cướp điểm. Đáp án đúng: ${currentQ?.correctAnswer || ""}`;
            } else {
              const openAt = Date.now() + 450;
              vd.subPhase = "STEAL_OPEN";
              vd.buzzOpenAt = openAt;
              oly.subPhase = "STEAL_OPEN";
              oly.phaseStartTime = openAt;
              oly.phaseDuration = remSec;
              vd.resultMessage = `❌ ${stealer?.name || "Thí sinh"} trả lời sai (-${stealPts}đ) và mất quyền ở câu này! Chuông cướp điểm mở lại (${remSec}s) — (${doneCount}/${otherPlayers.length} đã thử/bỏ qua)`;
            }
          }
        }
      } else if (subAction === "TT_SUBMIT_ANSWER") {
        const nowMs = Date.now();
        const ttAnnounceEndMs = (oly.phaseStartTime || 0) + (oly.phaseDuration || 1.5) * 1000;
        const canAutoOpenTt =
          oly.round === "TANG_TOC" && oly.subPhase === "ANNOUNCE" && nowMs >= ttAnnounceEndMs - 50;
        if (
          oly.round === "TANG_TOC" &&
          (oly.subPhase === "OPEN" || canAutoOpenTt) &&
          !oly.isPaused &&
          !gameState.isPaused &&
          actorId
        ) {
          const ttQuestions = questions.filter((q: any) => q.round === "TANG_TOC");
          const currentQ = ttQuestions[oly.questionIndex || 0];
          if (canAutoOpenTt) {
            oly.subPhase = "OPEN";
            oly.phaseStartTime = ttAnnounceEndMs;
            oly.phaseDuration = currentQ?.timeLimit || 30;
            oly.tangToc = { answers: {} };
          }
          if (!oly.tangToc) oly.tangToc = { answers: {} };
          if (!oly.tangToc.answers) oly.tangToc.answers = {};

          if (!oly.tangToc.answers[actorId]) {
            const isCorrect =
              Boolean(body.isCorrect) ||
              (currentQ?.type === "TYPE_ANSWER" &&
                isVietnameseAnswerMatch(
                  String(body.answer || ""),
                  String(currentQ.correctAnswer || ""),
                  currentQ.acceptedAnswers
                ));
            const basePts = currentQ?.points || 40;
            const dur = oly.phaseDuration || 30;
            const elapsed = (Date.now() - (oly.phaseStartTime || Date.now())) / 1000;
            const rem = Math.max(0, dur - elapsed);
            const ratio = Math.max(0, Math.min(1, rem / Math.max(1, dur)));
            const pts = isCorrect ? Math.max(10, Math.round(basePts * (0.25 + 0.75 * ratio))) : 0;

            oly.tangToc.answers[actorId] = {
              answer: body.answer,
              isCorrect,
              points: pts,
            };

            const humanPlayers = players.filter((p: any) => !String(p.id).startsWith("bot-"));
            const allHumansAnswered =
              humanPlayers.length > 0
                ? humanPlayers.every((p: any) => Boolean(oly.tangToc.answers[p.id]))
                : Object.keys(oly.tangToc.answers).length >= Math.max(1, players.length);

            // Only apply scores & reveal once all players have submitted (or when timer expires in ADVANCE)
            if (allHumansAnswered) {
              if (!oly.tangToc.scoresApplied) {
                for (const [pid, rec] of Object.entries<any>(oly.tangToc.answers)) {
                  if (rec?.isCorrect && rec?.points > 0) {
                    const pIdx = players.findIndex((p: any) => p.id === pid);
                    if (pIdx !== -1) {
                      players[pIdx].score = (players[pIdx].score || 0) + rec.points;
                      players[pIdx].correctCount = (players[pIdx].correctCount || 0) + 1;
                    }
                  }
                }
                oly.tangToc.scoresApplied = true;
              }
              oly.subPhase = "REVEAL";
              oly.phaseStartTime = Date.now();
              oly.phaseDuration = 6;
            }
          }
        }
      } else if (subAction === "CNV_PICK_PIECE") {
        const cnvData = typeof room.cnv_data === "string" ? JSON.parse(room.cnv_data) : room.cnv_data;
        const rowsCount = cnvData?.rows?.length || 4;
        const pieceIdx = Number(body.pieceIdx ?? 0);
        const targetRowIdx = Math.min(pieceIdx, Math.max(0, rowsCount - 1));

        if (!oly.cnv) {
          oly.cnv = {
            subPhase: "PICKING",
            currentTurnIdx: 0,
            turnOrderPlayerIds: [...players]
              .sort((a: any, b: any) => (a.score || 0) - (b.score || 0))
              .map((p: any) => p.id),
            playedRowIndices: [],
            openedPieceIndices: [],
            revealedAnswerRowIndices: [],
            activeRowIndex: null,
            submittedAnswers: {},
            rowGradingResult: null,
            guessedPlayerIds: [],
            isCnvSolved: false,
            cnvWinnerPlayerId: null,
          };
        }

        const cnvState = oly.cnv;
        const turnIds: string[] =
          cnvState.turnOrderPlayerIds && cnvState.turnOrderPlayerIds.length > 0
            ? cnvState.turnOrderPlayerIds
            : [...players].sort((a: any, b: any) => (a.score || 0) - (b.score || 0)).map((p: any) => p.id);
        const expectedPlayerId = turnIds[(cnvState.currentTurnIdx || 0) % Math.max(1, turnIds.length)];

        // Only the current turn player can pick, ONLY during PICKING, and only unplayed rows
        if (
          !oly.isPaused &&
          !gameState.isPaused &&
          !cnvState.isCnvSolved &&
          cnvState.subPhase === "PICKING" &&
          actorId &&
          actorId === expectedPlayerId &&
          !(cnvState.playedRowIndices || []).includes(targetRowIdx)
        ) {
          cnvState.activeRowIndex = targetRowIdx;
          cnvState.subPhase = "ANSWERING";
          cnvState.submittedAnswers = {};
          cnvState.rowGradingResult = null;
          oly.phaseStartTime = Date.now();
          oly.phaseDuration = 20;
        }
      } else if (subAction === "CNV_SUBMIT_ANSWER") {
        const cnvData = typeof room.cnv_data === "string" ? JSON.parse(room.cnv_data) : room.cnv_data;
        const cnvState = oly.cnv;
        if (cnvState && cnvState.subPhase === "ANSWERING" && !oly.isPaused && !gameState.isPaused) {
          const rowIdx = Number(cnvState.activeRowIndex ?? 0);
          const targetRow = cnvData?.rows?.[rowIdx];
          const answerText = String(body.answer || "").trim();

          if (!cnvState.submittedAnswers) cnvState.submittedAnswers = {};
          if (actorId && cnvState.submittedAnswers[actorId] === undefined) {
            cnvState.submittedAnswers[actorId] = answerText;
          }

          // Auto-grade when all players have submitted
          const submittedCount = Object.keys(cnvState.submittedAnswers).length;
          if (submittedCount >= Math.max(1, players.length)) {
            const correctIds: string[] = [];
            if (targetRow) {
              const targetAns = normalizeCnvAnswer(String(targetRow.answer || ""));
              players.forEach((p: any, pIdx: number) => {
                const pAns = normalizeCnvAnswer(String(cnvState.submittedAnswers[p.id] || ""));
                if (targetAns.length > 0 && pAns === targetAns) {
                  correctIds.push(p.id);
                  players[pIdx].score = (players[pIdx].score || 0) + 10;
                  players[pIdx].correctCount = (players[pIdx].correctCount || 0) + 1;
                }
              });
            }

            if (!(cnvState.playedRowIndices || []).includes(rowIdx)) {
              cnvState.playedRowIndices = [...(cnvState.playedRowIndices || []), rowIdx];
            }
            if (!(cnvState.revealedAnswerRowIndices || []).includes(rowIdx)) {
              cnvState.revealedAnswerRowIndices = [...(cnvState.revealedAnswerRowIndices || []), rowIdx];
            }
            // Image piece ONLY opens if at least 1 player answered correctly!
            if (correctIds.length > 0 && !(cnvState.openedPieceIndices || []).includes(rowIdx)) {
              cnvState.openedPieceIndices = [...(cnvState.openedPieceIndices || []), rowIdx];
            }

            cnvState.rowGradingResult = {
              rowIndex: rowIdx,
              correctPlayerIds: correctIds,
              submitted: true,
            };
            cnvState.subPhase = "RESULT";
            oly.phaseStartTime = Date.now();
            oly.phaseDuration = 3;
          }
        }
      } else if (subAction === "CNV_ADVANCE") {
        const cnvData = typeof room.cnv_data === "string" ? JSON.parse(room.cnv_data) : room.cnv_data;
        const rowsCount = cnvData?.rows?.length || 4;
        if (oly.round === "VUOT_CNV" && oly.cnv && !oly.isPaused && !gameState.isPaused && !oly.cnv.isCnvSolved) {
          const cnvState = oly.cnv;
          const elapsed = (Date.now() - (oly.phaseStartTime || Date.now())) / 1000;
          if (elapsed >= (oly.phaseDuration || 0) - 0.35) {
            if (cnvState.subPhase === "PICKING") {
              // Default to smallest unplayed row index
              const played: number[] = cnvState.playedRowIndices || [];
              let smallestIdx = 0;
              for (let i = 0; i < rowsCount; i++) {
                if (!played.includes(i)) {
                  smallestIdx = i;
                  break;
                }
              }
              cnvState.activeRowIndex = smallestIdx;
              cnvState.subPhase = "ANSWERING";
              cnvState.submittedAnswers = {};
              cnvState.rowGradingResult = null;
              oly.phaseStartTime = Date.now();
              oly.phaseDuration = 20;
            } else if (cnvState.subPhase === "ANSWERING") {
              const rowIdx = Number(cnvState.activeRowIndex ?? 0);
              const targetRow = cnvData?.rows?.[rowIdx];
              const correctIds: string[] = [];
              if (targetRow) {
                const targetAns = normalizeCnvAnswer(String(targetRow.answer || ""));
                players.forEach((p: any, pIdx: number) => {
                  const pAns = normalizeCnvAnswer(String(cnvState.submittedAnswers?.[p.id] || ""));
                  if (targetAns.length > 0 && pAns === targetAns) {
                    correctIds.push(p.id);
                    players[pIdx].score = (players[pIdx].score || 0) + 10;
                  }
                });
              }
              if (!(cnvState.playedRowIndices || []).includes(rowIdx)) {
                cnvState.playedRowIndices = [...(cnvState.playedRowIndices || []), rowIdx];
              }
              if (!(cnvState.revealedAnswerRowIndices || []).includes(rowIdx)) {
                cnvState.revealedAnswerRowIndices = [...(cnvState.revealedAnswerRowIndices || []), rowIdx];
              }
              if (correctIds.length > 0 && !(cnvState.openedPieceIndices || []).includes(rowIdx)) {
                cnvState.openedPieceIndices = [...(cnvState.openedPieceIndices || []), rowIdx];
              }
              cnvState.rowGradingResult = {
                rowIndex: rowIdx,
                correctPlayerIds: correctIds,
                submitted: true,
              };
              cnvState.subPhase = "RESULT";
              oly.phaseStartTime = Date.now();
              oly.phaseDuration = 3;
            } else if (cnvState.subPhase === "RESULT") {
              const played: number[] = cnvState.playedRowIndices || [];
              const turnIds: string[] =
                cnvState.turnOrderPlayerIds && cnvState.turnOrderPlayerIds.length > 0
                  ? cnvState.turnOrderPlayerIds
                  : players.map((p: any) => p.id);
              cnvState.currentTurnIdx = ((cnvState.currentTurnIdx || 0) + 1) % Math.max(1, turnIds.length);
              cnvState.activeRowIndex = null;
              cnvState.submittedAnswers = {};
              cnvState.rowGradingResult = null;
              if (Array.isArray(cnvState.queuedCnvPlayerIds) && cnvState.queuedCnvPlayerIds.length > 0 && !cnvState.isCnvSolved) {
                cnvState.subPhase = "QUEUED_SOLVE";
                cnvState.activeCnvBuzzPlayerId = cnvState.queuedCnvPlayerIds[0];
                oly.phaseStartTime = Date.now();
                oly.phaseDuration = 20;
              } else if (played.length >= rowsCount) {
                cnvState.subPhase = "FINAL_GUESS";
                oly.phaseStartTime = Date.now();
                oly.phaseDuration = 50;
              } else {
                cnvState.subPhase = "PICKING";
                oly.phaseStartTime = Date.now();
                oly.phaseDuration = 10;
              }
            } else if (cnvState.subPhase === "QUEUED_SOLVE") {
              const timedOutId = cnvState.activeCnvBuzzPlayerId;
              const queue: string[] = Array.isArray(cnvState.queuedCnvPlayerIds)
                ? cnvState.queuedCnvPlayerIds.filter((id: string) => id !== timedOutId)
                : [];
              cnvState.queuedCnvPlayerIds = queue;
              if (timedOutId && !(cnvState.guessedPlayerIds || []).includes(timedOutId)) {
                cnvState.guessedPlayerIds = [...(cnvState.guessedPlayerIds || []), timedOutId];
              }
              const failed = players.find((p: any) => p.id === timedOutId);
              cnvState.lastGuessFeedback = `⏰ ${failed?.name || "Thí sinh"} hết 20s trả lời CNV và mất lượt giải CNV!`;

              if (queue.length > 0) {
                cnvState.activeCnvBuzzPlayerId = queue[0];
                oly.phaseStartTime = Date.now();
                oly.phaseDuration = 20;
              } else {
                cnvState.activeCnvBuzzPlayerId = null;
                if ((cnvState.guessedPlayerIds || []).length >= Math.max(1, players.length)) {
                  cnvState.subPhase = "DONE";
                  oly.phaseStartTime = Date.now();
                  oly.phaseDuration = 0;
                } else if ((cnvState.playedRowIndices || []).length >= rowsCount) {
                  cnvState.subPhase = "FINAL_GUESS";
                  oly.phaseStartTime = Date.now();
                  oly.phaseDuration = 50;
                } else {
                  cnvState.subPhase = "PICKING";
                  oly.phaseStartTime = Date.now();
                  oly.phaseDuration = 10;
                }
              }
            } else if (cnvState.subPhase === "FINAL_GUESS") {
              cnvState.subPhase = "DONE";
              cnvState.activeCnvBuzzPlayerId = null;
              cnvState.lastGuessFeedback = `⏰ Hết 50 giây! Không có thí sinh nào giải được Chướng Ngại Vật.`;
              oly.phaseStartTime = Date.now();
              oly.phaseDuration = 0;
            }
          }
        }
      } else if (subAction === "CNV_GRADE_ROW") {
        const cnvData = typeof room.cnv_data === "string" ? JSON.parse(room.cnv_data) : room.cnv_data;
        const rowIdx = Number(body.rowIndex ?? oly.cnv?.activeRowIndex ?? 0);
        const targetRow = cnvData?.rows?.[rowIdx];
        const answersMap: Record<string, string> = body.answers || {};

        if (!oly.cnv) {
          oly.cnv = {
            currentTurnIdx: 0,
            openedPieceIndices: [rowIdx],
            revealedAnswerRowIndices: [],
            activeRowIndex: rowIdx,
            rowGradingResult: null,
            guessedPlayerIds: [],
            isCnvSolved: false,
            cnvWinnerPlayerId: null,
          };
        }

        const correctIds: string[] = [];
        if (targetRow) {
          const targetAns = normalizeCnvAnswer(String(targetRow.answer || ""));
          players.forEach((p: any, pIdx: number) => {
            const pAns = normalizeCnvAnswer(String(answersMap[p.id] || ""));
            if (targetAns.length > 0 && pAns === targetAns) {
              correctIds.push(p.id);
              players[pIdx].score = (players[pIdx].score || 0) + 10;
            }
          });
        }

        if (!oly.cnv.revealedAnswerRowIndices.includes(rowIdx)) {
          oly.cnv.revealedAnswerRowIndices.push(rowIdx);
        }
        oly.cnv.rowGradingResult = {
          rowIndex: rowIdx,
          correctPlayerIds: correctIds,
          submitted: true,
        };
        if (players.length > 0) {
          oly.cnv.currentTurnIdx = ((oly.cnv.currentTurnIdx || 0) + 1) % players.length;
        }
      } else if (subAction === "CNV_QUEUE_BUZZ") {
        if (
          oly.round === "VUOT_CNV" &&
          oly.cnv &&
          !oly.isPaused &&
          !gameState.isPaused &&
          !oly.cnv.isCnvSolved &&
          oly.cnv.subPhase !== "DONE" &&
          oly.cnv.subPhase !== "FINAL_GUESS" &&
          actorId
        ) {
          if (!Array.isArray(oly.cnv.queuedCnvPlayerIds)) oly.cnv.queuedCnvPlayerIds = [];
          if (
            !(oly.cnv.guessedPlayerIds || []).includes(actorId) &&
            !oly.cnv.queuedCnvPlayerIds.includes(actorId)
          ) {
            oly.cnv.queuedCnvPlayerIds.push(actorId);
            if (oly.cnv.subPhase === "PICKING") {
              oly.cnv.subPhase = "QUEUED_SOLVE";
              oly.cnv.activeCnvBuzzPlayerId = oly.cnv.queuedCnvPlayerIds[0];
              oly.phaseStartTime = Date.now();
              oly.phaseDuration = 20;
            }
          }
        }
      } else if (subAction === "CNV_SOLVE") {
        const cnvData = typeof room.cnv_data === "string" ? JSON.parse(room.cnv_data) : room.cnv_data;
        const guess = normalizeCnvAnswer(String(body.guess || ""));
        const targetKeyword = normalizeCnvAnswer(String(cnvData?.mainKeyword || body.fallbackKeyword || ""));
        if (!oly.cnv) {
          oly.cnv = {
            subPhase: "PICKING",
            currentTurnIdx: 0,
            turnOrderPlayerIds: [...players].sort((a: any, b: any) => (a.score || 0) - (b.score || 0)).map((p: any) => p.id),
            playedRowIndices: [],
            openedPieceIndices: [],
            revealedAnswerRowIndices: [],
            activeRowIndex: null,
            submittedAnswers: {},
            rowGradingResult: null,
            guessedPlayerIds: [],
            queuedCnvPlayerIds: [],
            activeCnvBuzzPlayerId: null,
            isCnvSolved: false,
            cnvWinnerPlayerId: null,
          };
        }

        if (oly.cnv.isCnvSolved || oly.cnv.subPhase === "DONE") {
          // Already solved or ended
        } else if (
          oly.cnv.subPhase === "QUEUED_SOLVE" &&
          oly.cnv.activeCnvBuzzPlayerId &&
          actorId !== oly.cnv.activeCnvBuzzPlayerId
        ) {
          return NextResponse.json(
            { success: false, message: "Đang tới lượt thí sinh khác trả lời CNV!" },
            { status: 403 }
          );
        } else if (actorId && (oly.cnv.guessedPlayerIds || []).includes(actorId)) {
          // Player already used their 1 CNV guess
        } else {
          const openedCount = (oly.cnv.openedPieceIndices || []).length;
          const pts =
            openedCount === 0 ? 80 : openedCount === 1 ? 60 : openedCount === 2 ? 50 : openedCount === 3 ? 40 : openedCount === 4 ? 30 : 20;

          if (actorId && !oly.cnv.guessedPlayerIds.includes(actorId)) {
            oly.cnv.guessedPlayerIds.push(actorId);
          }
          if (Array.isArray(oly.cnv.queuedCnvPlayerIds) && actorId) {
            oly.cnv.queuedCnvPlayerIds = oly.cnv.queuedCnvPlayerIds.filter((id: string) => id !== actorId);
          }

          if (targetKeyword && guess === targetKeyword && actorId) {
            const pIdx = players.findIndex((p: any) => p.id === actorId);
            if (pIdx !== -1) {
              players[pIdx].score = (players[pIdx].score || 0) + pts;
              players[pIdx].correctCount = (players[pIdx].correctCount || 0) + 1;
            }
            const winner = players.find((p: any) => p.id === actorId);
            oly.cnv.isCnvSolved = true;
            oly.cnv.cnvWinnerPlayerId = actorId;
            oly.cnv.activeCnvBuzzPlayerId = null;
            oly.cnv.subPhase = "DONE";
            oly.cnv.lastGuessFeedback = `🎉 ${winner?.name || "Thí sinh"} đã giải thành công CNV (+${pts}đ)!`;
          } else {
            const failed = players.find((p: any) => p.id === actorId);
            oly.cnv.lastGuessFeedback = `❌ ${failed?.name || "Thí sinh"} đoán sai CNV và đã hết lượt giải CNV!`;
            if ((oly.cnv.guessedPlayerIds || []).length >= Math.max(1, players.length)) {
              oly.cnv.activeCnvBuzzPlayerId = null;
              oly.cnv.subPhase = "DONE";
            } else if (oly.cnv.subPhase === "QUEUED_SOLVE") {
              const queue: string[] = oly.cnv.queuedCnvPlayerIds || [];
              if (queue.length > 0) {
                oly.cnv.activeCnvBuzzPlayerId = queue[0];
                oly.phaseStartTime = Date.now();
                oly.phaseDuration = 20;
              } else {
                oly.cnv.activeCnvBuzzPlayerId = null;
                const playedCount = (oly.cnv.playedRowIndices || []).length;
                const rowsCount = cnvData?.rows?.length || 4;
                if (playedCount >= rowsCount) {
                  oly.cnv.subPhase = "FINAL_GUESS";
                  oly.phaseStartTime = Date.now();
                  oly.phaseDuration = 50;
                } else {
                  oly.cnv.subPhase = "PICKING";
                  oly.phaseStartTime = Date.now();
                  oly.phaseDuration = 10;
                }
              }
            }
          }
        }
      } else if (subAction === "ADD_SCORE" && actorId && typeof delta === "number") {
        const pIdx = players.findIndex((p: any) => p.id === actorId);
        if (pIdx !== -1) {
          players[pIdx].score = (players[pIdx].score || 0) + delta;
        }
      }

      if (oly.round === "FINISHED") {
        await saveMatchToLeaderboard(room, players, gameState, questions);
      }

      await query("UPDATE live_rooms SET game_state = $1, players = $2 WHERE id = $3", [
        JSON.stringify(gameState),
        JSON.stringify(players),
        roomId,
      ]);

      return NextResponse.json({
        success: true,
        serverTime: Date.now(),
        action: "OLYMPIA_ACTION",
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
          await saveMatchToLeaderboard(room, players, nextGameState, questions);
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
          ...(room.format === "OLYMPIA"
            ? {
                olympia: {
                  round: "KHOI_DONG",
                  questionIndex: 0,
                  subPhase: "ANNOUNCE",
                  phaseStartTime: Date.now(),
                  phaseDuration: 1.5,
                  mainRemainingOnBuzz: 20,
                  answeringPlayerId: null,
                  attemptedPlayerIds: [],
                  winnerPlayerId: null,
                  selectedOption: null,
                  statusMessage: null,
                  isPaused: false,
                },
              }
            : {}),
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
          await saveMatchToLeaderboard(room, players, nextGameState, questions);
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
      // Player joins or rejoins within 5-minute window
      const now = Date.now();
      delete gameState.emptySince;
      pruneExpiredLeftPlayers(gameState, now);

      const newPlayer = {
        id: player?.id || `p-${now}`,
        name: player?.name || "Người chơi",
        school: player?.school || "Thí sinh",
        avatar: player?.avatar || "⚡",
        score: 0,
        podiumIndex: players.length,
        color: ["#0284C7", "#6366F1", "#F59E0B", "#10B981"][players.length % 4],
        isHost: false,
      };

      // Check if player was in leftPlayers within 5 minutes (restore score & host status)
      let restoredPlayer: any = null;
      if (gameState.leftPlayers && typeof gameState.leftPlayers === "object") {
        const directEntry = gameState.leftPlayers[newPlayer.id];
        if (directEntry?.player && now - directEntry.leftAt <= PLAYER_REJOIN_TTL_MS) {
          restoredPlayer = directEntry.player;
          delete gameState.leftPlayers[newPlayer.id];
        } else {
          for (const [k, entry] of Object.entries<any>(gameState.leftPlayers)) {
            if (
              entry?.player &&
              now - entry.leftAt <= PLAYER_REJOIN_TTL_MS &&
              entry.player.name === newPlayer.name &&
              newPlayer.name !== "Người chơi" &&
              newPlayer.name !== "Thí sinh mới"
            ) {
              restoredPlayer = entry.player;
              delete gameState.leftPlayers[k];
              break;
            }
          }
        }
      }

      // Check if player already in room
      const existingIdx = players.findIndex((p: any) => p.id === newPlayer.id || p.name === newPlayer.name);
      if (existingIdx === -1) {
        if (restoredPlayer) {
          players.push({
            ...restoredPlayer,
            id: newPlayer.id,
            name: player?.name || restoredPlayer.name,
            avatar: player?.avatar || restoredPlayer.avatar,
          });
        } else {
          players.push(newPlayer);
        }
      } else {
        players[existingIdx] = {
          ...players[existingIdx],
          ...newPlayer,
          score: players[existingIdx].score ?? 0,
          isHost: players[existingIdx].isHost ?? false,
        };
      }

      await query("UPDATE live_rooms SET players = $1, game_state = $2 WHERE id = $3", [
        JSON.stringify(players),
        JSON.stringify(gameState),
        roomId,
      ]);

      return NextResponse.json({
        success: true,
        action: "JOIN",
        players,
        gameState,
        rejoined: Boolean(restoredPlayer),
        status: room.status,
      });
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
      const leaveRes = await handlePlayerLeave(roomId, playerId);
      return NextResponse.json({
        success: true,
        action: "LEAVE",
        deleted: leaveRes.deleted,
        players: leaveRes.players,
      });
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

