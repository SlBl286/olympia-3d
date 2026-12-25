"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useGameStore } from "@/features/game/stores/useGameStore";
import {
  Play,
  RotateCcw,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Clock,
  Lightbulb,
  Bell,
  AlertCircle,
  Sparkles,
  Check,
  Send,
  Minus,
  Plus,
  Sliders,
  ArrowUpDown,
} from "lucide-react";
import { sound } from "@/lib/sound";
import { cn, getKhoiDongTimeConfig, gradeQuestionAnswer } from "@/lib/utils";
import { QuizMediaDisplay } from "@/components/common/QuizMediaDisplay";
import { ReorderDragList } from "@/components/common/ReorderDragList";
import { AvatarDisplay } from "@/features/rooms/components/AvatarDisplay";

interface KhoiDongRoundViewProps {
  isHost?: boolean;
  currentPlayerId?: string;
  gameState?: any;
  serverOffset?: number;
  onOlympiaAction?: (subAction: string, extra?: Record<string, any>) => Promise<any>;
}

export const KhoiDongRoundView: React.FC<KhoiDongRoundViewProps> = ({
  isHost = false,
  currentPlayerId,
  gameState,
  serverOffset = 0,
  onOlympiaAction,
}) => {
  const currentRound = useGameStore((s) => s.currentRound);
  const questions = useGameStore((s) => s.questions);
  const currentQuestionIndex = useGameStore((s) => s.currentQuestionIndex);
  const timeRemaining = useGameStore((s) => s.timeRemaining);
  const isTimerRunning = useGameStore((s) => s.isTimerRunning);
  const players = useGameStore((s) => s.players);

  const startTimer = useGameStore((s) => s.startTimer);
  const tickTimer = useGameStore((s) => s.tickTimer);
  const pauseTimer = useGameStore((s) => s.pauseTimer);
  const nextQuestion = useGameStore((s) => s.nextQuestion);
  const updatePlayerScore = useGameStore((s) => s.updatePlayerScore);

  const isMultiplayer = Boolean(onOlympiaAction && gameState?.olympia);
  const oly = gameState?.olympia;
  const isPaused = Boolean(gameState?.isPaused || oly?.isPaused);

  const roundQuestions = questions.filter((q) => q.round === currentRound);
  const effectiveQIndex = isMultiplayer ? (oly?.questionIndex ?? 0) : currentQuestionIndex;
  const currentQ = roundQuestions[effectiveQIndex];
  const qType = currentQ?.type || "SINGLE";
  const kdTimeCfg = getKhoiDongTimeConfig(qType);
  const KHOI_DONG_MAIN_TIME = Math.max(5, Number(currentQ?.timeLimit) || kdTimeCfg.mainTime);
  const KHOI_DONG_ANSWER_TIME = kdTimeCfg.answerTime;

  // Input states for MULTIPLE / REORDER / RANGE / TYPE_ANSWER
  const [selectedMultiple, setSelectedMultiple] = useState<string[]>([]);
  const [typedAnswer, setTypedAnswer] = useState("");
  const [sliderValue, setSliderValue] = useState<number>(0);
  const [reorderItems, setReorderItems] = useState<string[]>([]);
  const [revealedCorrectUpTo, setRevealedCorrectUpTo] = useState<number>(-1);

  // Local fallback state (used only in solo/offline mode)
  const [localAnsweringPlayerId, setLocalAnsweringPlayerId] = useState<string | null>(null);
  const [localAttemptedPlayerIds, setLocalAttemptedPlayerIds] = useState<string[]>([]);
  const [localWinnerPlayerId, setLocalWinnerPlayerId] = useState<string | null>(null);
  const [localSelectedOption, setLocalSelectedOption] = useState<string | null>(null);
  const [localIsQuestionFinished, setLocalIsQuestionFinished] = useState(false);
  const [localIsAnnouncingNext, setLocalIsAnnouncingNext] = useState(true);
  const [localStatusMessage, setLocalStatusMessage] = useState<string | null>(null);
  const [localAnswerTimeRemaining, setLocalAnswerTimeRemaining] = useState<number>(KHOI_DONG_ANSWER_TIME);

  // Synced multiplayer countdown state
  const [syncedTimerSec, setSyncedTimerSec] = useState<number>(KHOI_DONG_MAIN_TIME);
  const [isSyncBuzzerReady, setIsSyncBuzzerReady] = useState<boolean>(true);
  const advanceLockRef = useRef<boolean>(false);
  const lastQResetRef = useRef<string>("");

  // Derived unified state (multiplayer server-authoritative vs local solo)
  const answeringPlayerId = isMultiplayer ? (oly?.answeringPlayerId ?? null) : localAnsweringPlayerId;
  const attemptedPlayerIds: string[] = isMultiplayer ? (oly?.attemptedPlayerIds || []) : localAttemptedPlayerIds;
  const kdBuzzes: { playerId: string; reactionMs: number }[] = isMultiplayer ? (oly?.kdBuzzes || []) : [];
  const winnerPlayerId = isMultiplayer ? (oly?.winnerPlayerId ?? null) : localWinnerPlayerId;
  const selectedOption = isMultiplayer ? (oly?.selectedOption ?? null) : localSelectedOption;
  const isAnnouncingNext = isMultiplayer
    ? oly?.subPhase === "ANNOUNCE" && !isSyncBuzzerReady
    : localIsAnnouncingNext;
  const isBuzzerSyncLocked = isMultiplayer && oly?.subPhase === "OPEN" && !isSyncBuzzerReady;
  const isQuestionFinished = isMultiplayer ? oly?.subPhase === "REVEAL" : localIsQuestionFinished;
  const displayMainTime = isMultiplayer
    ? oly?.subPhase === "BUZZED"
      ? (oly?.mainRemainingOnBuzz ?? KHOI_DONG_MAIN_TIME)
      : oly?.subPhase === "ANNOUNCE"
      ? KHOI_DONG_MAIN_TIME
      : oly?.subPhase === "REVEAL"
      ? 0
      : syncedTimerSec
    : timeRemaining;
  const displayAnswerTime = isMultiplayer
    ? oly?.subPhase === "BUZZED"
      ? syncedTimerSec
      : KHOI_DONG_ANSWER_TIME
    : localAnswerTimeRemaining;
  const statusMessage = isMultiplayer
    ? oly?.subPhase === "ANNOUNCE"
      ? `📢 Câu hỏi tiếp theo: Câu ${effectiveQIndex + 1}/${roundQuestions.length} (${currentQ?.category || "Tổng hợp"}) — Chuẩn bị bấm chuông!`
      : oly?.statusMessage || null
    : localStatusMessage;

  // Reset per-question inputs when question changes
  useEffect(() => {
    if (!currentQ) return;
    const resetKey = `${effectiveQIndex}-${currentQ.id}`;
    if (lastQResetRef.current !== resetKey) {
      lastQResetRef.current = resetKey;
      setSelectedMultiple([]);
      setTypedAnswer("");
      setRevealedCorrectUpTo(-1);
      const srcReorder =
        currentQ.options && currentQ.options.length > 0
          ? currentQ.options
          : currentQ.correctOrder || [];
      if (qType === "REORDER" && srcReorder.length > 0) {
        setReorderItems([...srcReorder].sort(() => Math.random() - 0.5));
      }
      if (qType === "RANGE") {
        setSliderValue(currentQ.rangeMin ?? 0);
      }
    }
  }, [effectiveQIndex, currentQ, qType]);

  // Step-by-step reorder animation on REVEAL
  const rawTargetReorder = currentQ?.correctOrder?.length
    ? currentQ.correctOrder
    : currentQ?.options || [];
  const targetReorderKey = JSON.stringify(rawTargetReorder);
  const targetReorder = useMemo(() => rawTargetReorder, [targetReorderKey]);

  useEffect(() => {
    if (!isQuestionFinished || qType !== "REORDER" || !targetReorder.length) {
      setRevealedCorrectUpTo(-1);
      return;
    }
    const timers: ReturnType<typeof setTimeout>[] = [];
    for (let step = 0; step < targetReorder.length; step++) {
      const t = setTimeout(() => {
        setReorderItems((prev) => {
          const next = prev.length > 0 ? [...prev] : [...targetReorder];
          const targetItem = targetReorder[step];
          const currIdx = next.findIndex(
            (it) => it.trim().toLowerCase() === targetItem.trim().toLowerCase()
          );
          if (currIdx !== -1 && currIdx !== step) {
            const [moved] = next.splice(currIdx, 1);
            next.splice(step, 0, moved);
          }
          return next;
        });
        setRevealedCorrectUpTo(step);
      }, 250 + step * 400);
      timers.push(t);
    }
    return () => timers.forEach(clearTimeout);
  }, [isQuestionFinished, qType, effectiveQIndex, targetReorderKey]);

  // Multiplayer realtime synchronized clock & host auto-advance
  useEffect(() => {
    if (!isMultiplayer || !oly) return;

    const updateSyncedClock = () => {
      if (isPaused) {
        if (typeof oly.pausedRemaining === "number") {
          setSyncedTimerSec(Math.max(0, Math.ceil(oly.pausedRemaining)));
        }
        return;
      }

      const nowSynced = Date.now() + (serverOffset || 0);
      const elapsed = (nowSynced - (oly.phaseStartTime || nowSynced)) / 1000;
      const dur = oly.phaseDuration || 20;
      const rem = Math.max(0, Math.ceil(dur - elapsed));
      setSyncedTimerSec((prev) => (prev === rem ? prev : rem));

      let readyNow = true;
      if (oly.subPhase === "ANNOUNCE") {
        const openAt = (oly.phaseStartTime || 0) + (oly.phaseDuration || 1.5) * 1000;
        readyNow = nowSynced >= openAt;
      } else if (oly.subPhase === "OPEN" && oly.buzzOpenAt) {
        readyNow = nowSynced >= oly.buzzOpenAt;
      }
      setIsSyncBuzzerReady((prev) => (prev === readyNow ? prev : readyNow));

      if (elapsed >= (oly.phaseDuration || 0) && isHost && onOlympiaAction && !advanceLockRef.current) {
        advanceLockRef.current = true;
        onOlympiaAction("ADVANCE").finally(() => {
          setTimeout(() => {
            advanceLockRef.current = false;
          }, 700);
        });
      }
    };

    updateSyncedClock();
    const interval = setInterval(updateSyncedClock, 50);
    return () => clearInterval(interval);
  }, [isMultiplayer, oly, isPaused, serverOffset, isHost, onOlympiaAction]);

  // Solo mode: Reset state, announce question, and automatically start dynamic main timer
  useEffect(() => {
    if (isMultiplayer) return;
    setLocalAnsweringPlayerId(null);
    setLocalAttemptedPlayerIds([]);
    setLocalWinnerPlayerId(null);
    setLocalSelectedOption(null);
    setLocalIsQuestionFinished(false);
    setLocalAnswerTimeRemaining(KHOI_DONG_ANSWER_TIME);

    if (!currentQ) {
      setLocalIsAnnouncingNext(false);
      return;
    }

    setLocalIsAnnouncingNext(true);
    setLocalStatusMessage(
      `📢 Câu hỏi tiếp theo: Câu ${currentQuestionIndex + 1}/${roundQuestions.length} (${currentQ.category || "Tổng hợp"}) — Chuẩn bị bấm chuông!`
    );
    pauseTimer();

    const announceTimer = setTimeout(() => {
      setLocalIsAnnouncingNext(false);
      setLocalStatusMessage(`⏱️ Bắt đầu đếm ngược ${KHOI_DONG_MAIN_TIME} giây! Hãy bấm chuông giành quyền trả lời!`);
      startTimer(KHOI_DONG_MAIN_TIME);
    }, 1400);

    return () => clearTimeout(announceTimer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMultiplayer, currentQuestionIndex, currentQ?.id]);

  // Solo mode: General Timer interval hook
  useEffect(() => {
    if (isMultiplayer || isPaused) return;
    let interval: NodeJS.Timeout | null = null;
    if (isTimerRunning && !localIsQuestionFinished && !localAnsweringPlayerId && !localIsAnnouncingNext) {
      interval = setInterval(() => {
        tickTimer();
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isMultiplayer, isPaused, isTimerRunning, localIsQuestionFinished, localAnsweringPlayerId, localIsAnnouncingNext, tickTimer]);

  // Solo mode: Auto-close question when main timer expires
  useEffect(() => {
    if (isMultiplayer) return;
    if (
      currentQ &&
      !localIsAnnouncingNext &&
      !localIsQuestionFinished &&
      !localAnsweringPlayerId &&
      !isTimerRunning &&
      timeRemaining === 0
    ) {
      setLocalIsQuestionFinished(true);
      setLocalStatusMessage(`⏰ Hết ${KHOI_DONG_MAIN_TIME} giây! Đáp án đúng là: ${currentQ.correctAnswer}`);
    }
  }, [isMultiplayer, currentQ, localIsAnnouncingNext, localIsQuestionFinished, localAnsweringPlayerId, isTimerRunning, timeRemaining, KHOI_DONG_MAIN_TIME]);

  // Solo mode: Auto-advance to next question after 2.5s
  useEffect(() => {
    if (isMultiplayer || !localIsQuestionFinished) return;
    const autoNext = setTimeout(() => {
      nextQuestion();
    }, 2500);
    return () => clearTimeout(autoNext);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMultiplayer, localIsQuestionFinished]);

  // Solo mode: Auto-advance to Round 2 when Round 1 finishes
  useEffect(() => {
    if (isMultiplayer || currentQ) return;
    const autoRound = setTimeout(() => {
      nextQuestion();
    }, 3000);
    return () => clearTimeout(autoRound);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMultiplayer, currentQ]);

  // Solo mode: Answering player countdown (balanced per question type)
  useEffect(() => {
    if (isMultiplayer || isPaused) return;
    let timer: NodeJS.Timeout | null = null;
    if (localAnsweringPlayerId && !localIsQuestionFinished && localAnswerTimeRemaining > 0) {
      timer = setInterval(() => {
        setLocalAnswerTimeRemaining((prev) => {
          if (prev <= 1) {
            handleWrongAnswer(localAnsweringPlayerId, `Hết ${KHOI_DONG_ANSWER_TIME} giây trả lời!`);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMultiplayer, isPaused, localAnsweringPlayerId, localIsQuestionFinished, localAnswerTimeRemaining]);

  // Handle a contestant buzzing in
  const handleContestantBuzzer = (playerId: string) => {
    if (isPaused || isQuestionFinished || isAnnouncingNext || isBuzzerSyncLocked) return;
    if (attemptedPlayerIds.includes(playerId)) return;
    if (!isMultiplayer && answeringPlayerId) return;
    if (isMultiplayer && kdBuzzes.some((b) => b.playerId === playerId)) return;

    // In multiplayer, prevent buzzing on behalf of another player
    if (isMultiplayer && currentPlayerId && playerId !== currentPlayerId) return;

    sound.playBuzzer();
    if (isMultiplayer && onOlympiaAction) {
      onOlympiaAction("BUZZ");
      return;
    }

    pauseTimer();
    setLocalAnsweringPlayerId(playerId);
    setLocalAnswerTimeRemaining(KHOI_DONG_ANSWER_TIME);
    const p = players.find((x) => x.id === playerId);
    setLocalStatusMessage(
      `🔔 ${p?.name || "Thí sinh"} đã bấm chuông giành quyền trả lời! (Có ${KHOI_DONG_ANSWER_TIME} giây để trả lời)`
    );
  };

  // Handle wrong answer submission or timeout (solo mode)
  const handleWrongAnswer = (playerId: string, reason?: string) => {
    sound.playWrong();
    updatePlayerScore(playerId, -5);
    const newAttempted = [...localAttemptedPlayerIds, playerId];
    setLocalAttemptedPlayerIds(newAttempted);
    const failedPlayer = players.find((p) => p.id === playerId);

    if (newAttempted.length >= players.length || timeRemaining <= 0) {
      setLocalIsQuestionFinished(true);
      setLocalAnsweringPlayerId(null);
      setLocalStatusMessage(
        `❌ ${failedPlayer?.name || "Thí sinh"} chưa chính xác (-5đ). Đáp án đúng là: ${currentQ?.correctAnswer}`
      );
    } else {
      setLocalAnsweringPlayerId(null);
      setLocalAnswerTimeRemaining(KHOI_DONG_ANSWER_TIME);
      startTimer(timeRemaining);
      setLocalStatusMessage(
        `❌ ${failedPlayer?.name || "Thí sinh"} trả lời sai${reason ? ` (${reason})` : ""} (-5đ) và mất quyền ở câu này. Chuông mở lại cho các thí sinh còn lại!`
      );
    }
  };

  // Unified answer submission for all 5 question types
  const submitUnifiedAnswer = (answerVal: any, explicitIsCorrect?: boolean) => {
    if (isPaused || !answeringPlayerId || isQuestionFinished || !currentQ) return;
    if (isMultiplayer && currentPlayerId && answeringPlayerId !== currentPlayerId) return;

    sound.playClick();
    const isCorrect =
      typeof explicitIsCorrect === "boolean"
        ? explicitIsCorrect
        : gradeQuestionAnswer(currentQ, answerVal);
    const answerStr = typeof answerVal === "string" ? answerVal : JSON.stringify(answerVal);

    if (isMultiplayer && onOlympiaAction) {
      if (isCorrect) sound.playCorrect();
      else sound.playWrong();
      onOlympiaAction("ANSWER", { answer: answerVal, option: answerStr, isCorrect });
      return;
    }

    setLocalSelectedOption(answerStr);

    if (isCorrect) {
      sound.playCorrect();
      pauseTimer();
      const pts = currentQ.points || 10;
      updatePlayerScore(answeringPlayerId, pts);
      setLocalWinnerPlayerId(answeringPlayerId);
      setLocalIsQuestionFinished(true);
      const winner = players.find((p) => p.id === answeringPlayerId);
      setLocalStatusMessage(`🎉 CHÍNH XÁC! ${winner?.name} giành được +${pts} điểm! Tự động chuyển câu tiếp theo...`);
    } else {
      handleWrongAnswer(answeringPlayerId);
    }
  };

  // Handle single-choice option selection
  const handleSelectOption = (option: string) => {
    submitUnifiedAnswer(option);
  };

  // Host manual skip
  const handleSkipQuestion = () => {
    if (isMultiplayer && onOlympiaAction) {
      if (!isHost) return;
      sound.playWrong();
      onOlympiaAction("SKIP");
      return;
    }
    sound.playWrong();
    setLocalIsQuestionFinished(true);
    setLocalAnsweringPlayerId(null);
    setLocalStatusMessage(`Đã đóng câu hỏi. Đáp án đúng là: ${currentQ.correctAnswer}`);
  };

  if (!currentQ) {
    return (
      <div className="p-8 text-center bg-white rounded-3xl border border-sky-100 shadow-xl flex flex-col items-center">
        <Sparkles className="w-12 h-12 text-sky-500 mb-2 animate-bounce" />
        <h3 className="text-xl font-black text-slate-900 mb-1">ĐÃ HOÀN THÀNH VÒNG KHỞI ĐỘNG!</h3>
        <p className="text-sm text-slate-600 mb-5">
          Các thí sinh đã xuất sắc hoàn thành các câu hỏi bấm chuông Khởi Động.
        </p>
        <button
          onClick={() => nextQuestion()}
          className="px-6 py-3 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-black text-sm shadow-lg hover:scale-105 transition-all flex items-center gap-2"
        >
          Tiến vào Vượt Chướng Ngại Vật <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  const activeContestant = players.find((p) => p.id === answeringPlayerId);

  return (
    <div className="w-full bg-white rounded-3xl p-5 sm:p-7 border-2 border-black shadow-[4px_5px_0px_#000] flex flex-col gap-5">
      {/* Compact Round Header + Progress Bar */}
      <div className="flex flex-col gap-2 border-b-2 border-black pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-xl bg-black text-[#C7F284] font-black text-[11px] uppercase tracking-wider">
              Vòng 1: Khởi Động
            </span>
            <span className="text-xs font-black text-slate-700">
              Câu {effectiveQIndex + 1}/{roundQuestions.length} •{" "}
              <strong className="text-sky-700">{currentQ.category}</strong> • {currentQ.points || 10}đ
            </span>
          </div>

          {/* Action Controls */}
          <div className="flex items-center gap-2">
            <div
              className={cn(
                "flex items-center gap-1 px-2.5 py-1 rounded-xl font-mono font-black text-xs border-2 border-black shadow-[1px_1px_0px_#000]",
                isPaused
                  ? "bg-[#FFE58F] text-amber-950"
                  : (answeringPlayerId ? displayAnswerTime : displayMainTime) <= 3
                  ? "bg-rose-500 text-white animate-pulse"
                  : "bg-white text-slate-800"
              )}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>
                {isPaused
                  ? `⏸ ${answeringPlayerId ? displayAnswerTime : displayMainTime}s`
                  : answeringPlayerId
                  ? `Trả lời: ${displayAnswerTime}s`
                  : `${displayMainTime}s`}
              </span>
            </div>

            {!isQuestionFinished && !isAnnouncingNext && (!isMultiplayer || isHost) && (
              <button
                onClick={handleSkipQuestion}
                className="px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] border border-slate-300 transition-all"
              >
                Bỏ qua
              </button>
            )}

            {isQuestionFinished && (!isMultiplayer || isHost) && (
              <button
                onClick={() => {
                  if (isMultiplayer && onOlympiaAction) {
                    onOlympiaAction("ADVANCE");
                  } else {
                    nextQuestion();
                  }
                }}
                className="flex items-center gap-1 px-3.5 py-1 rounded-xl bg-black hover:bg-slate-800 text-[#C7F284] font-black text-xs transition-all"
              >
                Câu tiếp <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Countdown Progress Bar */}
        {(() => {
          const isBuzzing = Boolean(answeringPlayerId) && !isQuestionFinished;
          const activeSec = isQuestionFinished ? 0 : isBuzzing ? displayAnswerTime : displayMainTime;
          const totalSec = isBuzzing ? KHOI_DONG_ANSWER_TIME : KHOI_DONG_MAIN_TIME;
          const pct = Math.max(0, Math.min(100, Math.round((activeSec / Math.max(1, totalSec)) * 100)));
          return (
            <div className="w-full h-3 rounded-full bg-slate-200 border border-black overflow-hidden">
              <div
                className={cn(
                  "h-full transition-all duration-300",
                  isBuzzing
                    ? "bg-amber-400"
                    : activeSec <= 5
                    ? "bg-rose-500"
                    : "bg-gradient-to-r from-[#C7F284] to-emerald-400"
                )}
                style={{ width: `${pct}%` }}
              />
            </div>
          );
        })()}
      </div>

      {/* Clean QUIZ.com-Style Question Stage (Left: Prompt + Buzzer + Stacked Pill Options | Right: Large 16:9 Media) */}
      {(() => {
        const hasMedia = Boolean(
          currentQ.youtubeUrl ||
            currentQ.imageUrl ||
            currentQ.mediaType === "CLUE_VIDEO" ||
            (currentQ.videoClues && currentQ.videoClues.length > 0)
        );
        const showRightCard = hasMedia || isQuestionFinished;
        return (
          <div
            className={cn(
              "w-full",
              showRightCard ? "grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch" : "flex flex-col"
            )}
          >
            {/* CARD 1: Question Prompt + Buzzer + Stacked Pill Options */}
            <div
              className={cn(
                "w-full bg-[#FFFDF9] rounded-2xl p-5 sm:p-6 border-2 border-black shadow-[3px_4px_0px_#000] flex flex-col items-center justify-start gap-4",
                showRightCard ? "lg:col-span-6" : ""
              )}
            >
              <div className="w-full max-w-xl flex flex-col items-center gap-4">
                <h3 className="text-xl sm:text-2xl font-black text-slate-900 leading-snug text-center">
                  {currentQ.prompt}
                </h3>

                <div className="w-full max-w-md flex flex-col gap-3">
                  {(() => {
                    const selfId = currentPlayerId || players[0]?.id || "";
                    const iAmAttempted = attemptedPlayerIds.includes(selfId);
                    const iAmAnswering = answeringPlayerId === selfId;
                    const iAmWinner = winnerPlayerId === selfId;
                    const myBuzz = kdBuzzes.find((b) => b.playerId === selfId);
                    const showBuzzLeaderboard = isMultiplayer && kdBuzzes.length > 0;
                    const canBuzz =
                      Boolean(selfId) &&
                      !isPaused &&
                      !isAnnouncingNext &&
                      !isBuzzerSyncLocked &&
                      !isQuestionFinished &&
                      !iAmAttempted &&
                      !myBuzz &&
                      (isMultiplayer || answeringPlayerId === null);

                    const sortedBuzzes = showBuzzLeaderboard
                      ? [...kdBuzzes].sort((a, b) => a.reactionMs - b.reactionMs)
                      : [];

                    return (
                      <>
                        {/* Fixed-position Buzzer Button (always stays in place to prevent layout shift) */}
                        <button
                          type="button"
                          disabled={!canBuzz}
                          onClick={() => selfId && handleContestantBuzzer(selfId)}
                          className={cn(
                            "w-full h-12 px-5 rounded-full border-2 border-black font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2.5 transition-colors shadow-[0_3px_0_#000]",
                            canBuzz
                              ? "bg-rose-500 hover:bg-rose-600 text-white cursor-pointer active:translate-y-[2px] active:shadow-none animate-pulse"
                              : answeringPlayerId && activeContestant
                              ? "bg-[#FFE58F] text-black cursor-default"
                              : myBuzz
                              ? "bg-[#C7F284] text-black cursor-default"
                              : iAmWinner
                              ? "bg-[#A8F5CF] text-black cursor-default"
                              : "bg-slate-100 text-slate-500 border-slate-300 shadow-none cursor-not-allowed"
                          )}
                        >
                          {answeringPlayerId && activeContestant && !canBuzz ? (
                            <>
                              <AvatarDisplay
                                avatar={activeContestant.avatar}
                                size="sm"
                                className="w-7 h-7 rounded-full border-2 border-black shadow-none shrink-0"
                              />
                              <span className="normal-case text-sm font-black truncate">
                                {iAmAnswering
                                  ? `⚡ ${activeContestant.name} (Bạn) đang trả lời (${displayAnswerTime}s)`
                                  : `⏳ ${activeContestant.name} đang trả lời (${displayAnswerTime}s)`}
                              </span>
                            </>
                          ) : (
                            <>
                              <Bell className={cn("w-4 h-4 shrink-0", canBuzz && "animate-bounce")} />
                              <span className="truncate">
                                {isPaused
                                  ? "⏸ Trận đấu đang tạm dừng"
                                  : isAnnouncingNext
                                  ? "📢 Đang chuẩn bị câu hỏi..."
                                  : isBuzzerSyncLocked
                                  ? "⏳ Chuẩn bị mở chuông..."
                                  : myBuzz
                                  ? `✅ Đã bấm (${(myBuzz.reactionMs / 1000).toFixed(2)}s)`
                                  : iAmWinner
                                  ? "🎉 Bạn đã trả lời chính xác!"
                                  : iAmAttempted
                                  ? "🔒 Bạn đã mất quyền câu này"
                                  : isQuestionFinished
                                  ? "Đã kết thúc câu hỏi"
                                  : "🔔 BẤM CHUÔNG GIÀNH QUYỀN TRẢ LỜI!"}
                              </span>
                            </>
                          )}
                        </button>

                        {/* Answer Input Area (Supports all 5 Quiz formats) */}
                        {(() => {
                          const canInteractNow =
                            !isPaused &&
                            Boolean(answeringPlayerId) &&
                            (!isMultiplayer || !currentPlayerId || answeringPlayerId === currentPlayerId) &&
                            !isQuestionFinished;

                          if (qType === "MULTIPLE") {
                            return (
                              <div className="flex flex-col gap-2.5 w-full">
                                {currentQ.options?.map((opt, idx) => {
                                  const isChecked = selectedMultiple.includes(opt);
                                  const isCorrectOpt = (
                                    currentQ.correctAnswers && currentQ.correctAnswers.length > 0
                                      ? currentQ.correctAnswers
                                      : [currentQ.correctAnswer]
                                  ).some((a) => a.trim().toLowerCase() === opt.trim().toLowerCase());
                                  const multiColors = [
                                    "bg-[#A8F5CF]",
                                    "bg-[#CEEE7A]",
                                    "bg-[#FFC371]",
                                    "bg-[#FFA3A3]",
                                    "bg-[#D8B4FE]",
                                  ];
                                  const optColor = multiColors[idx % multiColors.length];
                                  return (
                                    <button
                                      key={idx}
                                      type="button"
                                      disabled={!canInteractNow}
                                      onClick={() => {
                                        sound.playClick();
                                        setSelectedMultiple((p) =>
                                          p.includes(opt) ? p.filter((x) => x !== opt) : [...p, opt]
                                        );
                                      }}
                                      className={cn(
                                        "w-full py-3 px-5 rounded-full border-2 border-black font-black text-sm text-left flex items-center gap-3 shadow-[0_3px_0_#000] text-slate-950 transition-all",
                                        isQuestionFinished
                                          ? isCorrectOpt
                                            ? "bg-[#A8F5CF] ring-4 ring-emerald-300"
                                            : isChecked
                                            ? "bg-[#FFA3A3]"
                                            : "bg-slate-100 text-slate-600 border-slate-300 opacity-85 shadow-none"
                                          : isChecked
                                          ? `${optColor} ring-4 ring-white scale-[1.01]`
                                          : canInteractNow
                                          ? "bg-white/95 hover:bg-white cursor-pointer"
                                          : "bg-white/80 opacity-75 cursor-not-allowed"
                                      )}
                                    >
                                      <span className="w-6 h-6 rounded-full border-2 border-black flex items-center justify-center bg-white shrink-0">
                                        {isChecked && <Check className="w-4 h-4 text-black" />}
                                      </span>
                                      <span className="flex-1 leading-snug">{opt}</span>
                                    </button>
                                  );
                                })}
                                {canInteractNow && (
                                  <button
                                    type="button"
                                    disabled={selectedMultiple.length === 0}
                                    onClick={() => submitUnifiedAnswer(selectedMultiple)}
                                    className="mt-1 w-full py-3 rounded-full bg-[#FFE58F] hover:bg-[#ffd966] text-slate-950 font-black text-sm border-2 border-black shadow-[0_3px_0_#000] disabled:opacity-50"
                                  >
                                    Xác nhận ({selectedMultiple.length} đã chọn)
                                  </button>
                                )}
                              </div>
                            );
                          }

                          if (qType === "REORDER") {
                            return (
                              <div className="flex flex-col gap-3 w-full">
                                <ReorderDragList
                                  items={reorderItems}
                                  originalItems={currentQ.options || currentQ.correctOrder}
                                  canInteract={canInteractNow}
                                  showReveal={isQuestionFinished}
                                  revealedUpTo={revealedCorrectUpTo}
                                  onReorder={setReorderItems}
                                />
                                {canInteractNow && (
                                  <button
                                    type="button"
                                    onClick={() => submitUnifiedAnswer(reorderItems)}
                                    className="w-full py-3 rounded-full bg-[#FFE58F] hover:bg-[#ffd966] text-slate-950 font-black text-sm border-2 border-black shadow-[0_3px_0_#000] flex items-center justify-center gap-1.5"
                                  >
                                    <ArrowUpDown className="w-4 h-4" /> Xác nhận thứ tự
                                  </button>
                                )}
                              </div>
                            );
                          }

                          if (qType === "RANGE") {
                            return (
                              <div className="p-4 rounded-2xl bg-white/95 border-2 border-black flex flex-col gap-3 items-center shadow-[0_4px_0_#000] w-full">
                                <div className="px-5 py-1.5 rounded-full bg-[#D8B4FE] border-2 border-black text-2xl font-black font-mono">
                                  {isQuestionFinished ? currentQ.rangeCorrect ?? currentQ.correctAnswer : sliderValue}
                                </div>
                                <div className="w-full flex items-center gap-2">
                                  <button
                                    type="button"
                                    disabled={!canInteractNow}
                                    onClick={() => setSliderValue((v) => Math.max(currentQ.rangeMin ?? 0, v - 1))}
                                    className="w-8 h-8 rounded-full bg-slate-100 border-2 border-black flex items-center justify-center disabled:opacity-40"
                                  >
                                    <Minus className="w-3.5 h-3.5" />
                                  </button>
                                  <input
                                    type="range"
                                    disabled={!canInteractNow}
                                    min={currentQ.rangeMin ?? 0}
                                    max={currentQ.rangeMax ?? 100}
                                    value={sliderValue}
                                    onChange={(e) => setSliderValue(parseInt(e.target.value) || 0)}
                                    className="flex-1 accent-black"
                                  />
                                  <button
                                    type="button"
                                    disabled={!canInteractNow}
                                    onClick={() => setSliderValue((v) => Math.min(currentQ.rangeMax ?? 100, v + 1))}
                                    className="w-8 h-8 rounded-full bg-slate-100 border-2 border-black flex items-center justify-center disabled:opacity-40"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                                <div className="w-full flex justify-between text-[11px] font-bold text-slate-500 px-1">
                                  <span>{currentQ.rangeMin ?? 0}</span>
                                  <span>Sai số: ±{currentQ.rangeTolerance ?? 2}</span>
                                  <span>{currentQ.rangeMax ?? 100}</span>
                                </div>
                                {canInteractNow && (
                                  <button
                                    type="button"
                                    onClick={() => submitUnifiedAnswer(sliderValue)}
                                    className="w-full py-2.5 rounded-full bg-[#A8F5CF] hover:bg-[#91efc0] text-slate-950 font-black text-sm border-2 border-black shadow-[0_3px_0_#000] flex items-center justify-center gap-1.5"
                                  >
                                    <Sliders className="w-4 h-4" /> Xác nhận {sliderValue}
                                  </button>
                                )}
                              </div>
                            );
                          }

                          if (qType === "TYPE_ANSWER") {
                            return (
                              <form
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  if (!canInteractNow || !typedAnswer.trim()) return;
                                  submitUnifiedAnswer(typedAnswer.trim());
                                }}
                                className="flex flex-col gap-2.5 w-full"
                              >
                                <input
                                  type="text"
                                  disabled={!canInteractNow}
                                  value={isQuestionFinished ? currentQ.correctAnswer : typedAnswer}
                                  onChange={(e) => setTypedAnswer(e.target.value)}
                                  placeholder={
                                    canInteractNow
                                      ? "Gõ đáp án của bạn..."
                                      : "Bấm chuông để mở ô nhập đáp án..."
                                  }
                                  className={cn(
                                    "w-full px-5 py-3.5 rounded-full border-2 border-black font-black text-sm sm:text-base text-center text-slate-950 focus:outline-none focus:ring-4 focus:ring-[#A8F5CF] shadow-[0_3px_0_#000]",
                                    isQuestionFinished
                                      ? "bg-[#A8F5CF] ring-4 ring-emerald-300"
                                      : canInteractNow
                                      ? "bg-white"
                                      : "bg-slate-100 opacity-75"
                                  )}
                                />
                                {canInteractNow && (
                                  <button
                                    type="submit"
                                    disabled={!typedAnswer.trim()}
                                    className="w-full py-3 rounded-full bg-[#A8F5CF] hover:bg-[#91efc0] text-slate-950 font-black text-sm border-2 border-black shadow-[0_3px_0_#000] flex items-center justify-center gap-1.5 disabled:opacity-50"
                                  >
                                    <Send className="w-4 h-4" /> Gửi đáp án
                                  </button>
                                )}
                              </form>
                            );
                          }

                          // Default: SINGLE choice
                          return (
                            <div className="flex flex-col gap-2.5 w-full">
                              {currentQ.options?.map((option, idx) => {
                                const isSelected = selectedOption === option;
                                const isCorrectAnswer =
                                  option.trim().toLowerCase() === currentQ.correctAnswer.trim().toLowerCase();

                                const optPalette = [
                                  "bg-[#A8F5CF] hover:bg-[#91efc0] text-slate-950",
                                  "bg-[#CEEE7A] hover:bg-[#c1e85e] text-slate-950",
                                  "bg-[#FFC371] hover:bg-[#ffb552] text-slate-950",
                                  "bg-[#FFA3A3] hover:bg-[#ff8c8c] text-slate-950",
                                ];
                                let btnStyle = `${optPalette[idx % optPalette.length]} border-black shadow-[0_3px_0_#000]`;

                                if (isQuestionFinished) {
                                  if (isCorrectAnswer) {
                                    btnStyle = "bg-[#A8F5CF] border-black text-slate-950 ring-4 ring-emerald-300 font-black shadow-[0_3px_0_#000]";
                                  } else if (isSelected) {
                                    btnStyle = "bg-[#FFA3A3] border-black text-rose-950 opacity-90";
                                  } else {
                                    btnStyle = "bg-slate-100 text-slate-400 border-slate-300 opacity-75 shadow-none";
                                  }
                                } else if (!answeringPlayerId) {
                                  btnStyle = "bg-white text-slate-800 border-black/70 opacity-90 cursor-not-allowed shadow-[0_2px_0_#000]";
                                }

                                return (
                                  <button
                                    key={idx}
                                    type="button"
                                    disabled={!canInteractNow}
                                    onClick={() => handleSelectOption(option)}
                                    className={cn(
                                      "w-full py-3.5 px-6 rounded-full border-2 transition-all font-black text-sm sm:text-base text-center flex items-center justify-center gap-2 active:translate-y-[2px] active:shadow-none",
                                      btnStyle
                                    )}
                                  >
                                    {isQuestionFinished && isCorrectAnswer && (
                                      <CheckCircle2 className="w-5 h-5 text-emerald-800 shrink-0" />
                                    )}
                                    <span className="leading-snug">{option}</span>
                                  </button>
                                );
                              })}
                            </div>
                          );
                        })()}

                        {/* Buzz Leaderboard placed below options so it never shifts the buzzer or answer buttons */}
                        {showBuzzLeaderboard && (
                          <div className="w-full py-2 px-3 rounded-2xl bg-[#FFF8DB]/70 border-2 border-black shadow-[0_3px_0_#000] flex flex-col items-center gap-2">
                            <div className="flex flex-wrap items-center justify-center gap-3.5 sm:gap-4 w-full">
                              {sortedBuzzes.map((buzz, bIdx) => {
                                const p = players.find((x) => x.id === buzz.playerId);
                                if (!p) return null;
                                const isFastestActive = answeringPlayerId === p.id;
                                const isBuzzWinner = winnerPlayerId === p.id;
                                const isBuzzFailed = attemptedPlayerIds.includes(p.id);
                                const secStr = `${(buzz.reactionMs / 1000).toFixed(2)}s`;

                                return (
                                  <div
                                    key={p.id}
                                    className={cn(
                                      "flex flex-col items-center transition-all duration-300",
                                      isFastestActive
                                        ? "scale-110 opacity-100"
                                        : isBuzzWinner
                                        ? "scale-105 opacity-100"
                                        : "opacity-55"
                                    )}
                                  >
                                    <span
                                      className={cn(
                                        "-mb-2 z-10 px-2 py-0.5 rounded-full border border-black text-[10px] font-black truncate max-w-[84px]",
                                        isFastestActive
                                          ? "bg-[#C7F284] text-black"
                                          : isBuzzWinner
                                          ? "bg-emerald-300 text-black"
                                          : isBuzzFailed
                                          ? "bg-[#FFA3A3] text-rose-950"
                                          : "bg-white text-slate-800"
                                      )}
                                    >
                                      {p.name}
                                    </span>
                                    <div className="relative">
                                      <AvatarDisplay
                                        avatar={p.avatar}
                                        size="sm"
                                        className={cn(
                                          "w-12 h-12 rounded-full border-2 border-black shadow-sm transition-all",
                                          isFastestActive &&
                                            "ring-4 ring-[#C7F284] shadow-[0_0_14px_rgba(199,242,132,0.95)]",
                                          isBuzzWinner && "ring-4 ring-emerald-400"
                                        )}
                                      />
                                      <span className="absolute -top-1 -left-1.5 w-4 h-4 rounded-full bg-black text-white text-[9px] font-black flex items-center justify-center">
                                        {bIdx + 1}
                                      </span>
                                      {isFastestActive && (
                                        <span className="absolute -top-1 -right-2 px-1.5 py-0.5 rounded-full bg-rose-500 text-white border border-black text-[9px] font-mono font-black animate-pulse">
                                          {displayAnswerTime}s
                                        </span>
                                      )}
                                    </div>
                                    <span
                                      className={cn(
                                        "-mt-2 z-10 px-2 py-0.5 rounded-full border border-black text-[10px] font-mono font-black",
                                        isFastestActive
                                          ? "bg-black text-[#C7F284]"
                                          : "bg-[#FFE58F] text-slate-900"
                                      )}
                                    >
                                      {secStr}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                            {answeringPlayerId && activeContestant && (
                              <span className="text-[11px] font-black text-slate-800">
                                {iAmAnswering
                                  ? `⚡ Lượt của bạn (${activeContestant.name}) — Chọn đáp án trong ${displayAnswerTime}s!`
                                  : `⏳ ${activeContestant.name} đang trả lời (${displayAnswerTime}s)`}
                              </span>
                            )}
                          </div>
                        )}
                      </>
                    );
                  })()}
                </div>
              </div>
            </div>

            {/* CARD 2: Media / Illustration with Explanation Overlay */}
            {showRightCard && (
              <div className="lg:col-span-6 w-full min-h-[260px] bg-[#FFFDF9] rounded-2xl p-4 sm:p-5 border-2 border-black shadow-[3px_4px_0px_#000] flex items-center justify-center relative overflow-hidden">
                {hasMedia && (
                  <div className="w-full">
                    <QuizMediaDisplay question={currentQ} />
                  </div>
                )}
                {isQuestionFinished && (
                  <div className="absolute inset-0 z-20 bg-black/75 backdrop-blur-md p-5 sm:p-7 flex flex-col items-center justify-center text-center gap-3 animate-scaleUp">
                    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFE58F] text-black border-2 border-black shadow-[2px_2px_0px_#000] text-xs font-black uppercase tracking-wider">
                      <Lightbulb className="w-4 h-4 text-amber-700" />
                      <span>Giải thích đáp án</span>
                    </div>
                    <p className="text-lg sm:text-xl md:text-2xl font-bold text-white leading-relaxed max-w-lg drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]">
                      {currentQ.explanation || `Đáp án đúng là ${currentQ.correctAnswer}`}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
};
