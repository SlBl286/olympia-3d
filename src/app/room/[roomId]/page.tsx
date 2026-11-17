"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useRoomStore } from "@/features/rooms/stores/useRoomStore";
import { useGameStore } from "@/features/game/stores/useGameStore";
import { StandardQuiz2DView } from "@/features/game/components/StandardQuiz2DView";
import { Olympia2DArenaView } from "@/features/game/components/Olympia2DArenaView";
import { ArrowLeft, HelpCircle } from "lucide-react";
import Link from "next/link";
import { sound } from "@/lib/sound";

export default function ActiveRoomPage() {
  const params = useParams();
  const router = useRouter();
  const roomId = params?.roomId as string;

  const getRoomById = useRoomStore((s) => s.getRoomById);
  const getRoomByCode = useRoomStore((s) => s.getRoomByCode);

  const [room, setRoom] = useState(getRoomById(roomId) || getRoomByCode(roomId));

  // Sync to Olympia store if format is Olympia
  useEffect(() => {
    if (room && room.format === "OLYMPIA") {
      useGameStore.setState({
        gameId: room.id,
        gameTitle: room.title,
        questions: room.questions,
        cnv: room.cnvData || useGameStore.getState().cnv,
        players: room.players,
        currentRound: "KHOI_DONG",
      });
    }
  }, [room]);

  if (!room) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-slate-50 text-center">
        <div className="w-16 h-16 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center text-2xl mb-4">
          ⚠️
        </div>
        <h2 className="text-xl font-black text-slate-900 mb-2">Không tìm thấy phòng thi</h2>
        <p className="text-xs text-slate-500 max-w-sm mb-6">
          Mã phòng hoặc đường dẫn không hợp lệ. Vui lòng kiểm tra lại mã PIN phòng thi.
        </p>
        <Link
          href="/rooms"
          className="px-5 py-2.5 rounded-xl bg-sky-500 text-white font-bold text-xs shadow-md"
        >
          Quay lại danh sách phòng
        </Link>
      </div>
    );
  }

  return (
    <div className="flex-1 bg-slate-50/70 py-6 px-4">
      <div className="max-w-6xl mx-auto flex flex-col gap-4">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between">
          <Link
            href="/rooms"
            onClick={() => sound.playClick()}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Danh sách phòng thi
          </Link>
          <span className="text-xs font-mono font-bold text-slate-400">PIN: {room.code}</span>
        </div>

        {/* Dynamic View based on Format */}
        {room.format === "STANDARD" ? (
          <StandardQuiz2DView
            questions={room.questions}
            roomTitle={room.title}
            timePerQuestion={room.timePerQuestion}
            onExit={() => router.push("/rooms")}
          />
        ) : (
          <Olympia2DArenaView roomTitle={room.title} onExit={() => router.push("/rooms")} />
        )}
      </div>
    </div>
  );
}

