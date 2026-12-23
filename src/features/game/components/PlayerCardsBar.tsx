"use client";

import React, { useEffect, useRef, useState } from "react";
import { useGameStore } from "@/features/game/stores/useGameStore";
import { cn } from "@/lib/utils";
import { Star } from "lucide-react";
import { AvatarDisplay } from "@/features/rooms/components/AvatarDisplay";
import { motion } from "framer-motion";

interface PlayerCardsBarProps {
  gameState?: any;
}

export const PlayerCardsBar: React.FC<PlayerCardsBarProps> = ({ gameState }) => {
  const players = useGameStore((s) => s.players);
  const activePlayerIndex = useGameStore((s) => s.activePlayerIndex);
  const isStarOfHopeActive = useGameStore((s) => s.isStarOfHopeActive);
  const currentRound = useGameStore((s) => s.currentRound);

  const oly = gameState?.olympia;
  const ttSubPhase = oly?.round === "TANG_TOC" ? oly?.subPhase : null;
  const ttAnswers: Record<string, any> = oly?.tangToc?.answers || {};
  const cnvState = oly?.round === "VUOT_CNV" ? oly?.cnv : null;
  const cnvSubPhase = cnvState?.subPhase;
  const cnvSubmitted: Record<string, any> = cnvState?.submittedAnswers || {};
  const cnvCorrectIds: string[] = cnvState?.rowGradingResult?.correctPlayerIds || [];

  const prevScoresRef = useRef<Record<string, number> | null>(null);
  const deltaTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [recentDeltas, setRecentDeltas] = useState<Record<string, number>>({});

  useEffect(() => {
    const nextMap: Record<string, number> = {};
    for (const p of players) nextMap[p.id] = p.score || 0;

    if (prevScoresRef.current === null) {
      prevScoresRef.current = nextMap;
      return;
    }

    const changed: Record<string, number> = {};
    for (const p of players) {
      const diff = (p.score || 0) - (prevScoresRef.current[p.id] ?? 0);
      if (diff !== 0) changed[p.id] = diff;
    }
    prevScoresRef.current = nextMap;

    if (Object.keys(changed).length > 0) {
      setRecentDeltas(changed);
      if (deltaTimerRef.current) clearTimeout(deltaTimerRef.current);
      deltaTimerRef.current = setTimeout(() => {
        setRecentDeltas({});
        deltaTimerRef.current = null;
      }, 3000);
    }
  }, [players]);

  useEffect(() => {
    return () => {
      if (deltaTimerRef.current) clearTimeout(deltaTimerRef.current);
    };
  }, []);

  const activePlayerId =
    currentRound === "VE_DICH" && oly?.round === "VE_DICH" && oly?.veDich?.activePlayerId
      ? oly.veDich.activePlayerId
      : players[activePlayerIndex]?.id;
  const sorted = [...players].sort((a, b) => (b.score || 0) - (a.score || 0));

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 w-full py-2">
        {sorted.map((player, rankIdx) => {
          const rank = rankIdx + 1;
          const isActive = player.id === activePlayerId;
          const delta = recentDeltas[player.id];

          // Determine per-question avatar visual state across rounds
          let avatarPhaseState: "DEFAULT" | "DIMMED" | "LOCKED" | "CORRECT" | "WRONG" = "DEFAULT";
          if (currentRound === "KHOI_DONG" && oly?.round === "KHOI_DONG") {
            const kdAttempted: string[] = oly?.attemptedPlayerIds || [];
            if (oly?.winnerPlayerId === player.id) {
              avatarPhaseState = "CORRECT";
            } else if (kdAttempted.includes(player.id)) {
              avatarPhaseState = "WRONG";
            } else if (oly?.answeringPlayerId === player.id) {
              avatarPhaseState = "LOCKED";
            }
          } else if (currentRound === "TANG_TOC" && oly?.round === "TANG_TOC") {
            if (ttSubPhase === "ANNOUNCE" || ttSubPhase === "OPEN") {
              avatarPhaseState = ttAnswers[player.id] ? "LOCKED" : "DIMMED";
            } else if (ttSubPhase === "REVEAL") {
              avatarPhaseState = ttAnswers[player.id]?.isCorrect ? "CORRECT" : "WRONG";
            }
          } else if (currentRound === "VUOT_CNV" && cnvState) {
            if (cnvSubPhase === "ANSWERING") {
              avatarPhaseState = cnvSubmitted[player.id] !== undefined ? "LOCKED" : "DIMMED";
            } else if (cnvSubPhase === "RESULT") {
              avatarPhaseState = cnvCorrectIds.includes(player.id) ? "CORRECT" : "WRONG";
            }
          } else if (currentRound === "VE_DICH" && oly?.round === "VE_DICH" && oly?.veDich) {
            const vd = oly.veDich;
            const stealEntry = vd.stealAnswers?.[player.id];
            if (vd.subPhase === "REVEAL") {
              if (stealEntry) {
                avatarPhaseState = stealEntry.isCorrect ? "CORRECT" : "WRONG";
              } else if (vd.activePlayerId === player.id) {
                if (typeof delta === "number" && delta > 0) avatarPhaseState = "CORRECT";
                else if (
                  vd.mainPlayerStealDeducted ||
                  Object.keys(vd.stealAnswers || {}).length > 0 ||
                  (typeof delta === "number" && delta < 0) ||
                  vd.resultMessage?.includes("❌") ||
                  vd.resultMessage?.includes("Hết giờ")
                ) {
                  avatarPhaseState = "WRONG";
                }
              }
            } else if (vd.subPhase === "STEAL_ANSWER" && vd.stealerId === player.id) {
              avatarPhaseState = "LOCKED";
            } else if (stealEntry) {
              avatarPhaseState = stealEntry.isCorrect ? "CORRECT" : "WRONG";
            }
          }

          return (
            <motion.div
              key={player.id}
              layout
              transition={{ type: "spring", stiffness: 320, damping: 26 }}
              className={cn(
                "flex flex-col items-center transition-opacity duration-300",
                avatarPhaseState === "DIMMED" && "opacity-45 grayscale-[45%]"
              )}
            >
              {/* Name pill overlapping top of avatar */}
              <span
                className={cn(
                  "-mb-3 z-10 px-3 py-0.5 rounded-full border-2 border-black text-xs font-black truncate max-w-[116px] shadow-[1.5px_1.5px_0px_#000]",
                  avatarPhaseState === "LOCKED"
                    ? "bg-[#FFE58F] text-black"
                    : isActive
                    ? "bg-[#C7F284] text-black"
                    : "bg-white text-slate-900"
                )}
              >
                {player.name}
              </span>

              {/* Large frameless circular avatar */}
              <div className="relative">
                <AvatarDisplay
                  avatar={player.avatar}
                  size="lg"
                  className={cn(
                    "w-20 h-20 sm:w-24 sm:h-24 text-4xl rounded-full border-[3px] border-black shadow-[3px_4px_0px_#000] transition-all duration-300",
                    avatarPhaseState === "LOCKED"
                      ? "ring-4 ring-[#FFE58F]"
                      : isActive
                      ? "ring-4 ring-[#C7F284]"
                      : ""
                  )}
                />
                {(avatarPhaseState === "CORRECT" || avatarPhaseState === "WRONG") && (
                  <span
                    className={cn(
                      "pointer-events-none absolute inset-0 rounded-full transition-all duration-300",
                      avatarPhaseState === "CORRECT"
                        ? "shadow-[inset_0_0_16px_4px_rgba(16,185,129,0.8)]"
                        : "shadow-[inset_0_0_16px_4px_rgba(244,63,94,0.8)]"
                    )}
                  />
                )}
                <span
                  className={cn(
                    "absolute top-1 -left-2 w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black border-2 border-black shadow-sm",
                    rank === 1
                      ? "bg-[#FFB74D] text-black"
                      : rank === 2
                      ? "bg-slate-200 text-slate-800"
                      : rank === 3
                      ? "bg-amber-700 text-white"
                      : "bg-white text-slate-700"
                  )}
                >
                  #{rank}
                </span>
                {currentRound === "VE_DICH" && isActive && isStarOfHopeActive && (
                  <span className="absolute bottom-2 -right-1 w-6 h-6 rounded-full bg-amber-300 border-2 border-black flex items-center justify-center z-20">
                    <Star className="w-3.5 h-3.5 text-amber-800 fill-amber-600" />
                  </span>
                )}
                {delta !== undefined && delta !== 0 && (
                  <span
                    className={cn(
                      "absolute -top-1 -right-2 px-2 py-0.5 rounded-full text-[11px] font-mono font-black border-2 border-black animate-bounce shadow-sm z-20",
                      delta > 0 ? "bg-[#C7F284] text-black" : "bg-[#FFA3A3] text-rose-950"
                    )}
                  >
                    {delta > 0 ? `+${delta}` : `${delta}`}
                  </span>
                )}
              </div>

              {/* Score pill overlapping bottom of avatar */}
              <span
                className={cn(
                  "-mt-3 z-10 px-3 py-0.5 rounded-full border-2 border-black text-xs font-mono font-black shadow-[1.5px_1.5px_0px_#000] transition-colors",
                  avatarPhaseState === "CORRECT"
                    ? "bg-[#C7F284] text-black"
                    : avatarPhaseState === "WRONG"
                    ? "bg-[#FFA3A3] text-rose-950"
                    : "bg-[#FFE58F] text-slate-950"
                )}
              >
                {avatarPhaseState === "CORRECT" ? "✓ " : avatarPhaseState === "WRONG" ? "✕ " : ""}
                {player.score}đ
              </span>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
