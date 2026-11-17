"use client";

import React from "react";
import { useGameStore } from "@/features/game/stores/useGameStore";
import { RoundTabBar } from "@/features/game/components/RoundTabBar";
import { PlayerCardsBar } from "@/features/game/components/PlayerCardsBar";
import { KhoiDongRoundView } from "@/features/game/components/KhoiDongRoundView";
import { VuotCNVRoundView } from "@/features/game/components/VuotCNVRoundView";
import { TangTocRoundView } from "@/features/game/components/TangTocRoundView";
import { VeDichRoundView } from "@/features/game/components/VeDichRoundView";
import { Trophy, RotateCcw, Award, Sparkles } from "lucide-react";
import Link from "next/link";
import { sound } from "@/lib/sound";

interface Olympia2DArenaViewProps {
  roomTitle: string;
  onExit?: () => void;
}

export const Olympia2DArenaView: React.FC<Olympia2DArenaViewProps> = ({ roomTitle, onExit }) => {
  const currentRound = useGameStore((s) => s.currentRound);
  const resetGame = useGameStore((s) => s.resetGame);

  return (
    <div className="w-full flex flex-col gap-4 pb-12">
      {/* --- TOP 2D OLYMPIA HEADER BAR --- */}
      <div className="bg-white/95 rounded-2xl border border-sky-100 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-400 to-yellow-300 flex items-center justify-center text-xl shadow-md border border-amber-300">
            👑
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                Format Olympia 2D
              </span>
              <span className="text-xs text-slate-400">•</span>
              <h1 className="text-sm sm:text-base font-black text-slate-900 tracking-tight">
                {roomTitle}
              </h1>
            </div>
            <p className="text-xs text-slate-500">
              Giao diện 2D trực quan • 4 Vòng thi chính thức • Chuẩn thể thức VTV
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              if (confirm("Làm mới trận đấu và đặt lại điểm số?")) {
                resetGame();
              }
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Làm mới
          </button>

          <Link
            href="/game/result/match-2026-chungket"
            onClick={() => sound.playClick()}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-sm transition-all"
          >
            <Award className="w-3.5 h-3.5" /> Bục Vinh Danh
          </Link>
        </div>
      </div>

      {/* --- 4 ROUNDS TAB SELECTOR --- */}
      <RoundTabBar />

      {/* --- 4 CONTESTANT 2D STATUS CARDS --- */}
      <PlayerCardsBar />

      {/* --- ACTIVE ROUND VIEW --- */}
      <div className="w-full">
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
              👑 Xem Lễ Trao Vòng Nguyệt Quế & Bảng Xếp Hạng
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};
