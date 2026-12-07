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
      <div className="flex flex-nowrap gap-1.5 sm:gap-2 w-full overflow-x-auto pb-1">
        {players.map((player, idx) => {
          const rank = sorted.findIndex((p) => p.id === player.id) + 1;
          const isActive = idx === activePlayerIndex;

          return (
            <div
              key={player.id}
              className={cn(
                "flex-1 min-w-[115px] sm:min-w-[135px] rounded-2xl px-2 py-1.5 sm:px-3 sm:py-2 transition-all border-2 flex items-center justify-between gap-1 sm:gap-2",
                isActive
                  ? "bg-white border-sky-500 shadow-[2px_2px_0px_#0284c7]"
                  : "bg-white/90 border-black shadow-[2px_2px_0px_#000]"
              )}
            >
              <div className="flex items-center gap-1 sm:gap-2 min-w-0">
                <span
                  className={cn(
                    "w-4 h-4 sm:w-5 sm:h-5 rounded-full flex items-center justify-center text-[9px] sm:text-[10px] font-black border border-black shrink-0",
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
                  className="w-6 h-6 sm:w-7 sm:h-7 text-[10px] sm:text-xs border-[1.5px] shadow-none shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-[11px] sm:text-xs font-black text-slate-900 truncate flex items-center gap-1">
                    <span className="truncate">{player.name}</span>
                    {currentRound === "VE_DICH" && isActive && isStarOfHopeActive && (
                      <Star className="w-3 h-3 text-amber-500 fill-amber-500 shrink-0" />
                    )}
                  </div>
                </div>
              </div>

              <span className="text-xs sm:text-sm font-mono font-black text-amber-600 shrink-0">
                {player.score}đ
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
