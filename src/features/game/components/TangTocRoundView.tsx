"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useGameStore } from "@/features/game/stores/useGameStore";
import {
  Gauge,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Sparkles,
  Check,
  Send,
  Minus,
  Plus,
  Sliders,
  ArrowUpDown,
  Lightbulb,
} from "lucide-react";
import { sound } from "@/lib/sound";
import { cn, isVietnameseAnswerMatch } from "@/lib/utils";
import { QuizMediaDisplay } from "@/components/common/QuizMediaDisplay";

interface TangTocRoundViewProps {
  isHost?: boolean;
  currentPlayerId?: string;
  gameState?: any;
  serverOffset?: number;
  onOlympiaAction?: (subAction: string, extra?: Record<string, any>) => Promise<any>;
}

export const TangTocRoundView: React.FC<TangTocRoundViewProps> = ({
  isHost = false,
  currentPlayerId,
  gameState,
  serverOffset = 0,
  onOlympiaAction,
}) => {
  const currentRound = useGameStore((s) => s.currentRound);
  const questions = useGameStore((s) => s.questions);
  const currentQuestionIndex = useGameStore((s) => s.currentQuestionIndex);
  const players = useGameStore((s) => s.players);
  const nextQuestion = useGameStore((s) => s.nextQuestion);
  const updatePlayerScore = useGameStore((s) => s.updatePlayerScore);
  const setRound = useGameStore((s) => s.setRound);

  const isMultiplayer = Boolean(onOlympiaAction && gameState?.olympia);
  const oly = gameState?.olympia;
  const isPaused = Boolean(gameState?.isPaused || oly?.isPaused);

  const roundQuestions = questions.filter((q) => q.round === currentRound);
  const effectiveQIndex = isMultiplayer ? (oly?.questionIndex ?? 0) : currentQuestionIndex;
  const currentQ = roundQuestions[effectiveQIndex];
  const qType = currentQ?.type || "SINGLE";
  const selfId = currentPlayerId || players[0]?.id || "";

  // Solo state
  const [localSubPhase, setLocalSubPhase] = useState<"ANNOUNCE" | "OPEN" | "REVEAL">("ANNOUNCE");
  const [localTimeRem, setLocalTimeRem] = useState<number>(30);
  const [localMyAnswer, setLocalMyAnswer] = useState<{
    answer: any;
    isCorrect: boolean;
    points: number;
  } | null>(null);

  // Synced multiplayer state
  const [syncedTimeRem, setSyncedTimeRem] = useState<number>(30);
  const advanceLockRef = useRef(false);

  // Per-question user inputs
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [selectedMultiple, setSelectedMultiple] = useState<string[]>([]);
  const [typedAnswer, setTypedAnswer] = useState("");
  const [sliderValue, setSliderValue] = useState<number>(0);
  const [reorderItems, setReorderItems] = useState<string[]>([]);
  const [revealedCorrectUpTo, setRevealedCorrectUpTo] = useState<number>(-1);
  const [lockedMarker, setLockedMarker] = useState<{ percent: number; points: number } | null>(null);

  const subPhase: "ANNOUNCE" | "OPEN" | "REVEAL" = isMultiplayer
    ? (oly?.subPhase || "ANNOUNCE")
    : localSubPhase;
  const totalQTime = currentQ?.timeLimit || 30;
  const timeRemaining = isMultiplayer ? syncedTimeRem : localTimeRem;
  const showAnswerReveal = subPhase === "REVEAL";

  const ttAnswers: Record<string, { answer: any; isCorrect: boolean; points: number }> = isMultiplayer
    ? (oly?.tangToc?.answers || {})
    : {};
  const myAnswerRecord = isMultiplayer ? ttAnswers[selfId] || null : localMyAnswer;
  const isAnswered = Boolean(myAnswerRecord);

  // Reset inputs when switching to a new question
  const initIndexRef = useRef<number>(-1);
  useEffect(() => {
    if (!currentQ) return;
    if (initIndexRef.current !== effectiveQIndex) {
      initIndexRef.current = effectiveQIndex;
      setSelectedOption(null);
      setSelectedMultiple([]);
      setTypedAnswer("");
      setLockedMarker(null);
      setRevealedCorrectUpTo(-1);
      setLocalMyAnswer(null);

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

  // Multiplayer synced timer & host auto-advance
  useEffect(() => {
    if (!isMultiplayer || !oly || !currentQ) return;

    const tick = () => {
      if (isPaused) {
        if (typeof oly.pausedRemaining === "number") {
          setSyncedTimeRem(Math.max(0, Math.ceil(oly.pausedRemaining)));
        }
        return;
      }

      const nowSynced = Date.now() + (serverOffset || 0);
      const elapsed = (nowSynced - (oly.phaseStartTime || nowSynced)) / 1000;
      const dur = oly.phaseDuration || totalQTime;
      const rem = Math.max(0, Math.ceil(dur - elapsed));
      setSyncedTimeRem(rem);

      if (elapsed >= dur && isHost && onOlympiaAction && !advanceLockRef.current) {
        advanceLockRef.current = true;
        onOlympiaAction("ADVANCE").finally(() => {
          setTimeout(() => {
            advanceLockRef.current = false;
          }, 700);
        });
      }
    };

    tick();
    const interval = setInterval(tick, 200);
    return () => clearInterval(interval);
  }, [isMultiplayer, oly, currentQ, isPaused, serverOffset, isHost, onOlympiaAction, totalQTime]);

  // Solo mode timer (ANNOUNCE 1.5s -> OPEN 30s -> REVEAL 3.5s -> next)
  useEffect(() => {
    if (isMultiplayer || !currentQ) return;
    setLocalSubPhase("ANNOUNCE");
    setLocalTimeRem(totalQTime);
    const t = setTimeout(() => {
      setLocalSubPhase("OPEN");
    }, 1400);
    return () => clearTimeout(t);
  }, [isMultiplayer, effectiveQIndex, currentQ, totalQTime]);

  useEffect(() => {
    if (isMultiplayer || isPaused || !currentQ) return;
    if (localSubPhase === "OPEN") {
      const iv = setInterval(() => {
        setLocalTimeRem((prev) => {
          if (prev <= 1) {
            setLocalSubPhase("REVEAL");
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(iv);
    }
    if (localSubPhase === "REVEAL") {
      const t = setTimeout(() => {
        nextQuestion();
      }, 3500);
      return () => clearTimeout(t);
    }
  }, [isMultiplayer, isPaused, currentQ, localSubPhase, nextQuestion]);

  // Step-by-step gradual auto-reordering animation during REVEAL
  const rawTargetReorder = currentQ?.correctOrder?.length
    ? currentQ.correctOrder
    : currentQ?.options || [];
  const targetReorderKey = JSON.stringify(rawTargetReorder);
  const targetReorder = useMemo(() => rawTargetReorder, [targetReorderKey]);

  useEffect(() => {
    if (!showAnswerReveal || qType !== "REORDER" || !targetReorder.length) {
      setRevealedCorrectUpTo(-1);
      return;
    }

    const timers: ReturnType<typeof setTimeout>[] = [];
    for (let step = 0; step < targetReorder.length; step++) {
      const delay = 300 + step * 450;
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
        if (step === targetReorder.length - 1) sound.playCorrect();
        else sound.playClick();
      }, delay);
      timers.push(t);
    }
    return () => timers.forEach(clearTimeout);
  }, [showAnswerReveal, qType, effectiveQIndex, targetReorderKey]);

  if (!currentQ) {
    return (
      <div className="p-8 text-center bg-white rounded-3xl border-2 border-black shadow-[4px_5px_0px_#000] flex flex-col items-center">
        <Sparkles className="w-12 h-12 text-amber-500 mb-2 animate-bounce" />
        <h3 className="text-xl font-black text-slate-900 mb-1">ĐÃ HOÀN THÀNH VÒNG TĂNG TỐC!</h3>
        <p className="text-sm text-slate-600 mb-5">
          Các thí sinh chuẩn bị bước vào chặng đua cuối cùng — Vòng Về Đích!
        </p>
        <button
          onClick={() => {
            if (isMultiplayer && onOlympiaAction) {
              onOlympiaAction("SET_ROUND", { round: "VE_DICH" });
            } else {
              setRound("VE_DICH");
            }
          }}
          className="px-6 py-3 rounded-2xl bg-[#C7F284] hover:bg-[#b8eb6a] text-black font-black text-sm border-2 border-black shadow-[3px_3px_0px_#000] transition-all flex items-center gap-2"
        >
          Tiến vào Vòng Về Đích <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  const basePts = currentQ.points || 40;
  const speedRatio = Math.max(0, Math.min(1, timeRemaining / Math.max(totalQTime, 1)));
  const timePercent = Math.round(speedRatio * 100);
  const currentPotentialPoints = Math.max(10, Math.round(basePts * (0.25 + 0.75 * speedRatio)));

  const submitMyAnswer = async (chosen: any, correct: boolean) => {
    if (isAnswered || isPaused || subPhase !== "OPEN") return;

    sound.playClick();
    setLockedMarker({ percent: timePercent, points: currentPotentialPoints });

    if (isMultiplayer && onOlympiaAction) {
      await onOlympiaAction("TT_SUBMIT_ANSWER", {
        answer: chosen,
        isCorrect: correct,
        points: currentPotentialPoints,
      });
      return;
    }

    const awarded = correct ? currentPotentialPoints : 0;
    if (correct && selfId) {
      updatePlayerScore(selfId, awarded);
      sound.playCorrect();
    } else {
      sound.playWrong();
    }
    setLocalMyAnswer({ answer: chosen, isCorrect: correct, points: awarded });
    setLocalSubPhase("REVEAL");
  };

  // Handlers per question type
  const handleSelectSingle = (opt: string) => {
    if (isAnswered || isPaused || subPhase !== "OPEN") return;
    setSelectedOption(opt);
    const correct =
      opt.normalize("NFC").trim().toLowerCase() ===
      currentQ.correctAnswer.normalize("NFC").trim().toLowerCase();
    submitMyAnswer(opt, correct);
  };

  const handleToggleMultiple = (opt: string) => {
    if (isAnswered || isPaused || subPhase !== "OPEN") return;
    sound.playClick();
    setSelectedMultiple((prev) =>
      prev.includes(opt) ? prev.filter((item) => item !== opt) : [...prev, opt]
    );
  };

  const handleConfirmMultiple = () => {
    if (isAnswered || isPaused || subPhase !== "OPEN" || selectedMultiple.length === 0) return;
    const expected = (currentQ.correctAnswers || [currentQ.correctAnswer]).map((s) =>
      s.normalize("NFC").trim().toLowerCase()
    );
    const chosen = selectedMultiple.map((s) => s.normalize("NFC").trim().toLowerCase());
    const correct =
      expected.length === chosen.length && expected.every((item) => chosen.includes(item));
    submitMyAnswer(selectedMultiple, correct);
  };

  const handleMoveReorder = (idx: number, dir: "UP" | "DOWN") => {
    if (isAnswered || isPaused || subPhase !== "OPEN") return;
    const targetIdx = dir === "UP" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= reorderItems.length) return;
    sound.playClick();
    setReorderItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(targetIdx, 0, moved);
      return next;
    });
  };

  const handleConfirmReorder = () => {
    if (isAnswered || isPaused || subPhase !== "OPEN" || reorderItems.length === 0) return;
    const targetOrder = currentQ.correctOrder || currentQ.options || [];
    const correct =
      targetOrder.length === reorderItems.length &&
      targetOrder.every(
        (item, i) =>
          item.normalize("NFC").trim().toLowerCase() ===
          reorderItems[i].normalize("NFC").trim().toLowerCase()
      );
    submitMyAnswer(reorderItems, correct);
  };

  const handleConfirmRange = () => {
    if (isAnswered || isPaused || subPhase !== "OPEN") return;
    const target = currentQ.rangeCorrect ?? (parseInt(currentQ.correctAnswer) || 0);
    const tol = currentQ.rangeTolerance ?? 2;
    const correct = Math.abs(sliderValue - target) <= tol;
    submitMyAnswer(sliderValue, correct);
  };

  const handleConfirmTypeAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    if (isAnswered || isPaused || subPhase !== "OPEN" || !typedAnswer.trim()) return;
    const correct = isVietnameseAnswerMatch(
      typedAnswer,
      currentQ.correctAnswer,
      currentQ.acceptedAnswers
    );
    submitMyAnswer(typedAnswer.trim(), correct);
  };

  const optionThemes = [
    "bg-[#FF8E8E] hover:bg-[#ff7a7a]",
    "bg-[#70B4FF] hover:bg-[#5ca5f5]",
    "bg-[#FFC069] hover:bg-[#ffb44d]",
    "bg-[#C7F284] hover:bg-[#bde672]",
  ];

  return (
    <div className="w-full bg-white rounded-3xl p-4 sm:p-5 border-2 border-black shadow-[3px_4px_0px_#000] flex flex-col gap-3.5">
      {/* Header + Live Points Thumb Timer Bar */}
      <div className="flex flex-col gap-2.5 border-b-2 border-black pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-1 rounded-xl bg-black text-[#C7F284] font-black text-xs uppercase tracking-wider flex items-center gap-1">
              <Gauge className="w-3.5 h-3.5" /> Vòng 3: Tăng Tốc
            </span>
            <span className="text-xs font-black text-slate-600">
              Câu {effectiveQIndex + 1}/{roundQuestions.length} •{" "}
              <strong className="text-indigo-700">{currentQ.category || "Tổng hợp"}</strong>
            </span>
          </div>

          {isMultiplayer && (
            <span className="text-[11px] font-black bg-slate-100 px-2.5 py-1 rounded-full border border-black">
              Đã trả lời: {Object.keys(ttAnswers).length}/{players.length}
            </span>
          )}
        </div>

        {/* Progress Bar with Decaying Points Thumb */}
        <div className="relative w-full py-2 mt-1">
          <div className="w-full h-3 bg-slate-100 rounded-full border-2 border-black overflow-hidden">
            <div
              className={cn(
                "h-full transition-all duration-1000 linear",
                isPaused
                  ? "bg-[#FFE58F]"
                  : timeRemaining <= 5
                  ? "bg-[#FFA39E]"
                  : "bg-[#10B981]",
                isAnswered && !showAnswerReveal && "opacity-45"
              )}
              style={{ width: `${subPhase === "ANNOUNCE" ? 100 : timePercent}%` }}
            />
          </div>

          {/* Pinned Locked Marker */}
          {isAnswered && lockedMarker && !showAnswerReveal && (
            <div
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-20 pointer-events-none"
              style={{ left: `clamp(42px, ${lockedMarker.percent}%, calc(100% - 42px))` }}
            >
              <div className="px-2.5 py-0.5 rounded-full border-2 border-black bg-[#FFE58F] text-black shadow-[1.5px_2px_0px_#000] font-mono text-[11px] font-black whitespace-nowrap">
                🔒 {lockedMarker.points} đ
              </div>
            </div>
          )}

          {/* Live Points Thumb */}
          <div
            className={cn(
              "absolute top-1/2 -translate-y-1/2 -translate-x-1/2 transition-all duration-1000 linear pointer-events-none",
              isAnswered && !showAnswerReveal ? "z-10 opacity-55" : "z-20"
            )}
            style={{
              left: `clamp(38px, ${subPhase === "ANNOUNCE" ? 100 : timePercent}%, calc(100% - 38px))`,
            }}
          >
            <div
              className={cn(
                "px-2.5 py-0.5 rounded-full border-2 shadow-[1.5px_2px_0px_#000] font-mono text-[11px] font-black whitespace-nowrap",
                isPaused
                  ? "border-black bg-[#FFE58F] text-amber-950"
                  : showAnswerReveal
                  ? "border-black bg-slate-200 text-slate-700"
                  : isAnswered
                  ? "border-slate-500 bg-white/85 text-slate-600 shadow-none"
                  : timeRemaining <= 5
                  ? "border-black bg-[#FFA39E] text-rose-950 animate-pulse"
                  : "border-black bg-[#C7F284] text-black"
              )}
            >
              {isPaused
                ? `⏸ ${currentPotentialPoints}đ`
                : showAnswerReveal
                ? "Hết giờ"
                : subPhase === "ANNOUNCE"
                ? "Chuẩn bị..."
                : `+${currentPotentialPoints} đ`}
            </div>
          </div>
        </div>
      </div>

      {/* Question Card */}
      <div className="bg-slate-50 p-5 rounded-2xl border-2 border-black flex flex-col gap-3">
        <div className="flex items-center justify-between text-[11px] font-black uppercase text-slate-500">
          <span>
            {qType === "MULTIPLE"
              ? "Chọn nhiều đáp án"
              : qType === "REORDER"
              ? "Sắp xếp thứ tự"
              : qType === "RANGE"
              ? "Ước lượng con số"
              : qType === "TYPE_ANSWER"
              ? "Gõ đáp án ngắn"
              : "Chọn 1 đáp án"}
          </span>
          <span>Điểm tối đa: {basePts}đ</span>
        </div>
        <QuizMediaDisplay
          question={currentQ}
          maxDuration={totalQTime}
          isPaused={isPaused || subPhase !== "OPEN"}
        />
        <h3 className="text-base sm:text-xl font-black text-slate-900 leading-snug">
          {currentQ.prompt}
        </h3>
      </div>

      {/* Answer Input Area (Self-Only) */}
      {subPhase === "ANNOUNCE" ? (
        <div className="p-6 rounded-2xl bg-amber-50 border-2 border-black text-center font-black text-sm animate-pulse">
          📢 Chuẩn bị câu hỏi Tăng Tốc tiếp theo...
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {/* 1. SINGLE */}
          {qType === "SINGLE" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {currentQ.options?.map((opt, idx) => {
                const isSelected = selectedOption === opt || myAnswerRecord?.answer === opt;
                const isCorrectOpt =
                  opt.trim().toLowerCase() === currentQ.correctAnswer.trim().toLowerCase();

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={isAnswered || isPaused || showAnswerReveal}
                    onClick={() => handleSelectSingle(opt)}
                    className={cn(
                      "p-4 rounded-2xl border-2 border-black font-black text-sm text-left flex items-center gap-3 shadow-[2px_3px_0px_#000] transition-all",
                      showAnswerReveal
                        ? isCorrectOpt
                          ? "bg-[#C7F284] ring-3 ring-emerald-600"
                          : isSelected
                          ? "bg-rose-200 opacity-85"
                          : "bg-slate-100 opacity-45"
                        : isAnswered
                        ? isSelected
                          ? "bg-amber-200 ring-2 ring-black"
                          : "bg-slate-100 opacity-50"
                        : `${optionThemes[idx % 4]} active:translate-y-0.5`
                    )}
                  >
                    <span className="w-7 h-7 rounded-xl bg-black text-white text-xs flex items-center justify-center shrink-0">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="flex-1">{opt}</span>
                    {showAnswerReveal && isCorrectOpt && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-800 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* 2. MULTIPLE */}
          {qType === "MULTIPLE" && (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentQ.options?.map((opt, idx) => {
                  const isChecked = selectedMultiple.includes(opt);
                  const isCorrectOpt = (currentQ.correctAnswers || [currentQ.correctAnswer]).some(
                    (a) => a.trim().toLowerCase() === opt.trim().toLowerCase()
                  );
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={isAnswered || isPaused || showAnswerReveal}
                      onClick={() => handleToggleMultiple(opt)}
                      className={cn(
                        "p-3.5 rounded-2xl border-2 border-black font-black text-sm text-left flex items-center gap-3 shadow-[2px_2px_0px_#000] transition-all",
                        showAnswerReveal
                          ? isCorrectOpt
                            ? "bg-[#C7F284] ring-2 ring-emerald-600"
                            : isChecked
                            ? "bg-rose-200"
                            : "bg-slate-100 opacity-45"
                          : isChecked
                          ? "bg-[#FFE58F] ring-2 ring-black"
                          : "bg-white hover:bg-slate-50"
                      )}
                    >
                      <span className="w-6 h-6 rounded-lg border-2 border-black flex items-center justify-center bg-white shrink-0">
                        {isChecked && <Check className="w-4 h-4 text-black" />}
                      </span>
                      <span className="flex-1">{opt}</span>
                    </button>
                  );
                })}
              </div>
              {!isAnswered && !showAnswerReveal && (
                <button
                  type="button"
                  disabled={selectedMultiple.length === 0 || isPaused}
                  onClick={handleConfirmMultiple}
                  className="self-center px-6 py-2.5 rounded-full bg-black text-[#C7F284] font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000] disabled:opacity-50"
                >
                  Xác nhận các đáp án đã chọn
                </button>
              )}
            </div>
          )}

          {/* 3. REORDER */}
          {qType === "REORDER" && (
            <div className="flex flex-col gap-3">
              <div className="relative w-full" style={{ height: `${reorderItems.length * 56}px` }}>
                {reorderItems.map((item, idx) => {
                  const isCorrectSlot = showAnswerReveal && idx <= revealedCorrectUpTo;
                  return (
                    <div
                      key={item}
                      style={{
                        transform: `translateY(${idx * 56}px)`,
                        transition: "transform 450ms cubic-bezier(0.34, 1.25, 0.64, 1)",
                      }}
                      className={cn(
                        "absolute left-0 right-0 h-[48px] px-3.5 rounded-xl border-2 border-black flex items-center justify-between gap-2 shadow-[2px_2px_0px_#000]",
                        isCorrectSlot ? "bg-[#C7F284]" : "bg-white"
                      )}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-6 h-6 rounded-lg bg-black text-white text-xs font-black flex items-center justify-center shrink-0">
                          {isCorrectSlot ? "✓" : idx + 1}
                        </span>
                        <span className="text-xs sm:text-sm font-black truncate">{item}</span>
                      </div>
                      {!isAnswered && !showAnswerReveal && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0 || isPaused}
                            onClick={() => handleMoveReorder(idx, "UP")}
                            className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-[#FFB74D] border border-black text-xs font-black disabled:opacity-30"
                          >
                            ▲
                          </button>
                          <button
                            type="button"
                            disabled={idx === reorderItems.length - 1 || isPaused}
                            onClick={() => handleMoveReorder(idx, "DOWN")}
                            className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-[#FFB74D] border border-black text-xs font-black disabled:opacity-30"
                          >
                            ▼
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              {!isAnswered && !showAnswerReveal && (
                <button
                  type="button"
                  disabled={isPaused}
                  onClick={handleConfirmReorder}
                  className="self-center px-6 py-2.5 rounded-full bg-[#FFB74D] text-black font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000] flex items-center gap-1.5"
                >
                  <ArrowUpDown className="w-4 h-4" /> Xác nhận thứ tự
                </button>
              )}
            </div>
          )}

          {/* 4. RANGE */}
          {qType === "RANGE" && (
            <div className="p-4 rounded-2xl bg-slate-50 border-2 border-black flex flex-col gap-3 items-center">
              <div className="px-5 py-1.5 rounded-xl bg-[#E0BBE4] border-2 border-black text-2xl font-black font-mono">
                {sliderValue}
              </div>
              <div className="w-full flex items-center gap-2">
                <button
                  type="button"
                  disabled={isAnswered || isPaused || showAnswerReveal}
                  onClick={() =>
                    setSliderValue((v) => Math.max(currentQ.rangeMin ?? 0, v - 1))
                  }
                  className="w-8 h-8 rounded-lg bg-white border-2 border-black flex items-center justify-center"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <input
                  type="range"
                  disabled={isAnswered || isPaused || showAnswerReveal}
                  min={currentQ.rangeMin ?? 0}
                  max={currentQ.rangeMax ?? 100}
                  value={sliderValue}
                  onChange={(e) => setSliderValue(parseInt(e.target.value) || 0)}
                  className="flex-1 accent-black"
                />
                <button
                  type="button"
                  disabled={isAnswered || isPaused || showAnswerReveal}
                  onClick={() =>
                    setSliderValue((v) => Math.min(currentQ.rangeMax ?? 100, v + 1))
                  }
                  className="w-8 h-8 rounded-lg bg-white border-2 border-black flex items-center justify-center"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              {!isAnswered && !showAnswerReveal && (
                <button
                  type="button"
                  disabled={isPaused}
                  onClick={handleConfirmRange}
                  className="px-6 py-2 rounded-full bg-[#E0BBE4] text-black font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000] flex items-center gap-1.5"
                >
                  <Sliders className="w-4 h-4" /> Xác nhận {sliderValue}
                </button>
              )}
            </div>
          )}

          {/* 5. TYPE_ANSWER */}
          {qType === "TYPE_ANSWER" && (
            <form onSubmit={handleConfirmTypeAnswer} className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                disabled={isAnswered || isPaused || showAnswerReveal}
                value={typedAnswer}
                onChange={(e) => setTypedAnswer(e.target.value)}
                placeholder="Gõ đáp án của bạn..."
                className="flex-1 px-4 py-3 rounded-xl border-2 border-black font-black text-sm focus:outline-none focus:ring-2 focus:ring-black disabled:bg-slate-100"
              />
              {!isAnswered && !showAnswerReveal && (
                <button
                  type="submit"
                  disabled={!typedAnswer.trim() || isPaused}
                  className="px-5 py-3 rounded-xl bg-[#C7F284] text-black font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000] flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <Send className="w-4 h-4" /> Gửi đáp án
                </button>
              )}
            </form>
          )}
        </div>
      )}

      {/* Reveal Feedback + Explanation */}
      {showAnswerReveal && (
        <div className="flex flex-col gap-2.5 animate-scaleUp">
          <div
            className={cn(
              "p-4 rounded-2xl border-2 border-black flex items-center justify-between text-xs sm:text-sm font-black shadow-[2px_2px_0px_#000]",
              myAnswerRecord?.isCorrect ? "bg-[#C7F284] text-black" : "bg-[#FF8E8E] text-black"
            )}
          >
            <div className="flex items-center gap-2">
              {myAnswerRecord?.isCorrect ? (
                <CheckCircle2 className="w-5 h-5 shrink-0" />
              ) : (
                <XCircle className="w-5 h-5 shrink-0" />
              )}
              <span>
                {myAnswerRecord?.isCorrect
                  ? `CHÍNH XÁC! +${myAnswerRecord.points} điểm`
                  : `Đáp án đúng: ${currentQ.correctAnswer}`}
              </span>
            </div>
          </div>

          {currentQ.explanation && (
            <div className="p-3.5 rounded-2xl bg-[#FFF9E6] border-2 border-black text-xs font-bold text-slate-900 flex items-start gap-2">
              <Lightbulb className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{currentQ.explanation}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
