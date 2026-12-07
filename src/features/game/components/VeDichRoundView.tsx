"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { useGameStore } from "@/features/game/stores/useGameStore";
import {
  Flag,
  Star,
  Bell,
  Clock,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Sparkles,
  Lightbulb,
  Check,
  Send,
  Minus,
  Plus,
  Sliders,
  ArrowUpDown,
} from "lucide-react";
import { sound } from "@/lib/sound";
import { cn, isVietnameseAnswerMatch } from "@/lib/utils";
import { QuizMediaDisplay } from "@/components/common/QuizMediaDisplay";
import { AvatarDisplay } from "@/features/rooms/components/AvatarDisplay";

interface VeDichRoundViewProps {
  isHost?: boolean;
  currentPlayerId?: string;
  gameState?: any;
  serverOffset?: number;
  onOlympiaAction?: (subAction: string, extra?: Record<string, any>) => Promise<any>;
}

export const VeDichRoundView: React.FC<VeDichRoundViewProps> = ({
  isHost = false,
  currentPlayerId,
  gameState,
  serverOffset = 0,
  onOlympiaAction,
}) => {
  const currentRound = useGameStore((s) => s.currentRound);
  const questions = useGameStore((s) => s.questions);
  const players = useGameStore((s) => s.players);
  const updatePlayerScore = useGameStore((s) => s.updatePlayerScore);
  const setRound = useGameStore((s) => s.setRound);

  const isMultiplayer = Boolean(onOlympiaAction && gameState?.olympia);
  const oly = gameState?.olympia;
  const vd = oly?.veDich;
  const isPaused = Boolean(gameState?.isPaused || oly?.isPaused);
  const selfId = currentPlayerId || players[0]?.id || "";

  const roundQuestions = questions.filter((q) => q.round === "VE_DICH");
  const totalTurns = Math.max(1, players.length) * 2;

  // Solo state
  const [localTurnIdx, setLocalTurnIdx] = useState(0);
  const [localSubPhase, setLocalSubPhase] = useState<
    "STAR_CHOICE" | "MAIN_ANSWER" | "STEAL_OPEN" | "STEAL_ANSWER" | "REVEAL"
  >("STAR_CHOICE");
  const [localTimeRem, setLocalTimeRem] = useState(10);
  const [localStarActive, setLocalStarActive] = useState(false);
  const [localStealerId, setLocalStealerId] = useState<string | null>(null);
  const [localSelectedOption, setLocalSelectedOption] = useState<string | null>(null);
  const [localStealerOption, setLocalStealerOption] = useState<string | null>(null);
  const [localResultMsg, setLocalResultMsg] = useState<string | null>(null);

  // Synced multiplayer state
  const [syncedTimeRem, setSyncedTimeRem] = useState(10);
  const advanceLockRef = useRef(false);

  const turnIdx: number = isMultiplayer ? (vd?.turnIdx ?? 0) : localTurnIdx;
  const subPhase: "STAR_CHOICE" | "MAIN_ANSWER" | "STEAL_OPEN" | "STEAL_ANSWER" | "REVEAL" =
    isMultiplayer ? (vd?.subPhase || "STAR_CHOICE") : localSubPhase;
  const activePlayerId: string = isMultiplayer
    ? (vd?.activePlayerId || players[Math.floor(turnIdx / 2) % Math.max(1, players.length)]?.id || "")
    : (players[Math.floor(turnIdx / 2) % Math.max(1, players.length)]?.id || "");
  const starActive: boolean = isMultiplayer ? Boolean(vd?.starActive) : localStarActive;
  const stealerId: string | null = isMultiplayer ? (vd?.stealerId ?? null) : localStealerId;
  const selectedOption: string | null = isMultiplayer
    ? (vd?.selectedOption ?? null)
    : localSelectedOption;
  const stealerOption: string | null = isMultiplayer
    ? (vd?.stealerOption ?? null)
    : localStealerOption;
  const resultMessage: string | null = isMultiplayer ? (vd?.resultMessage ?? null) : localResultMsg;
  const timeRemaining = isMultiplayer ? syncedTimeRem : localTimeRem;

  const isRoundFinished = turnIdx >= totalTurns || roundQuestions.length === 0;
  const currentQ = !isRoundFinished
    ? roundQuestions[turnIdx % roundQuestions.length]
    : undefined;
  const qType = currentQ?.type || "SINGLE";
  const activePlayer = players.find((p) => p.id === activePlayerId);
  const stealerPlayer = players.find((p) => p.id === stealerId);
  const questionNumForPlayer = (turnIdx % 2) + 1;

  // Input states for MULTIPLE / REORDER / RANGE / TYPE_ANSWER
  const [selectedMultiple, setSelectedMultiple] = useState<string[]>([]);
  const [typedAnswer, setTypedAnswer] = useState("");
  const [sliderValue, setSliderValue] = useState<number>(0);
  const [reorderItems, setReorderItems] = useState<string[]>([]);
  const [revealedCorrectUpTo, setRevealedCorrectUpTo] = useState<number>(-1);

  const lastTurnResetRef = useRef<number>(-1);
  useEffect(() => {
    if (!currentQ) return;
    if (lastTurnResetRef.current !== turnIdx) {
      lastTurnResetRef.current = turnIdx;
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
  }, [turnIdx, currentQ, qType]);

  // Step-by-step reorder animation on REVEAL
  const rawTargetReorder = currentQ?.correctOrder?.length
    ? currentQ.correctOrder
    : currentQ?.options || [];
  const targetReorderKey = JSON.stringify(rawTargetReorder);
  const targetReorder = useMemo(() => rawTargetReorder, [targetReorderKey]);

  useEffect(() => {
    if (subPhase !== "REVEAL" || qType !== "REORDER" || !targetReorder.length) {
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
  }, [subPhase, qType, turnIdx, targetReorderKey]);

  // Multiplayer synced timer & host auto-advance
  useEffect(() => {
    if (!isMultiplayer || !oly || isRoundFinished) return;

    const tick = () => {
      if (isPaused) {
        if (typeof oly.pausedRemaining === "number") {
          setSyncedTimeRem(Math.max(0, Math.ceil(oly.pausedRemaining)));
        }
        return;
      }

      const nowSynced = Date.now() + (serverOffset || 0);
      const elapsed = (nowSynced - (oly.phaseStartTime || nowSynced)) / 1000;
      const dur = oly.phaseDuration || 10;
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
  }, [isMultiplayer, oly, isRoundFinished, isPaused, serverOffset, isHost, onOlympiaAction]);

  // Solo mode timer
  useEffect(() => {
    if (isMultiplayer || isPaused || isRoundFinished || !currentQ) return;

    const timer = setInterval(() => {
      setLocalTimeRem((prev) => {
        if (prev <= 1) {
          const basePts = currentQ.points || 20;
          if (localSubPhase === "STAR_CHOICE") {
            setLocalStarActive(false);
            setLocalSubPhase("MAIN_ANSWER");
            return currentQ.timeLimit || 20;
          } else if (localSubPhase === "MAIN_ANSWER") {
            if (localStarActive && activePlayerId) {
              updatePlayerScore(activePlayerId, -basePts);
            }
            if (players.length > 1) {
              setLocalSubPhase("STEAL_OPEN");
              setLocalResultMsg(
                `⏰ Hết giờ! Quyền bấm chuông cướp điểm (50% = ${Math.round(basePts * 0.5)}đ) đã mở!`
              );
              return 5;
            } else {
              setLocalSubPhase("REVEAL");
              setLocalResultMsg(`⏰ Hết giờ! Đáp án đúng là: ${currentQ.correctAnswer}`);
              return 3;
            }
          } else if (localSubPhase === "STEAL_OPEN") {
            setLocalSubPhase("REVEAL");
            setLocalResultMsg(
              `Không có thí sinh nào bấm chuông cướp điểm. Đáp án đúng: ${currentQ.correctAnswer}`
            );
            return 3;
          } else if (localSubPhase === "STEAL_ANSWER") {
            const stealPts = Math.round(basePts * 0.5);
            if (localStealerId) updatePlayerScore(localStealerId, -stealPts);
            setLocalSubPhase("REVEAL");
            setLocalResultMsg(
              `⏰ Hết 15 giây cướp điểm, bị trừ -${stealPts}đ! Đáp án đúng: ${currentQ.correctAnswer}`
            );
            return 3;
          } else if (localSubPhase === "REVEAL") {
            const nextT = localTurnIdx + 1;
            if (nextT >= totalTurns) {
              setRound("FINISHED");
            } else {
              setLocalTurnIdx(nextT);
              setLocalSubPhase("STAR_CHOICE");
              setLocalStarActive(false);
              setLocalStealerId(null);
              setLocalSelectedOption(null);
              setLocalStealerOption(null);
              setLocalResultMsg(null);
            }
            return 10;
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isMultiplayer,
    isPaused,
    isRoundFinished,
    currentQ,
    localSubPhase,
    localStarActive,
    localStealerId,
    localTurnIdx,
  ]);

  if (currentRound === "VE_DICH" && isRoundFinished) {
    return (
      <div className="p-8 text-center bg-white rounded-3xl border-2 border-black shadow-[4px_5px_0px_#000] flex flex-col items-center">
        <Sparkles className="w-12 h-12 text-amber-500 mb-2 animate-bounce" />
        <h3 className="text-xl font-black text-slate-900 mb-1">ĐÃ HOÀN THÀNH VÒNG VỀ ĐÍCH!</h3>
        <p className="text-sm text-slate-600 mb-5">
          Tất cả thí sinh đã hoàn thành trọn vẹn 2 câu hỏi Về Đích của mình.
        </p>
        <button
          onClick={() => {
            if (isMultiplayer && onOlympiaAction) {
              onOlympiaAction("SET_ROUND", { round: "FINISHED" });
            } else {
              setRound("FINISHED");
            }
          }}
          className="px-6 py-3 rounded-2xl bg-[#C7F284] hover:bg-[#b8eb6a] text-black font-black text-sm border-2 border-black shadow-[3px_3px_0px_#000] transition-all flex items-center gap-2"
        >
          Xem kết quả chung cuộc <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  if (!currentQ) return null;

  const basePts = currentQ.points || 20;
  const stealPts = Math.round(basePts * 0.5);
  const isMyMainTurn = !isMultiplayer || !currentPlayerId || currentPlayerId === activePlayerId;
  const isMyStealTurn = !isMultiplayer || !currentPlayerId || currentPlayerId === stealerId;
  const canIClickSteal =
    !isPaused &&
    subPhase === "STEAL_OPEN" &&
    (!isMultiplayer || (Boolean(currentPlayerId) && currentPlayerId !== activePlayerId));

  // Handlers
  const handleChooseStar = async (useStar: boolean) => {
    if (isPaused || subPhase !== "STAR_CHOICE" || !isMyMainTurn) return;
    sound.playClick();
    if (isMultiplayer && onOlympiaAction) {
      await onOlympiaAction("VD_CHOOSE_STAR", { useStar });
      return;
    }
    setLocalStarActive(useStar);
    setLocalSubPhase("MAIN_ANSWER");
    setLocalTimeRem(currentQ.timeLimit || 20);
    setLocalResultMsg(
      useStar
        ? `⭐ ${activePlayer?.name || "Thí sinh"} ĐÃ ĐẶT NGÔI SAO HY VỌNG!`
        : `${activePlayer?.name || "Thí sinh"} bắt đầu trả lời câu hỏi!`
    );
  };

  const submitUnifiedAnswer = async (answerVal: any, isCorrect: boolean) => {
    if (isPaused) return;
    if (subPhase === "MAIN_ANSWER" && isMyMainTurn) {
      sound.playClick();
      if (isMultiplayer && onOlympiaAction) {
        if (isCorrect) sound.playCorrect();
        else sound.playWrong();
        await onOlympiaAction("VD_MAIN_ANSWER", { answer: answerVal, isCorrect });
        return;
      }
      setLocalSelectedOption(typeof answerVal === "string" ? answerVal : JSON.stringify(answerVal));
      if (isCorrect) {
        sound.playCorrect();
        const pts = localStarActive ? basePts * 2 : basePts;
        updatePlayerScore(activePlayerId, pts);
        setLocalResultMsg(`🎉 CHÍNH XÁC! ${activePlayer?.name} giành được +${pts}đ!`);
        setLocalSubPhase("REVEAL");
        setLocalTimeRem(3);
      } else {
        sound.playWrong();
        if (localStarActive) updatePlayerScore(activePlayerId, -basePts);
        if (players.length > 1) {
          setLocalSubPhase("STEAL_OPEN");
          setLocalTimeRem(5);
          setLocalResultMsg(
            `❌ Chưa chính xác! Chuông cướp điểm (50% = ${stealPts}đ) ĐÃ MỞ trong 5 giây!`
          );
        } else {
          setLocalSubPhase("REVEAL");
          setLocalTimeRem(3);
          setLocalResultMsg(`❌ Chưa chính xác! Đáp án đúng là: ${currentQ.correctAnswer}`);
        }
      }
    } else if (subPhase === "STEAL_ANSWER" && isMyStealTurn) {
      sound.playClick();
      if (isMultiplayer && onOlympiaAction) {
        if (isCorrect) sound.playCorrect();
        else sound.playWrong();
        await onOlympiaAction("VD_STEAL_ANSWER", { answer: answerVal, isCorrect });
        return;
      }
      setLocalStealerOption(typeof answerVal === "string" ? answerVal : JSON.stringify(answerVal));
      if (isCorrect && localStealerId) {
        sound.playCorrect();
        updatePlayerScore(localStealerId, stealPts);
        updatePlayerScore(activePlayerId, -stealPts);
        setLocalResultMsg(
          `⚡ CƯỚP ĐIỂM THÀNH CÔNG! ${stealerPlayer?.name} lấy +${stealPts}đ từ ${activePlayer?.name}!`
        );
      } else if (localStealerId) {
        sound.playWrong();
        updatePlayerScore(localStealerId, -stealPts);
        setLocalResultMsg(
          `❌ CƯỚP ĐIỂM THẤT BẠI! ${stealerPlayer?.name} bị trừ -${stealPts}đ! Đáp án đúng: ${currentQ.correctAnswer}`
        );
      }
      setLocalSubPhase("REVEAL");
      setLocalTimeRem(3);
    }
  };

  const handleMainAnswer = (opt: string) => {
    const isCorrect = opt.trim().toLowerCase() === currentQ.correctAnswer.trim().toLowerCase();
    submitUnifiedAnswer(opt, isCorrect);
  };

  const handleStealBuzz = async () => {
    if (!canIClickSteal) return;
    sound.playBuzzer();
    if (isMultiplayer && onOlympiaAction) {
      await onOlympiaAction("VD_STEAL_BUZZ");
      return;
    }
    const candidate = players.find((p) => p.id !== activePlayerId);
    if (!candidate) return;
    setLocalStealerId(candidate.id);
    setLocalSubPhase("STEAL_ANSWER");
    setLocalTimeRem(15);
    setLocalResultMsg(`🔔 ${candidate.name} bấm chuông cướp điểm! (15 giây chọn đáp án)`);
  };

  const handleStealAnswer = (opt: string) => {
    const isCorrect = opt.trim().toLowerCase() === currentQ.correctAnswer.trim().toLowerCase();
    submitUnifiedAnswer(opt, isCorrect);
  };

  return (
    <div className="w-full bg-white rounded-3xl p-4 sm:p-5 border-2 border-black shadow-[3px_4px_0px_#000] flex flex-col gap-3.5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-black pb-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-1 rounded-xl bg-black text-[#C7F284] font-black text-xs uppercase tracking-wider flex items-center gap-1">
              <Flag className="w-3.5 h-3.5" /> Vòng 4: Về Đích
            </span>
            <span className="text-xs font-black text-slate-700">
              Lượt {turnIdx + 1}/{totalTurns} • Câu {questionNumForPlayer}/2 của{" "}
              <strong className="text-indigo-700">{activePlayer?.name}</strong> • Gói{" "}
              <strong className="text-amber-700">{basePts} điểm</strong>
            </span>
          </div>
          <p className="text-[11px] font-bold text-slate-500 mt-1">
            ⭐ Mỗi thí sinh có 2 câu hỏi ưu tiên. Có thể chọn Ngôi sao hy vọng (x2 điểm). Nếu sai, thí sinh khác bấm chuông cướp 50% điểm ({stealPts}đ)!
          </p>
        </div>

        {/* Synced Phase Timer */}
        <div
          className={cn(
            "flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-mono font-black text-xs border-2 border-black shadow-[1px_1px_0px_#000]",
            isPaused
              ? "bg-[#FFE58F] text-amber-950"
              : timeRemaining <= 3
              ? "bg-rose-500 text-white animate-pulse"
              : "bg-white text-slate-900"
          )}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>{isPaused ? `⏸ ${timeRemaining}s` : `${timeRemaining}s`}</span>
        </div>
      </div>

      {/* Active Player Spotlight */}
      <div className="p-3.5 rounded-2xl bg-indigo-50 border-2 border-black flex flex-wrap items-center justify-between gap-3 shadow-[2px_2px_0px_#000]">
        <div className="flex items-center gap-3">
          <AvatarDisplay avatar={activePlayer?.avatar} size="sm" />
          <div>
            <div className="text-[10px] font-black uppercase text-indigo-700">
              Thí sinh đang Về Đích (Câu {questionNumForPlayer}/2)
            </div>
            <div className="text-sm font-black text-slate-900">
              {activePlayer?.name} ({activePlayer?.score}đ)
            </div>
          </div>
        </div>

        {starActive && (
          <span className="px-3 py-1 rounded-full bg-amber-300 border-2 border-black text-black text-xs font-black flex items-center gap-1 animate-pulse">
            <Star className="w-3.5 h-3.5 fill-amber-600 text-amber-800" />
            NGÔI SAO HY VỌNG (x2 = {basePts * 2}đ)
          </span>
        )}
      </div>

      {/* PHASE 1: STAR OF HOPE CHOICE (Question hidden until chosen!) */}
      {subPhase === "STAR_CHOICE" ? (
        <div className="p-6 rounded-2xl bg-amber-50 border-2 border-black flex flex-col items-center text-center gap-4 shadow-[3px_3px_0px_#000]">
          <Star className="w-10 h-10 text-amber-500 fill-amber-400 animate-bounce" />
          <div>
            <h3 className="text-base sm:text-lg font-black text-slate-900">
              {isMyMainTurn
                ? `Bạn có muốn chọn NGÔI SAO HY VỌNG cho câu hỏi ${basePts} điểm này không?`
                : `⏳ Đang chờ ${activePlayer?.name} quyết định chọn Ngôi sao hy vọng (${timeRemaining}s)...`}
            </h3>
            <p className="text-xs font-bold text-slate-600 mt-1">
              Đặt Ngôi sao hy vọng: Trả lời đúng được <strong>+{basePts * 2}đ (x2)</strong>, trả lời sai bị trừ <strong>-{basePts}đ</strong>!
            </p>
          </div>

          {isMyMainTurn && (
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                disabled={isPaused}
                onClick={() => handleChooseStar(true)}
                className="px-5 py-3 rounded-2xl bg-amber-400 hover:bg-amber-500 text-black font-black text-xs sm:text-sm border-2 border-black shadow-[3px_3px_0px_#000] flex items-center gap-2 active:translate-y-0.5 disabled:opacity-50"
              >
                <Star className="w-4 h-4 fill-black" /> Đặt Ngôi sao hy vọng (x2)
              </button>
              <button
                type="button"
                disabled={isPaused}
                onClick={() => handleChooseStar(false)}
                className="px-5 py-3 rounded-2xl bg-white hover:bg-slate-100 text-slate-900 font-black text-xs sm:text-sm border-2 border-black shadow-[3px_3px_0px_#000] active:translate-y-0.5 disabled:opacity-50"
              >
                Không đặt (Chơi thường)
              </button>
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Question Display */}
          <div className="bg-slate-50 p-5 rounded-2xl border-2 border-black flex flex-col gap-3">
            <div className="flex items-center justify-between text-xs font-black uppercase text-slate-500">
              <span>{currentQ.category || "Tổng hợp"}</span>
              <span>
                {basePts} Điểm {starActive && `(⭐ x2 = ${basePts * 2}đ)`}
              </span>
            </div>
            <QuizMediaDisplay question={currentQ} />
            <h3 className="text-base sm:text-xl font-black text-slate-900 leading-snug">
              {currentQ.prompt}
            </h3>
          </div>

          {/* Result / Status Banner */}
          {resultMessage && (
            <div
              className={cn(
                "p-3.5 rounded-2xl border-2 border-black text-xs font-black flex items-center gap-2 shadow-[2px_2px_0px_#000]",
                subPhase === "REVEAL" ? "bg-[#C7F284] text-black" : "bg-amber-100 text-amber-950"
              )}
            >
              <span>{resultMessage}</span>
            </div>
          )}

          {/* STEAL BUZZER BUTTON (Only during STEAL_OPEN for other players!) */}
          {subPhase === "STEAL_OPEN" && (
            <button
              type="button"
              disabled={!canIClickSteal}
              onClick={handleStealBuzz}
              className={cn(
                "w-full py-5 px-8 rounded-2xl border-[3px] border-black font-black text-base sm:text-lg uppercase tracking-wider flex items-center justify-center gap-3 transition-all shadow-[4px_5px_0px_#000]",
                canIClickSteal
                  ? "bg-rose-500 hover:bg-rose-600 text-white cursor-pointer animate-pulse active:translate-y-0.5"
                  : "bg-slate-200 text-slate-500 border-slate-400 shadow-none cursor-not-allowed"
              )}
            >
              <Bell className={cn("w-6 h-6", canIClickSteal && "animate-bounce")} />
              <span>
                {currentPlayerId === activePlayerId
                  ? `⏳ Chờ các thí sinh khác bấm chuông cướp điểm (${timeRemaining}s)...`
                  : `🔔 BẤM CHUÔNG CƯỚP ĐIỂM (+${stealPts}đ / -${stealPts}đ) — ${timeRemaining}s`}
              </span>
            </button>
          )}

          {/* Answer Input Area (Supports all 5 Quiz formats) */}
          {(() => {
            const canInteractNow =
              !isPaused &&
              ((subPhase === "MAIN_ANSWER" && isMyMainTurn) ||
                (subPhase === "STEAL_ANSWER" && isMyStealTurn));

            if (qType === "MULTIPLE") {
              return (
                <div className="flex flex-col gap-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {currentQ.options?.map((opt, idx) => {
                      const isChecked = selectedMultiple.includes(opt);
                      const isCorrectOpt = (currentQ.correctAnswers || [currentQ.correctAnswer]).some(
                        (a) => a.trim().toLowerCase() === opt.trim().toLowerCase()
                      );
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
                            "p-3.5 rounded-2xl border-2 border-black font-black text-xs sm:text-sm text-left flex items-center gap-3 shadow-[2px_2px_0px_#000]",
                            subPhase === "REVEAL"
                              ? isCorrectOpt
                                ? "bg-[#C7F284] ring-2 ring-emerald-600"
                                : isChecked
                                ? "bg-rose-200"
                                : "bg-slate-100 opacity-45"
                              : isChecked
                              ? "bg-[#FFE58F] ring-2 ring-black"
                              : canInteractNow
                              ? "bg-white hover:bg-amber-50"
                              : "bg-slate-100 opacity-60 cursor-not-allowed"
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
                  {canInteractNow && (
                    <button
                      type="button"
                      disabled={selectedMultiple.length === 0}
                      onClick={() => {
                        const expected = (currentQ.correctAnswers || [currentQ.correctAnswer]).map((s) =>
                          s.trim().toLowerCase()
                        );
                        const chosen = selectedMultiple.map((s) => s.trim().toLowerCase());
                        const ok =
                          expected.length === chosen.length &&
                          expected.every((item) => chosen.includes(item));
                        submitUnifiedAnswer(selectedMultiple, ok);
                      }}
                      className="self-center px-6 py-2.5 rounded-full bg-black text-[#C7F284] font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000] disabled:opacity-50"
                    >
                      Xác nhận các đáp án đã chọn
                    </button>
                  )}
                </div>
              );
            }

            if (qType === "REORDER") {
              return (
                <div className="flex flex-col gap-3">
                  <div className="relative w-full" style={{ height: `${reorderItems.length * 54}px` }}>
                    {reorderItems.map((item, idx) => {
                      const isCorrectSlot = subPhase === "REVEAL" && idx <= revealedCorrectUpTo;
                      return (
                        <div
                          key={item}
                          style={{
                            transform: `translateY(${idx * 54}px)`,
                            transition: "transform 400ms cubic-bezier(0.34, 1.25, 0.64, 1)",
                          }}
                          className={cn(
                            "absolute left-0 right-0 h-[46px] px-3.5 rounded-xl border-2 border-black flex items-center justify-between gap-2 shadow-[2px_2px_0px_#000]",
                            isCorrectSlot ? "bg-[#C7F284]" : "bg-white"
                          )}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-6 h-6 rounded-lg bg-black text-white text-xs font-black flex items-center justify-center shrink-0">
                              {isCorrectSlot ? "✓" : idx + 1}
                            </span>
                            <span className="text-xs sm:text-sm font-black truncate">{item}</span>
                          </div>
                          {canInteractNow && (
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => {
                                  sound.playClick();
                                  setReorderItems((prev) => {
                                    const next = [...prev];
                                    const [m] = next.splice(idx, 1);
                                    next.splice(idx - 1, 0, m);
                                    return next;
                                  });
                                }}
                                className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-[#FFB74D] border border-black text-xs font-black disabled:opacity-30"
                              >
                                ▲
                              </button>
                              <button
                                type="button"
                                disabled={idx === reorderItems.length - 1}
                                onClick={() => {
                                  sound.playClick();
                                  setReorderItems((prev) => {
                                    const next = [...prev];
                                    const [m] = next.splice(idx, 1);
                                    next.splice(idx + 1, 0, m);
                                    return next;
                                  });
                                }}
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
                  {canInteractNow && (
                    <button
                      type="button"
                      onClick={() => {
                        const targetOrder = currentQ.correctOrder || currentQ.options || [];
                        const ok =
                          targetOrder.length === reorderItems.length &&
                          targetOrder.every(
                            (it, i) => it.trim().toLowerCase() === reorderItems[i].trim().toLowerCase()
                          );
                        submitUnifiedAnswer(reorderItems, ok);
                      }}
                      className="self-center px-6 py-2.5 rounded-full bg-[#FFB74D] text-black font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000] flex items-center gap-1.5"
                    >
                      <ArrowUpDown className="w-4 h-4" /> Xác nhận thứ tự
                    </button>
                  )}
                </div>
              );
            }

            if (qType === "RANGE") {
              return (
                <div className="p-4 rounded-2xl bg-slate-50 border-2 border-black flex flex-col gap-3 items-center">
                  <div className="px-5 py-1.5 rounded-xl bg-[#E0BBE4] border-2 border-black text-2xl font-black font-mono">
                    {sliderValue}
                  </div>
                  <div className="w-full flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!canInteractNow}
                      onClick={() => setSliderValue((v) => Math.max(currentQ.rangeMin ?? 0, v - 1))}
                      className="w-8 h-8 rounded-lg bg-white border-2 border-black flex items-center justify-center disabled:opacity-40"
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
                      className="w-8 h-8 rounded-lg bg-white border-2 border-black flex items-center justify-center disabled:opacity-40"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {canInteractNow && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = currentQ.rangeCorrect ?? (parseInt(currentQ.correctAnswer) || 0);
                        const tol = currentQ.rangeTolerance ?? 2;
                        submitUnifiedAnswer(sliderValue, Math.abs(sliderValue - target) <= tol);
                      }}
                      className="px-6 py-2 rounded-full bg-[#E0BBE4] text-black font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000] flex items-center gap-1.5"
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
                    const ok = isVietnameseAnswerMatch(
                      typedAnswer,
                      currentQ.correctAnswer,
                      currentQ.acceptedAnswers
                    );
                    submitUnifiedAnswer(typedAnswer.trim(), ok);
                  }}
                  className="flex flex-col sm:flex-row gap-2.5"
                >
                  <input
                    type="text"
                    disabled={!canInteractNow}
                    value={typedAnswer}
                    onChange={(e) => setTypedAnswer(e.target.value)}
                    placeholder="Gõ đáp án của bạn..."
                    className="flex-1 px-4 py-3 rounded-xl border-2 border-black font-black text-sm focus:outline-none focus:ring-2 focus:ring-black disabled:bg-slate-100"
                  />
                  {canInteractNow && (
                    <button
                      type="submit"
                      disabled={!typedAnswer.trim()}
                      className="px-5 py-3 rounded-xl bg-[#C7F284] text-black font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000] flex items-center justify-center gap-1.5 disabled:opacity-50"
                    >
                      <Send className="w-4 h-4" /> Gửi đáp án
                    </button>
                  )}
                </form>
              );
            }

            return (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {currentQ.options?.map((option, idx) => {
                  const letter = String.fromCharCode(65 + idx);
                  const isCorrectAns =
                    option.trim().toLowerCase() === currentQ.correctAnswer.trim().toLowerCase();
                  const isPicked = selectedOption === option || stealerOption === option;

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={!canInteractNow}
                      onClick={() => {
                        if (subPhase === "MAIN_ANSWER") handleMainAnswer(option);
                        else if (subPhase === "STEAL_ANSWER") handleStealAnswer(option);
                      }}
                      className={cn(
                        "flex items-center gap-3 p-3.5 rounded-2xl border-2 border-black transition-all font-bold text-xs sm:text-sm text-left shadow-[2px_2px_0px_#000]",
                        subPhase === "REVEAL"
                          ? isCorrectAns
                            ? "bg-[#C7F284] ring-2 ring-emerald-600 font-black"
                            : isPicked
                            ? "bg-rose-200"
                            : "bg-slate-100 opacity-45"
                          : canInteractNow
                          ? "bg-white hover:bg-amber-50 cursor-pointer active:translate-y-0.5"
                          : "bg-slate-100 opacity-60 cursor-not-allowed"
                      )}
                    >
                      <div className="w-7 h-7 rounded-xl bg-black text-white flex items-center justify-center font-black text-xs shrink-0">
                        {letter}
                      </div>
                      <span className="flex-1 font-extrabold">{option}</span>
                      {subPhase === "REVEAL" && isCorrectAns && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-800 shrink-0" />
                      )}
                      {subPhase === "REVEAL" && isPicked && !isCorrectAns && (
                        <XCircle className="w-4 h-4 text-rose-700 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })()}

          {/* Explanation on REVEAL */}
          {subPhase === "REVEAL" && currentQ.explanation && (
            <div className="p-3.5 rounded-2xl bg-[#FFF9E6] border-2 border-black text-xs font-bold text-slate-900 flex items-start gap-2">
              <Lightbulb className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{currentQ.explanation}</span>
            </div>
          )}
        </>
      )}
    </div>
  );
};
