"use client";

import React from "react";
import { useGameStore } from "@/features/game/stores/useGameStore";
import { cn } from "@/lib/utils";
import { Star } from "lucide-react";
import { AvatarDisplay } from "@/features/rooms/components/AvatarDisplay";

export const PlayerCardsBar: React.FC = () => {
  const players = useGameStore((s) => s.players);
  const activePlayerIndex = useGameStore((s) => s.activePlayerIndex);
  const isStarOfHopeActive = useGameStore((s) => s.isStarOfHopeActive);
  const currentRound = useGameStore((s) => s.currentRound);

  const sorted = [...players].sort((a, b) => b.score - a.score);

  return (
    <div className="w-full">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {players.map((player, idx) => {
          const rank = sorted.findIndex((p) => p.id === player.id) + 1;
          const isActive = idx === activePlayerIndex;

          return (
            <div
              key={player.id}
              className={cn(
                "rounded-2xl px-3 py-2 transition-all border-2 flex items-center justify-between gap-2",
                isActive
                  ? "bg-white border-sky-500 shadow-[2px_2px_0px_#0284c7]"
                  : "bg-white/90 border-black shadow-[2px_2px_0px_#000]"
              )}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={cn(
                    "w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black border border-black shrink-0",
                    rank === 1
                      ? "bg-[#FFB74D] text-black"
                      : rank === 2
                      ? "bg-slate-200 text-slate-800"
                      : rank === 3
                      ? "bg-amber-700 text-white"
                      : "bg-slate-100 text-slate-600"
                  )}
                >
                  #{rank}
                </span>
                <AvatarDisplay
                  avatar={player.avatar}
                  size="sm"
                  className="w-7 h-7 text-xs border-[1.5px] shadow-none"
                />
                <div className="min-w-0">
                  <div className="text-xs font-black text-slate-900 truncate flex items-center gap-1">
                    <span className="truncate">{player.name}</span>
                    {currentRound === "VE_DICH" && isActive && isStarOfHopeActive && (
                      <Star className="w-3 h-3 text-amber-500 fill-amber-500 shrink-0" />
                    )}
                  </div>
                </div>
              </div>

              <span className="text-sm font-mono font-black text-amber-600 shrink-0">
                {player.score}đ
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
