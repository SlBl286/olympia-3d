"use client";

import React from "react";
import Link from "next/link";
import { useGameStore } from "@/features/game/stores/useGameStore";
import { RoundTabBar } from "@/features/game/components/RoundTabBar";
import { PlayerCardsBar } from "@/features/game/components/PlayerCardsBar";
import { KhoiDongRoundView } from "@/features/game/components/KhoiDongRoundView";
import { VuotCNVRoundView } from "@/features/game/components/VuotCNVRoundView";
import { TangTocRoundView } from "@/features/game/components/TangTocRoundView";
import { VeDichRoundView } from "@/features/game/components/VeDichRoundView";
import { Trophy, RotateCcw, Award, Sparkles, HelpCircle, ArrowLeft } from "lucide-react";
import { sound } from "@/lib/sound";

export default function GameArenaPage() {
  const currentRound = useGameStore((s) => s.currentRound);
  const gameTitle = useGameStore((s) => s.gameTitle);
  const resetGame = useGameStore((s) => s.resetGame);

  return (
    <div className="flex-1 flex flex-col bg-slate-50/50 pb-16">
      {/* --- TOP ARENA CONTROLS BAR --- */}
      <div className="bg-white/95 backdrop-blur border-b border-sky-100 px-4 py-3 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/rooms"
              onClick={() => sound.playClick()}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 border border-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              title="Rời đấu trường"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Rời phòng</span>
            </Link>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center font-bold">
                <Trophy className="w-4 h-4 text-sky-700" />
              </div>
              <div>
                <h1 className="text-sm font-black text-slate-900 tracking-tight">{gameTitle}</h1>
                <p className="text-[10px] text-slate-500 font-semibold">
                  Đấu Trường Olympia • 4 Vòng Thi Trực Tiếp
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Reset Game Button */}
            <button
              onClick={() => {
                if (confirm("Bạn có chắc chắn muốn làm mới điểm số và bắt đầu lại trận đấu?")) {
                  resetGame();
                }
              }}
              title="Khởi động lại trận đấu"
              className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 border border-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Làm mới</span>
            </button>

            {/* Victory Podium Direct Link */}
            <Link
              href="/game/result/match-2026-chungket"
              onClick={() => sound.playClick()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-sm transition-all"
            >
              <Award className="w-3.5 h-3.5" />
              <span>Bục Vinh Danh</span>
            </Link>
          </div>
        </div>
      </div>

      {/* --- 4 ROUNDS TAB SELECTOR --- */}
      <RoundTabBar />

      {/* --- 4 CONTESTANT PODIUM CARDS --- */}
      <PlayerCardsBar />

      {/* --- ACTIVE ROUND QUESTION & ENGINE INTERACTION --- */}
      <div className="max-w-7xl mx-auto px-4 w-full mt-2">
        {currentRound === "KHOI_DONG" && <KhoiDongRoundView />}
        {currentRound === "VUOT_CNV" && <VuotCNVRoundView />}
        {currentRound === "TANG_TOC" && <TangTocRoundView />}
        {currentRound === "VE_DICH" && <VeDichRoundView />}
        {currentRound === "FINISHED" && (
          <div className="p-8 text-center bg-white rounded-3xl border border-amber-200 shadow-xl flex flex-col items-center">
            <Sparkles className="w-16 h-16 text-amber-500 mb-3 animate-spin" />
            <h2 className="text-2xl font-black text-slate-900 mb-2">
              TRẬN ĐẤU ĐÃ KẾT THÚC THÀNH CÔNG RỰC RỠ!
            </h2>
            <p className="text-sm text-slate-600 max-w-md mb-6">
              Vòng Nguyệt Quế và Cúp Vô Địch đang chờ đón tân vương leo núi. Hãy mở bục vinh
              danh để chiêm ngưỡng khoảnh khắc vinh quang.
            </p>
            <Link
              href="/game/result/match-2026-chungket"
              className="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-400 text-amber-950 font-black text-sm shadow-xl shadow-amber-500/25 hover:scale-105 transition-all"
            >
              👑 Xem Lễ Trao Vòng Nguyệt Quế
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

