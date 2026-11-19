"use client";

import React from "react";
import { useGameStore } from "@/features/game/stores/useGameStore";
import { sound } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { Plus, Minus, Bell, Star } from "lucide-react";
import { AvatarDisplay } from "@/features/rooms/components/AvatarDisplay";

export const PlayerCardsBar: React.FC = () => {
  const players = useGameStore((s) => s.players);
  const activePlayerIndex = useGameStore((s) => s.activePlayerIndex);
  const updatePlayerScore = useGameStore((s) => s.updatePlayerScore);
  const triggerBuzzerSteal = useGameStore((s) => s.triggerBuzzerSteal);
  const buzzerStealPlayerId = useGameStore((s) => s.buzzerStealPlayerId);
  const isStarOfHopeActive = useGameStore((s) => s.isStarOfHopeActive);
  const currentRound = useGameStore((s) => s.currentRound);

  // Compute live ranks
  const sorted = [...players].sort((a, b) => b.score - a.score);

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-3">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {players.map((player, idx) => {
          const rank = sorted.findIndex((p) => p.id === player.id) + 1;
          const isActive = idx === activePlayerIndex;
          const isBuzzed = buzzerStealPlayerId === player.id;

          return (
            <div
              key={player.id}
              className={cn(
                "relative rounded-2xl p-3.5 transition-all duration-300 border flex flex-col justify-between",
                isActive
                  ? "bg-white border-sky-400 shadow-lg shadow-sky-500/10 ring-2 ring-sky-400/40"
                  : "bg-white/80 border-slate-200 shadow-sm hover:border-sky-300"
              )}
            >
              {/* Header: Position & Rank */}
              <div className="flex items-center justify-between mb-2">
                <span
                  className={cn(
                    "text-[11px] font-black uppercase px-2 py-0.5 rounded-full",
                    isActive ? "bg-sky-500 text-white" : "bg-slate-100 text-slate-600"
                  )}
                >
                  Vị trí {idx + 1}
                </span>

                <div className="flex items-center gap-1.5">
                  {/* Star of hope indicator if active for this player in Ve Dich */}
                  {currentRound === "VE_DICH" && isActive && isStarOfHopeActive && (
                    <span className="flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-300">
                      <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                      Hy Vọng
                    </span>
                  )}

                  <span
                    className={cn(
                      "w-6 h-6 rounded-full flex items-center justify-center text-xs font-black",
                      rank === 1
                        ? "bg-amber-400 text-amber-950 shadow-sm"
                        : rank === 2
                        ? "bg-slate-300 text-slate-800"
                        : rank === 3
                        ? "bg-amber-700 text-white"
                        : "bg-slate-100 text-slate-600"
                    )}
                  >
                    #{rank}
                  </span>
                </div>
              </div>

              {/* Player Info */}
              <div className="flex items-center gap-2.5 mb-2">
                <AvatarDisplay avatar={player.avatar} size="sm" />
                <div className="min-w-0 flex-1">
                  <h4 className="text-xs font-bold text-slate-900 truncate">{player.name}</h4>
                  <p className="text-[10px] text-slate-500 truncate">{player.school}</p>
                </div>
              </div>

              {/* Score & Controls */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <div className="flex flex-col">
                  <span className="text-[10px] text-slate-400 font-semibold uppercase">Điểm số</span>
                  <span className="text-xl font-black text-amber-600 tracking-tight">
                    {player.score}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  {/* Buzzer Button */}
                  <button
                    onClick={() => triggerBuzzerSteal(player.id)}
                    title="Bấm chuông giành quyền trả lời"
                    className={cn(
                      "p-1.5 rounded-lg border transition-all text-xs font-bold",
                      isBuzzed
                        ? "bg-red-500 text-white border-red-600 animate-pulse shadow-md"
                        : "bg-red-50 text-red-600 border-red-200 hover:bg-red-100"
                    )}
                  >
                    <Bell className="w-3.5 h-3.5" />
                  </button>

                  {/* Quick Score -10 */}
                  <button
                    onClick={() => {
                      sound.playClick();
                      updatePlayerScore(player.id, -10);
                    }}
                    title="Trừ 10 điểm"
                    className="p-1 rounded-md text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                  >
                    <Minus className="w-3 h-3" />
                  </button>

                  {/* Quick Score +10 */}
                  <button
                    onClick={() => {
                      sound.playCorrect();
                      updatePlayerScore(player.id, 10);
                    }}
                    title="Cộng 10 điểm"
                    className="p-1 rounded-md text-slate-400 hover:text-emerald-500 hover:bg-emerald-50 transition-colors"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

