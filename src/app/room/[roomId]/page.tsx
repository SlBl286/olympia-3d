"use client";

import React, { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { useRoomStore } from "@/features/rooms/stores/useRoomStore";
import { useGameStore } from "@/features/game/stores/useGameStore";
import { useAuthStore } from "@/features/auth/stores/useAuthStore";
import { StandardQuiz2DView } from "@/features/game/components/StandardQuiz2DView";
import { Olympia2DArenaView } from "@/features/game/components/Olympia2DArenaView";
import { LobbyView } from "@/features/rooms/components/LobbyView";
import { ArrowLeft, Loader2 } from "lucide-react";
import Link from "next/link";
import { sound } from "@/lib/sound";

export default function ActiveRoomPage() {
  const params = useParams();
  const router = useRouter();
  const roomId = params?.roomId as string;

  const user = useAuthStore((s) => s.user);
  const guestName = useAuthStore((s) => s.guestName);

  const getRoomById = useRoomStore((s) => s.getRoomById);
  const getRoomByCode = useRoomStore((s) => s.getRoomByCode);

  const [room, setRoom] = useState<any>(getRoomById(roomId) || getRoomByCode(roomId) || null);
  const [roomStatus, setRoomStatus] = useState<"WAITING" | "PLAYING" | "FINISHED">(
    room?.status || "WAITING"
  );
  const [playersList, setPlayersList] = useState<any[]>(room?.players || []);
  const [isLoading, setIsLoading] = useState(!room);
  const joinedRef = useRef(false);

  // Load and poll live room from API
  useEffect(() => {
    let isMounted = true;

    async function fetchRoom() {
      try {
        const res = await fetch(`/api/rooms?id=${roomId}`);
        const data = await res.json();
        if (data.success && data.data && isMounted) {
          setRoom(data.data);
          setRoomStatus(data.data.status);
          setPlayersList(data.data.players || []);

          // Automatically auto-join player to live room if not yet joined
          if (!joinedRef.current) {
            joinedRef.current = true;
            const myName = user?.username || guestName || "Thí sinh";
            const myId = user?.id || `contestant-${Date.now()}`;
            const myAvatar = user?.avatar || "⚡";

            // If player isn't in players list, send JOIN request
            const exists = (data.data.players || []).some(
              (p: any) => p.id === myId || p.name === myName
            );
            if (!exists) {
              fetch("/api/rooms", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  action: "JOIN",
                  roomId: data.data.id,
                  player: {
                    id: myId,
                    name: myName,
                    avatar: myAvatar,
                  },
                }),
              })
                .then((r) => r.json())
                .then((resData) => {
                  if (resData.success && resData.players && isMounted) {
                    setPlayersList(resData.players);
                  }
                })
                .catch(() => {});
            }
          }
        }
      } catch {
        // fallback to local room
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    fetchRoom();

    // Polling when room is in WAITING lobby mode (like Quiz.com / Kahoot)
    const interval = setInterval(() => {
      if (roomStatus === "WAITING") {
        fetchRoom();
      }
    }, 2500);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [roomId, roomStatus, user?.id, user?.username, guestName]);

  // Sync to Olympia store if format is Olympia
  useEffect(() => {
    if (room && room.format === "OLYMPIA") {
      useGameStore.setState({
        gameId: room.id,
        gameTitle: room.title,
        questions: room.questions,
        cnv: room.cnvData || useGameStore.getState().cnv,
        players: playersList.length > 0 ? playersList : useGameStore.getState().players,
        currentRound: "KHOI_DONG",
      });
    }
  }, [room, playersList]);

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-[#FDFBF7] text-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-black" />
        <span className="text-xs font-black text-slate-700">Đang tải thông tin phòng thi...</span>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-[#FDFBF7] text-center">
        <h2 className="text-xl font-black text-slate-900 mb-2">Không tìm thấy phòng thi</h2>
        <p className="text-xs text-slate-500 max-w-sm mb-6">
          Mã phòng hoặc đường dẫn không hợp lệ. Vui lòng kiểm tra lại mã PIN phòng thi.
        </p>
        <Link
          href="/rooms"
          className="px-5 py-2.5 rounded-full bg-[#C7F284] text-black font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000]"
        >
          Quay lại danh sách phòng
        </Link>
      </div>
    );
  }

  // Host detection logic
  const isHost =
    Boolean(user?.id && room.hostId === user.id) ||
    room.hostName === (user?.username || guestName) ||
    room.hostName === "Chủ phòng" ||
    !room.hostId;

  // Host triggers game start
  const handleStartGame = async () => {
    setRoomStatus("PLAYING");
    try {
      await fetch("/api/rooms", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "START", roomId: room.id }),
      });
    } catch {
      // ignore
    }
  };

  // Host adds simulated bot contestant
  const handleAddBot = async () => {
    try {
      const res = await fetch("/api/rooms", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "ADD_BOT", roomId: room.id }),
      });
      const data = await res.json();
      if (data.success && data.players) {
        setPlayersList(data.players);
      }
    } catch {
      const bot = {
        id: `bot-${Date.now()}`,
        name: `Thí sinh ${playersList.length + 1}`,
        avatar: "🚀",
        score: 0,
      };
      setPlayersList([...playersList, bot]);
    }
  };

  return (
    <div className="flex-1 bg-[#FDFBF7] py-6 px-4">
      <div className="max-w-5xl mx-auto flex flex-col gap-4">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between">
          <Link
            href="/rooms"
            onClick={() => sound.playClick()}
            className="inline-flex items-center gap-1.5 text-xs font-black text-slate-600 hover:text-black transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Danh sách phòng
          </Link>
          <span className="text-xs font-mono font-black text-slate-700 bg-[#FFB74D] px-3.5 py-1 rounded-full border-2 border-black shadow-[1px_2px_0px_#000]">
            PIN: {room.code}
          </span>
        </div>

        {/* 1. LOBBY STATE (Chờ mọi người vào rồi chủ phòng ấn Bắt đầu như quiz.com) */}
        {roomStatus === "WAITING" ? (
          <LobbyView
            room={{ ...room, players: playersList }}
            isHost={isHost}
            onStartGame={handleStartGame}
            onAddBot={handleAddBot}
          />
        ) : room.format === "STANDARD" ? (
          /* 2. ACTIVE QUIZ (Format Trắc Nghiệm) */
          <StandardQuiz2DView
            questions={room.questions}
            roomTitle={room.title}
            timePerQuestion={room.timePerQuestion}
            roomId={room.id}
            onExit={() => router.push("/rooms")}
          />
        ) : (
          /* 3. ACTIVE OLYMPIA (Format Olympia) */
          <Olympia2DArenaView roomTitle={room.title} onExit={() => router.push("/rooms")} />
        )}
      </div>
    </div>
  );
}
