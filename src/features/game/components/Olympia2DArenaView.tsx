"use client";

import React, { useState } from "react";
import { useGameStore } from "@/features/game/stores/useGameStore";
import { useAuthStore } from "@/features/auth/stores/useAuthStore";
import { RoundTabBar } from "@/features/game/components/RoundTabBar";
import { PlayerCardsBar } from "@/features/game/components/PlayerCardsBar";
import { KhoiDongRoundView } from "@/features/game/components/KhoiDongRoundView";
import { VuotCNVRoundView } from "@/features/game/components/VuotCNVRoundView";
import { TangTocRoundView } from "@/features/game/components/TangTocRoundView";
import { VeDichRoundView } from "@/features/game/components/VeDichRoundView";
import { Trophy, RotateCcw, Award, Sparkles, LogIn, CheckCircle2, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { sound } from "@/lib/sound";
import { cn } from "@/lib/utils";

interface Olympia2DArenaViewProps {
  roomTitle: string;
  onExit?: () => void;
}

export const Olympia2DArenaView: React.FC<Olympia2DArenaViewProps> = ({ roomTitle, onExit }) => {
  const currentRound = useGameStore((s) => s.currentRound);
  const resetGame = useGameStore((s) => s.resetGame);
  const players = useGameStore((s) => s.players);
  const gameId = useGameStore((s) => s.gameId);

  const user = useAuthStore((s) => s.user);
  const guestName = useAuthStore((s) => s.guestName);
  const openAuthModal = useAuthStore((s) => s.openAuthModal);

  const [savedStatus, setSavedStatus] = useState<{ saved: boolean; message: string } | null>(null);

  const ranked = [...players].sort((a, b) => b.score - a.score);
  const champion = ranked[0] || players[0];

  const handleSaveToLeaderboard = async () => {
    sound.playClick();
    try {
      const res = await fetch("/api/leaderboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user?.id || null,
          username: user ? user.username : champion.name,
          roomId: gameId,
          roomTitle,
          format: "OLYMPIA",
          score: champion.score,
          accuracy: 85,
          highestStreak: 4,
        }),
      });
      const data = await res.json();
      setSavedStatus({
        saved: data.saved,
        message: data.message,
      });
      if (data.saved) sound.playCorrect();
    } catch {
      // ignore
    }
  };

  return (
    <div className="w-full flex flex-col gap-4 pb-12">
      {/* --- TOP 2D OLYMPIA HEADER BAR --- */}
      <div className="bg-[#FFFDF9] rounded-3xl border-[2.5px] border-black p-4 shadow-[3px_4px_0px_#000] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#FFB74D] border-2 border-black flex items-center justify-center text-xl shadow-[2px_2px_0px_#000]">
            👑
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase text-black bg-[#C7F284] px-2.5 py-0.5 rounded-full border border-black shadow-[1px_1px_0px_#000]">
                Format Olympia 2D
              </span>
              <span className="text-xs text-slate-400">•</span>
              <h1 className="text-sm sm:text-base font-black text-slate-900 tracking-tight">
                {roomTitle}
              </h1>
            </div>
            <p className="text-xs text-slate-500 font-semibold">
              Giao diện 2D trực quan • 4 Vòng thi chính thức • Chuẩn thể thức VTV
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              if (confirm("Làm mới trận đấu và đặt lại điểm số?")) {
                resetGame();
                setSavedStatus(null);
              }
            }}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border-2 border-black text-xs font-black hover:bg-slate-50 transition-colors shadow-[1px_2px_0px_#000]"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Làm mới
          </button>

          <Link
            href="/leaderboard"
            onClick={() => sound.playClick()}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFB74D] text-black text-xs font-black border-2 border-black shadow-[2px_2px_0px_#000] transition-all"
          >
            <Trophy className="w-3.5 h-3.5" /> Bảng Xếp Hạng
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
          <div className="p-8 text-center bg-[#FFFDF9] rounded-3xl border-[3px] border-black shadow-[6px_7px_0px_#000] flex flex-col items-center animate-scaleUp">
            <div className="w-20 h-20 rounded-full bg-[#FFB74D] border-2 border-black flex items-center justify-center text-4xl shadow-[3px_3px_0px_#000] mb-4 animate-bounce">
              👑
            </div>

            <span className="text-xs font-black uppercase text-black bg-[#C7F284] px-3.5 py-1 rounded-full border-2 border-black shadow-[1px_1px_0px_#000] mb-2">
              TRẬN ĐẤU HOÀN TẤT
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mb-2">
              QUÁN QUÂN: {champion?.name} ({champion?.score} ĐIỂM)
            </h2>
            <p className="text-xs text-slate-600 max-w-md mb-6">
              Các nhà leo núi đã xuất sắc chinh phục đỉnh núi tri thức qua 4 vòng thi đầy kịch tính!
            </p>

            {/* Save to Leaderboard Action & Status */}
            <div className="w-full max-w-md mb-6">
              {!savedStatus ? (
                <button
                  onClick={handleSaveToLeaderboard}
                  className="w-full py-3 rounded-full bg-[#C7F284] text-black font-black text-sm border-2 border-black shadow-[3px_4px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center gap-2"
                >
                  <Trophy className="w-4 h-4" /> Lưu điểm Quán quân vào Bảng Xếp Hạng
                </button>
              ) : (
                <div
                  className={cn(
                    "p-4 rounded-2xl border-2 border-black text-xs font-bold text-left flex items-start gap-2 shadow-[2px_2px_0px_#000]",
                    savedStatus.saved ? "bg-[#C7F284]/40" : "bg-[#FFA39E]/40"
                  )}
                >
                  {savedStatus.saved ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                  ) : (
                    <ShieldAlert className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1">
                    <p className="leading-relaxed">{savedStatus.message}</p>
                    {!user && (
                      <button
                        onClick={() => openAuthModal("LOGIN")}
                        className="mt-2 px-4 py-1.5 rounded-full bg-[#C7F284] text-black font-black text-xs border-2 border-black shadow-[1px_1px_0px_#000]"
                      >
                        Đăng nhập ngay
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/game/result/match-2026-chungket"
                className="px-6 py-3 rounded-full bg-[#FFB74D] text-black font-black text-xs border-2 border-black shadow-[2px_3px_0px_#000] hover:scale-105 transition-all"
              >
                👑 Xem Chi Tiết Bục Vinh Danh & Thống Kê
              </Link>
              <Link
                href="/leaderboard"
                className="px-6 py-3 rounded-full bg-[#C7F284] text-black font-black text-xs border-2 border-black shadow-[2px_3px_0px_#000] hover:scale-105 transition-all flex items-center gap-1.5"
              >
                <Trophy className="w-3.5 h-3.5" /> Xem Bảng Xếp Hạng Toàn Quốc
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
