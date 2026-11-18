"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useGameStore } from "@/features/game/stores/useGameStore";
import { DynamicPodiumScene } from "@/components/scenes/DynamicPodiumScene";
import { sound } from "@/lib/sound";
import { playConfetti } from "@/lib/utils";
import { Trophy, Award, Sparkles, RotateCcw, ArrowLeft, Share2, Medal } from "lucide-react";

export default function GameResultPage() {
  const players = useGameStore((s) => s.players);
  const gameTitle = useGameStore((s) => s.gameTitle);
  const resetGame = useGameStore((s) => s.resetGame);

  const ranked = [...players].sort((a, b) => b.score - a.score);
  const champion = ranked[0] || players[0];

  useEffect(() => {
    sound.playVictory();
    playConfetti();
  }, []);

  return (
    <div className="flex-1 flex flex-col bg-slate-50 pb-20">
      {/* Top Banner */}
      <div className="bg-white/95 backdrop-blur border-b border-sky-100 px-4 py-4 sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/game"
              className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 border border-slate-200 text-xs font-semibold"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                  Lễ Trao Vòng Nguyệt Quế
                </span>
                <span className="text-xs text-slate-400">•</span>
                <span className="text-xs font-bold text-slate-600">{gameTitle}</span>
              </div>
              <h1 className="text-lg font-black text-slate-900">
                VINH DANH NHÀ LEO NÚI XUẤT SẮC NHẤT
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                sound.playVictory();
                playConfetti();
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-100 text-amber-900 text-xs font-black border border-amber-300 hover:bg-amber-200 transition-all shadow-sm"
            >
              <Sparkles className="w-4 h-4 text-amber-600" /> Bắn pháo hoa
            </button>

            <Link
              href="/game"
              onClick={() => resetGame()}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold shadow-md transition-all"
            >
              <RotateCcw className="w-4 h-4" /> Đấu trận mới
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 w-full pt-6 flex flex-col gap-8">
        {/* --- 3D PODIUM SCENE CONTAINER --- */}
        <div className="relative w-full h-[460px] sm:h-[540px] lg:h-[620px] rounded-3xl overflow-hidden bg-gradient-to-b from-amber-50/60 via-slate-100/50 to-sky-50/80 border border-amber-200 shadow-2xl">
          {/* Header Tag */}
          <div className="absolute top-4 left-4 z-20 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 backdrop-blur border border-amber-300 text-amber-950 text-xs font-black shadow-md pointer-events-none">
            <Trophy className="w-4 h-4 text-amber-500 fill-amber-400" />
            <span>Bục Vinh Danh 3D • Kéo để xoay 360 độ</span>
          </div>

          {/* Champion Floating Overlay */}
          <div className="absolute bottom-4 left-4 right-4 sm:right-auto z-20 p-4 rounded-2xl bg-white/90 backdrop-blur border border-amber-200/90 shadow-xl flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-400 to-yellow-200 flex items-center justify-center text-3xl shadow-inner border border-amber-300">
              👑
            </div>
            <div>
              <div className="text-[11px] font-black uppercase tracking-wider text-amber-600">
                Quán quân Đường lên đỉnh Olympia
              </div>
              <h2 className="text-base font-black text-slate-900">{champion?.name}</h2>
              <p className="text-xs text-slate-500 font-medium">{champion?.school}</p>
            </div>
            <div className="ml-auto pl-4 border-l border-slate-200 text-right">
              <div className="text-2xl font-black text-amber-600">{champion?.score}</div>
              <div className="text-[10px] font-bold text-slate-400 uppercase">Tổng điểm</div>
            </div>
          </div>

          {/* The Real 3D Canvas */}
          <DynamicPodiumScene />
        </div>

        {/* --- DETAILED SCOREBOARD & RANKINGS --- */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-lg flex flex-col gap-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                <Medal className="w-5 h-5 text-amber-500" /> Bảng Xếp Hạng Chung Cuộc
              </h3>
              <p className="text-xs text-slate-500">
                Kết quả tổng kết sau 4 vòng thi đầy kịch tính của các nhà leo núi.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {ranked.map((player, idx) => {
              const isFirst = idx === 0;
              const isSecond = idx === 1;
              const isThird = idx === 2;

              return (
                <div
                  key={player.id}
                  className={`p-5 rounded-2xl border transition-all flex flex-col justify-between ${
                    isFirst
                      ? "bg-gradient-to-b from-amber-50/80 to-yellow-50/40 border-amber-300 shadow-lg ring-2 ring-amber-300/40"
                      : "bg-slate-50 border-slate-200"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span
                        className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-sm ${
                          isFirst
                            ? "bg-amber-400 text-amber-950 shadow-md"
                            : isSecond
                            ? "bg-slate-300 text-slate-800"
                            : isThird
                            ? "bg-amber-700 text-white"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      {isFirst && (
                        <span className="text-[11px] font-black px-2 py-0.5 rounded-full bg-amber-400 text-amber-950 shadow-sm">
                          Vòng Nguyệt Quế 🏆
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 mb-2">
                      <div className="text-3xl">{player.avatar}</div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900">{player.name}</h4>
                        <p className="text-[11px] text-slate-500 truncate max-w-[170px]">
                          {player.school}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-200/80 mt-4 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-400">Điểm số</span>
                    <span
                      className={`text-2xl font-black ${
                        isFirst ? "text-amber-600" : "text-slate-800"
                      }`}
                    >
                      {player.score} đ
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

