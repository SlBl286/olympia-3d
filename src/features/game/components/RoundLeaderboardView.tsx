"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { CheckCircle2, FastForward, Crown, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { AvatarDisplay } from "@/features/rooms/components/AvatarDisplay";
import { sound } from "@/lib/sound";

interface RoundLeaderboardViewProps {
  questionIndex: number;
  totalQuestions: number;
  questionPrompt: string;
  correctAnswer: string;
  explanation?: string;
  players: any[];
  roundAnswers?: Record<string, any>;
  currentPlayerId: string;
  currentPlayerName: string;
  myAnswer?: {
    answer: any;
    isCorrect: boolean;
    points: number;
    timeTaken: number;
  };
  secondsLeft: number;
  isHost: boolean;
  pinCode?: string;
  roomTitle?: string;
  onNextQuestion: () => void;
}

export const RoundLeaderboardView: React.FC<RoundLeaderboardViewProps> = ({
  questionIndex,
  totalQuestions,
  questionPrompt,
  correctAnswer,
  explanation,
  players,
  roundAnswers,
  currentPlayerId,
  currentPlayerName,
  myAnswer,
  secondsLeft,
  isHost,
  pinCode,
  roomTitle,
  onNextQuestion,
}) => {
  // Animation Phase:
  // 1. INITIAL (0-500ms): Show previous scores in previous rank order
  // 2. REVEAL_POINTS (500-1100ms): Delta points (+XYZ) pop in with bounce effect
  // 3. COUNTING (1100-2400ms): Numbers count up smoothly to final round scores
  // 4. REORDER (2400ms+): Rows smoothly glide vertically into new rank positions and STAY locked there!
  const [phase, setPhase] = useState<"INITIAL" | "REVEAL_POINTS" | "COUNTING" | "REORDER">("INITIAL");
  const [scoreProgress, setScoreProgress] = useState(0); // 0 -> 1
  const [rowStride, setRowStride] = useState(76); // Mobile: 66px, Desktop: 76px
  const animFrameRef = useRef<number | null>(null);

  // Responsive stride calculator
  useEffect(() => {
    const updateStride = () => {
      if (typeof window !== "undefined") {
        setRowStride(window.innerWidth < 640 ? 66 : 76);
      }
    };
    updateStride();
    window.addEventListener("resize", updateStride);
    return () => window.removeEventListener("resize", updateStride);
  }, []);

  // Compute and lock player items snapshot for this round so fast room polling (350ms) NEVER resets the animation!
  const lockedRef = useRef<{
    qIndex: number;
    items: Array<{
      id: string;
      name: string;
      avatar?: any;
      finalScore: number;
      roundPoints: number;
      prevScore: number;
      initialRankIndex: number;
      finalRankIndex: number;
      rankDiff: number;
      isMe: boolean;
    }>;
  }>({ qIndex: -1, items: [] });

  if (lockedRef.current.qIndex !== questionIndex || lockedRef.current.items.length === 0) {
    const withPrev = (players || []).map((p, idx) => {
      const pId = p.id || `p-${idx}`;
      const pName = p.name || `Người chơi ${idx + 1}`;
      const isMe = p.id === currentPlayerId || p.name === currentPlayerName;

      // Determine round points: check current round answers first, then player record
      const ans = roundAnswers?.[pId] || roundAnswers?.[pName];
      let roundPoints = 0;
      if (ans) {
        roundPoints = ans.isCorrect && typeof ans.points === "number" ? ans.points : 0;
      } else if (typeof p.lastRoundPoints === "number") {
        roundPoints = p.lastRoundPoints;
      }

      const finalScore = typeof p.score === "number" ? p.score : 0;
      const prevScore = Math.max(0, finalScore - roundPoints);

      return {
        id: pId,
        name: pName,
        avatar: p.avatar,
        finalScore,
        roundPoints,
        prevScore,
        isMe,
      };
    });

    // 1. Initial sorting (by prevScore descending, stable by ID)
    const sortedByPrev = [...withPrev].sort(
      (a, b) => b.prevScore - a.prevScore || a.id.localeCompare(b.id)
    );
    const initialRankMap = new Map<string, number>();
    sortedByPrev.forEach((p, idx) => {
      initialRankMap.set(p.id, idx);
    });

    // 2. Final sorting (by finalScore descending, stable by ID)
    const sortedByFinal = [...withPrev].sort(
      (a, b) => b.finalScore - a.finalScore || a.id.localeCompare(b.id)
    );
    const finalRankMap = new Map<string, number>();
    sortedByFinal.forEach((p, idx) => {
      finalRankMap.set(p.id, idx);
    });

    const items = sortedByPrev.map((p) => {
      const initialRankIndex = initialRankMap.get(p.id) ?? 0;
      const finalRankIndex = finalRankMap.get(p.id) ?? 0;
      const rankDiff = initialRankIndex - finalRankIndex; // +N means improved N ranks!
      return {
        ...p,
        initialRankIndex,
        finalRankIndex,
        rankDiff,
      };
    });

    lockedRef.current = {
      qIndex: questionIndex,
      items,
    };
  }

  const playerItems = lockedRef.current.items;

  // Result sound effect on mount
  useEffect(() => {
    if (myAnswer) {
      if (myAnswer.isCorrect) {
        sound.playCorrect();
      } else {
        sound.playWrong();
      }
    }
  }, []);

  // Choreographed multi-stage animation sequence - depends ONLY on questionIndex, immune to polling resets!
  useEffect(() => {
    setPhase("INITIAL");
    setScoreProgress(0);

    // Stage 1: Reveal Delta Points at 500ms
    const t1 = setTimeout(() => {
      setPhase("REVEAL_POINTS");
      sound.playClick();
    }, 500);

    // Stage 2: Smooth Score Count-Up at 1100ms over 1300ms
    const t2 = setTimeout(() => {
      setPhase("COUNTING");
      const startTime = performance.now();
      const duration = 1300;

      const animateScore = (now: number) => {
        const elapsed = now - startTime;
        const rawProgress = Math.min(1, elapsed / duration);
        // Ease-out cubic curve for natural deceleration
        const easeOut = 1 - Math.pow(1 - rawProgress, 3);
        setScoreProgress(easeOut);

        if (rawProgress < 1) {
          animFrameRef.current = requestAnimationFrame(animateScore);
        } else {
          // Stage 3: Smooth Vertical Position Swap & Rank Re-order
          setPhase("REORDER");
          setScoreProgress(1); // Lock at 100% final score

          const myPlayer = playerItems.find((p) => p.isMe);
          const anyReorder = playerItems.some((p) => p.rankDiff !== 0);

          if (myPlayer && myPlayer.rankDiff > 0) {
            sound.playVictory();
          } else if (anyReorder) {
            sound.playTransition();
          }
        }
      };

      animFrameRef.current = requestAnimationFrame(animateScore);
    }, 1100);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [questionIndex]); // NEVER depend on playerItems or players to prevent re-triggering mid-animation!

  // Current Player live values for top subline
  const myPlayer = playerItems.find((p) => p.isMe);
  const myScore = myPlayer
    ? phase === "INITIAL" || phase === "REVEAL_POINTS"
      ? myPlayer.prevScore
      : phase === "COUNTING"
      ? Math.round(myPlayer.prevScore + (myPlayer.finalScore - myPlayer.prevScore) * scoreProgress)
      : myPlayer.finalScore
    : myAnswer?.points || 0;

  const currentMyRank = myPlayer
    ? phase === "REORDER"
      ? myPlayer.finalRankIndex + 1
      : myPlayer.initialRankIndex + 1
    : 1;

  const myRankSuffix =
    currentMyRank === 1
      ? "1st"
      : currentMyRank === 2
      ? "2nd"
      : currentMyRank === 3
      ? "3rd"
      : `${currentMyRank}th`;

  const isClickingRef = useRef(false);
  const handleFastForward = () => {
    if (isClickingRef.current) return;
    isClickingRef.current = true;
    sound.playClick();
    onNextQuestion();
    setTimeout(() => {
      isClickingRef.current = false;
    }, 1500);
  };

  return (
    <div className="w-full min-h-[580px] bg-[#F4F3F8] rounded-3xl border-[3px] border-black shadow-[5px_6px_0px_#000] p-4 sm:p-6 flex flex-col justify-between relative overflow-hidden select-none animate-fadeIn">
      {/* Background Subtle Floating Vector Doodles (Quiz.com aesthetic) */}
      <div className="absolute inset-0 pointer-events-none opacity-20 overflow-hidden">
        {/* Star */}
        <svg
          className="absolute top-12 left-10 w-16 h-16 text-[#8B5CF6]"
          viewBox="0 0 24 24"
          fill="currentColor"
        >
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
        {/* Candy */}
        <svg
          className="absolute top-20 right-14 w-20 h-20 text-[#EC4899]"
          viewBox="0 0 24 24"
          fill="currentColor"
        >
          <circle cx="12" cy="12" r="5" />
          <path d="M7 7l-4-4m0 8l-3-3m17-1l4 4m-4 0l3 3" />
        </svg>
        {/* Puzzle piece */}
        <svg
          className="absolute bottom-16 right-20 w-24 h-24 text-[#3B82F6]"
          viewBox="0 0 24 24"
          fill="currentColor"
        >
          <path d="M20.5 11H19V7c0-1.1-.9-2-2-2h-4V3.5a2.5 2.5 0 0 0-5 0V5H4c-1.1 0-1.99.9-1.99 2v3.8H3.5a2.5 2.5 0 0 1 0 5H2v3.8c0 1.1.9 2 2 2h3.8v-1.5a2.5 2.5 0 0 1 5 0V21H17c1.1 0 2-.9 2-2v-4h1.5a2.5 2.5 0 0 0 0-5z" />
        </svg>
        {/* Banana / arc */}
        <svg
          className="absolute top-10 left-1/3 w-28 h-28 text-[#FBBF24]"
          viewBox="0 0 24 24"
          fill="currentColor"
        >
          <path d="M3 17c5 4 14 3 18-5-3 2-8 3-12 1-3-1-5-3-6-6 0 4 0 7 0 10z" />
        </svg>
      </div>

      {/* --- 1. TOP HEADER (QUIZ.COM IDENTICAL FORMAT) --- */}
      <div className="relative z-10 w-full flex flex-col gap-1 border-b-2 border-black/10 pb-3">
        <div className="flex items-center justify-between">
          {/* Left: Brand, PIN, Room Title */}
          <div className="flex items-center gap-3 sm:gap-5 flex-wrap">
            <div className="flex items-center gap-1.5">
              <span className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 drop-shadow-[1px_1px_0px_#FFF]">
                QUIZ<span className="text-[#10B981]">.com</span>
              </span>
            </div>

            {pinCode && (
              <span className="text-xs sm:text-sm font-mono font-black text-slate-700 bg-white px-2.5 py-0.5 rounded-lg border border-black shadow-[1px_1px_0px_#000]">
                PIN {pinCode}
              </span>
            )}

            {roomTitle && (
              <span className="text-xs sm:text-sm font-black text-slate-800 truncate max-w-[200px] sm:max-w-xs">
                {roomTitle}
              </span>
            )}
          </div>

          {/* Right: Round Counter, Fast-Forward, Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="text-xs sm:text-sm font-black text-slate-800 bg-white/80 px-3 py-1 rounded-full border border-black">
              Round {questionIndex + 1}/{totalQuestions}
            </span>

            {/* Fast-Forward ⏩ Button (Host Only) */}
            {isHost && (
              <button
                type="button"
                onClick={handleFastForward}
                title="Tua nhanh câu hỏi tiếp theo"
                className="p-1.5 sm:p-2 rounded-xl bg-white hover:bg-[#FFB74D] border-2 border-black shadow-[1.5px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
              >
                <FastForward className="w-4 h-4 text-black fill-black" />
              </button>
            )}
          </div>
        </div>

        {/* Subline under Top Bar: "Bobby  882 (2nd)" */}
        <div className="flex items-center gap-2 text-xs sm:text-sm font-black text-slate-700 pt-1">
          <span className="text-slate-950 underline">{currentPlayerName}</span>
          <span className="font-mono text-slate-900 transition-all">
            {myScore.toLocaleString()}
          </span>
          <span className="text-slate-600">({myRankSuffix})</span>
        </div>
      </div>

      {/* --- 2. CENTER STAGE: ANIMATED HARDWARE-ACCELERATED REORDERING LEADERBOARD --- */}
      <div className="relative z-10 flex-1 flex flex-col justify-center items-center py-4 sm:py-6 overflow-hidden">
        <div className="w-full max-w-xl mx-auto overflow-y-auto max-h-[460px] pr-1 scrollbar-thin">
          <div
            className="relative w-full mx-auto"
            style={{
              height: `${Math.max(1, playerItems.length) * rowStride}px`,
            }}
          >
            {playerItems.map((p) => {
              const currentPosIndex =
                phase === "REORDER" ? p.finalRankIndex : p.initialRankIndex;
              const currentRankNumber = currentPosIndex + 1;

              // Interpolated score
              const currentDisplayScore =
                phase === "INITIAL" || phase === "REVEAL_POINTS"
                  ? p.prevScore
                  : phase === "COUNTING"
                  ? Math.round(
                      p.prevScore + (p.finalScore - p.prevScore) * scoreProgress
                    )
                  : p.finalScore;

              const scoredThisRound = p.roundPoints > 0;
              const isClimbed = phase === "REORDER" && p.rankDiff > 0;
              const isNewLeader = phase === "REORDER" && p.finalRankIndex === 0 && p.initialRankIndex > 0;

              return (
                <div
                  key={p.id}
                  style={{
                    transform: `translateY(${currentPosIndex * rowStride}px)`,
                    transition:
                      phase === "REORDER"
                        ? "transform 750ms cubic-bezier(0.34, 1.4, 0.64, 1)"
                        : "none",
                  }}
                  className={cn(
                    "absolute left-0 right-0 h-14 sm:h-16 px-3 sm:px-4 rounded-full border-2 border-black shadow-[2px_3px_0px_#000] flex items-center justify-between",
                    scoredThisRound ? "bg-[#C7F284]" : "bg-[#96CDDC]",
                    p.isMe && "ring-2 ring-black ring-offset-2",
                    isNewLeader && "border-amber-400"
                  )}
                >
                  {/* Left: Rank Number, Indicators, Avatar, Name */}
                  <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="font-black text-lg sm:text-xl text-slate-950 w-6 sm:w-7 text-center">
                        {currentRankNumber}
                      </span>

                      {/* Rank Climb Badge (▲ +1, ▲ +2) */}
                      {isClimbed && (
                        <span className="text-[10px] sm:text-[11px] font-black bg-emerald-700 text-white px-1.5 py-0.5 rounded-full border border-black shadow-[1px_1px_0px_#000] flex items-center gap-0.5 animate-popIn">
                          <TrendingUp className="w-3 h-3 inline" /> +{p.rankDiff}
                        </span>
                      )}

                      {/* New Leader Crown */}
                      {isNewLeader && (
                        <span className="p-1 rounded-full bg-amber-400 border border-black shadow-[1px_1px_0px_#000] animate-bounce">
                          <Crown className="w-3 h-3 text-black fill-black" />
                        </span>
                      )}
                    </div>

                    <div className="shrink-0">
                      <AvatarDisplay avatar={p.avatar} size="sm" />
                    </div>

                    <span className="font-black text-sm sm:text-base text-slate-950 truncate max-w-[140px] sm:max-w-[200px]">
                      {p.name}
                    </span>

                    {p.isMe && (
                      <span className="text-[9px] font-black uppercase bg-black text-white px-2 py-0.5 rounded-full border border-black shrink-0 hidden sm:inline-block">
                        Bạn
                      </span>
                    )}
                  </div>

                  {/* Right: Score (animated) and Round Delta (+960, +619, +835) */}
                  <div className="flex items-center gap-3 sm:gap-4 shrink-0">
                    <span className="font-black font-mono text-base sm:text-lg text-slate-950">
                      {currentDisplayScore.toLocaleString()}
                    </span>

                    {/* Pop-in Delta Points Badge */}
                    {scoredThisRound && (
                      <span
                        className={cn(
                          "font-black font-mono text-sm sm:text-base text-slate-950 min-w-[50px] text-right transition-all duration-300",
                          phase === "INITIAL"
                            ? "opacity-0 scale-50 translate-x-2"
                            : "opacity-100 scale-100 translate-x-0 animate-popIn"
                        )}
                      >
                        +{p.roundPoints}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* --- 3. BOTTOM INFO & PROGRESS BAR --- */}
      <div className="relative z-10 w-full flex flex-col gap-2 max-w-xl mx-auto pt-2">
        {/* Correct Answer Reveal chip */}
        <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-800 bg-white/90 backdrop-blur px-4 py-2 rounded-full border-2 border-black shadow-[1.5px_2px_0px_#000]">
          <div className="flex items-center gap-2 truncate">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="truncate">
              Đáp án đúng: <strong className="text-black font-black underline">{correctAnswer}</strong>
            </span>
          </div>
          <span className="text-[11px] font-mono font-bold text-slate-500 shrink-0">
            {secondsLeft}s
          </span>
        </div>

        {/* Progress Bar towards next question */}
        <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden border border-black">
          <div
            className="h-full bg-gradient-to-r from-amber-400 to-[#10B981] transition-all duration-1000 ease-linear"
            style={{ width: `${Math.max(0, Math.min(100, (secondsLeft / 7) * 100))}%` }}
          />
        </div>
      </div>
    </div>
  );
};
