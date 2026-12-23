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
import { cn, isVietnameseAnswerMatch, resolveVeDichQuestion } from "@/lib/utils";
import { QuizMediaDisplay } from "@/components/common/QuizMediaDisplay";
import { ReorderDragList } from "@/components/common/ReorderDragList";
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
  const questionsPerPlayer = Math.max(1, Number(oly?.veDichPerPlayer ?? gameState?.veDichPerPlayer ?? 2));

  // Snapshot descending Round 3 standings once when entering Về Đích in solo mode
  const [localTurnOrderIds] = useState<string[]>(() =>
    [...players].sort((a, b) => (b.score || 0) - (a.score || 0)).map((p) => p.id)
  );
  const turnOrderPlayerIds: string[] = isMultiplayer
    ? Array.isArray(vd?.turnOrderPlayerIds) && vd.turnOrderPlayerIds.length > 0
      ? vd.turnOrderPlayerIds
      : [...players].sort((a, b) => (b.score || 0) - (a.score || 0)).map((p) => p.id)
    : localTurnOrderIds.length > 0
    ? localTurnOrderIds
    : players.map((p) => p.id);
  const totalTurns = Math.max(1, turnOrderPlayerIds.length || players.length) * questionsPerPlayer;

  // Solo state
  const [localTurnIdx, setLocalTurnIdx] = useState(0);
  const [localSubPhase, setLocalSubPhase] = useState<
    "STAR_CHOICE" | "MAIN_ANSWER" | "STEAL_OPEN" | "STEAL_ANSWER" | "REVEAL"
  >("STAR_CHOICE");
  const [localTimeRem, setLocalTimeRem] = useState(10);
  const [localStarActive, setLocalStarActive] = useState(false);
  const [localStarsUsedByPlayer, setLocalStarsUsedByPlayer] = useState<Record<string, number>>({});
  const [localStealerId, setLocalStealerId] = useState<string | null>(null);
  const [localStealAnswers, setLocalStealAnswers] = useState<Record<string, { answer: string; isCorrect: boolean }>>({});
  const [localStealSkippedIds, setLocalStealSkippedIds] = useState<string[]>([]);
  const [localStealRemainingOnBuzz, setLocalStealRemainingOnBuzz] = useState<number>(30);
  const [localSelectedOption, setLocalSelectedOption] = useState<string | null>(null);
  const [localStealerOption, setLocalStealerOption] = useState<string | null>(null);
  const [localResultMsg, setLocalResultMsg] = useState<string | null>(null);

  // Synced multiplayer state
  const [syncedTimeRem, setSyncedTimeRem] = useState(10);
  const [isStealBuzzerReady, setIsStealBuzzerReady] = useState(true);
  const advanceLockRef = useRef(false);

  const turnIdx: number = isMultiplayer ? (vd?.turnIdx ?? 0) : localTurnIdx;
  const subPhase: "STAR_CHOICE" | "MAIN_ANSWER" | "STEAL_OPEN" | "STEAL_ANSWER" | "REVEAL" =
    isMultiplayer ? (vd?.subPhase || "STAR_CHOICE") : localSubPhase;
  const activePlayerId: string = isMultiplayer
    ? (vd?.activePlayerId || turnOrderPlayerIds[Math.floor(turnIdx / questionsPerPlayer) % Math.max(1, turnOrderPlayerIds.length)] || "")
    : (turnOrderPlayerIds[Math.floor(turnIdx / questionsPerPlayer) % Math.max(1, turnOrderPlayerIds.length)] || "");
  const starActive: boolean = isMultiplayer ? Boolean(vd?.starActive) : localStarActive;
  const starsUsedByPlayer: Record<string, number> = isMultiplayer
    ? (vd?.starsUsedByPlayer || {})
    : localStarsUsedByPlayer;
  const activePlayerStarsUsed = starsUsedByPlayer[activePlayerId] || 0;
  const starsRemaining = Math.max(0, 2 - activePlayerStarsUsed);
  const canUseStar = starsRemaining > 0;
  const stealerId: string | null = isMultiplayer ? (vd?.stealerId ?? null) : localStealerId;
  const stealAnswers: Record<string, { answer: string; isCorrect: boolean }> = isMultiplayer
    ? (vd?.stealAnswers || {})
    : localStealAnswers;
  const stealSkippedPlayerIds: string[] = isMultiplayer
    ? (vd?.stealSkippedPlayerIds || [])
    : localStealSkippedIds;
  const otherPlayers = players.filter((p) => p.id !== activePlayerId && !String(p.id).startsWith("bot-"));
  const stealDoneCount = otherPlayers.filter(
    (p) => Boolean(stealAnswers[p.id]) || stealSkippedPlayerIds.includes(p.id)
  ).length;
  const hasAlreadyStolen = Boolean(selfId && stealAnswers[selfId]);
  const hasAlreadySkipped = Boolean(selfId && stealSkippedPlayerIds.includes(selfId));
  const selectedOption: string | null = isMultiplayer
    ? (vd?.selectedOption ?? null)
    : localSelectedOption;
  const stealerOption: string | null = isMultiplayer
    ? (vd?.stealerOption ?? null)
    : localStealerOption;
  const resultMessage: string | null = isMultiplayer ? (vd?.resultMessage ?? null) : localResultMsg;
  const timeRemaining = isMultiplayer ? syncedTimeRem : localTimeRem;

  const isRoundFinished = turnIdx >= totalTurns || roundQuestions.length === 0;
  const baseQ = !isRoundFinished
    ? roundQuestions[turnIdx % roundQuestions.length]
    : undefined;
  const currentQ = resolveVeDichQuestion(baseQ, starActive);
  const qType = currentQ?.type || "SINGLE";
  const activePlayer = players.find((p) => p.id === activePlayerId);
  const stealerPlayer = players.find((p) => p.id === stealerId);
  const questionNumForPlayer = (turnIdx % questionsPerPlayer) + 1;

  // Input states for MULTIPLE / REORDER / RANGE / TYPE_ANSWER
  const [selectedMultiple, setSelectedMultiple] = useState<string[]>([]);
  const [typedAnswer, setTypedAnswer] = useState("");
  const [sliderValue, setSliderValue] = useState<number>(0);
  const [reorderItems, setReorderItems] = useState<string[]>([]);
  const [revealedCorrectUpTo, setRevealedCorrectUpTo] = useState<number>(-1);

  const lastTurnResetRef = useRef<string>("");
  useEffect(() => {
    if (!currentQ) return;
    const resetKey = `${turnIdx}-${starActive ? 1 : 0}`;
    if (lastTurnResetRef.current !== resetKey) {
      lastTurnResetRef.current = resetKey;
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
      setSyncedTimeRem((prev) => (prev === rem ? prev : rem));

      const stealReady =
        vd?.subPhase !== "STEAL_OPEN" || !vd?.buzzOpenAt || nowSynced >= vd.buzzOpenAt;
      setIsStealBuzzerReady((prev) => (prev === stealReady ? prev : stealReady));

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
    const interval = setInterval(tick, 50);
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
              setLocalStealerId(null);
              setLocalStealAnswers({});
              setLocalStealSkippedIds([]);
              setLocalStealRemainingOnBuzz(30);
              setLocalResultMsg(
                `⏰ Hết giờ! Mở chuông cướp điểm 30 giây (+${Math.round(basePts * 0.5)}đ) — mỗi người bấm tối đa 1 lần, đúng là dừng!`
              );
              return 30;
            } else {
              setLocalSubPhase("REVEAL");
              setLocalResultMsg(`⏰ Hết giờ! Đáp án đúng là: ${currentQ.correctAnswer}`);
              return 6;
            }
          } else if (localSubPhase === "STEAL_OPEN") {
            setLocalSubPhase("REVEAL");
            setLocalResultMsg(
              Object.keys(localStealAnswers).length === 0
                ? `⏰ Hết 30s! Không có thí sinh nào bấm chuông cướp điểm. Đáp án đúng: ${currentQ.correctAnswer}`
                : `⏰ Hết giờ cướp điểm! Không có thí sinh nào cướp điểm thành công. Đáp án đúng: ${currentQ.correctAnswer}`
            );
            return 6;
          } else if (localSubPhase === "STEAL_ANSWER") {
            const stealPts = Math.round(basePts * 0.5);
            const nextStealAnswers = localStealerId
              ? { ...localStealAnswers, [localStealerId]: { answer: "", isCorrect: false } }
              : localStealAnswers;
            const failedPlayer = players.find((p) => p.id === localStealerId);
            if (localStealerId) {
              updatePlayerScore(localStealerId, -stealPts);
              setLocalStealAnswers(nextStealAnswers);
            }
            setLocalStealerId(null);
            const hasRemainingStealer = players.some(
              (p) => p.id !== activePlayerId && !nextStealAnswers[p.id]
            );
            if (hasRemainingStealer && localStealRemainingOnBuzz > 0) {
              setLocalSubPhase("STEAL_OPEN");
              setLocalResultMsg(
                `⏰ ${failedPlayer?.name || "Thí sinh"} hết 15 giây cướp điểm (-${stealPts}đ)! Chuông mở lại (${localStealRemainingOnBuzz}s) cho thí sinh khác!`
              );
              return localStealRemainingOnBuzz;
            }
            setLocalSubPhase("REVEAL");
            setLocalResultMsg(
              `⏰ ${failedPlayer?.name || "Thí sinh"} hết 15 giây cướp điểm (-${stealPts}đ)! Đáp án đúng: ${currentQ.correctAnswer}`
            );
            return 6;
          } else if (localSubPhase === "REVEAL") {
            const nextT = localTurnIdx + 1;
            if (nextT >= totalTurns) {
              setRound("FINISHED");
            } else {
              setLocalTurnIdx(nextT);
              setLocalSubPhase("STAR_CHOICE");
              setLocalStarActive(false);
              setLocalStealerId(null);
              setLocalStealAnswers({});
              setLocalStealSkippedIds([]);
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
    localStealAnswers,
    localStealRemainingOnBuzz,
    localTurnIdx,
  ]);

  if (currentRound === "VE_DICH" && isRoundFinished) {
    return (
      <div className="p-8 text-center bg-white rounded-3xl border-2 border-black shadow-[4px_5px_0px_#000] flex flex-col items-center">
        <Sparkles className="w-12 h-12 text-amber-500 mb-2 animate-bounce" />
        <h3 className="text-xl font-black text-slate-900 mb-1">ĐÃ HOÀN THÀNH VÒNG VỀ ĐÍCH!</h3>
        <p className="text-sm text-slate-600 mb-5">
          Tất cả thí sinh đã hoàn thành trọn vẹn {questionsPerPlayer} câu hỏi Về Đích của mình.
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
  const isStealBuzzerLockedBySync = isMultiplayer && subPhase === "STEAL_OPEN" && !isStealBuzzerReady;
  const canIClickSteal =
    !isPaused &&
    subPhase === "STEAL_OPEN" &&
    !isStealBuzzerLockedBySync &&
    (!isMultiplayer ||
      Boolean(
        currentPlayerId &&
          currentPlayerId !== activePlayerId &&
          !stealAnswers[currentPlayerId] &&
          !stealSkippedPlayerIds.includes(currentPlayerId)
      ));
  const canIClickSkip =
    !isPaused &&
    subPhase === "STEAL_OPEN" &&
    (!isMultiplayer ||
      Boolean(
        currentPlayerId &&
          currentPlayerId !== activePlayerId &&
          !stealAnswers[currentPlayerId] &&
          !stealSkippedPlayerIds.includes(currentPlayerId)
      ));

  // Handlers
  const handleChooseStar = async (useStar: boolean) => {
    if (isPaused || subPhase !== "STAR_CHOICE" || !isMyMainTurn) return;
    if (useStar && !canUseStar) return;
    sound.playClick();
    if (isMultiplayer && onOlympiaAction) {
      await onOlympiaAction("VD_CHOOSE_STAR", { useStar });
      return;
    }
    setLocalStarActive(useStar);
    if (useStar && activePlayerId) {
      setLocalStarsUsedByPlayer((prev) => ({
        ...prev,
        [activePlayerId]: (prev[activePlayerId] || 0) + 1,
      }));
    }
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
        setLocalTimeRem(6);
      } else {
        sound.playWrong();
        if (localStarActive) updatePlayerScore(activePlayerId, -basePts);
        if (players.length > 1) {
          setLocalSubPhase("STEAL_OPEN");
          setLocalStealerId(null);
          setLocalStealAnswers({});
          setLocalStealSkippedIds([]);
          setLocalStealRemainingOnBuzz(30);
          setLocalTimeRem(30);
          setLocalResultMsg(
            `❌ Chưa chính xác! Mở chuông cướp điểm 30 giây (+${stealPts}đ) — mỗi người bấm tối đa 1 lần, đúng là dừng!`
          );
        } else {
          setLocalSubPhase("REVEAL");
          setLocalTimeRem(6);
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
      const soloStealer =
        players.find((p) => p.id === localStealerId) ||
        players.find((p) => p.id !== activePlayerId && !localStealAnswers[p.id]);
      const ansStr = typeof answerVal === "string" ? answerVal : JSON.stringify(answerVal);
      setLocalStealerOption(ansStr);
      if (soloStealer) {
        const nextStealAnswers = {
          ...localStealAnswers,
          [soloStealer.id]: { answer: ansStr, isCorrect },
        };
        setLocalStealAnswers(nextStealAnswers);
        setLocalStealerId(null);
        if (isCorrect) {
          sound.playCorrect();
          updatePlayerScore(soloStealer.id, stealPts);
          updatePlayerScore(activePlayerId, -stealPts);
          setLocalResultMsg(
            `⚡ CƯỚP ĐIỂM THÀNH CÔNG! ${soloStealer.name} lấy +${stealPts}đ từ ${activePlayer?.name}!`
          );
          setLocalSubPhase("REVEAL");
          setLocalTimeRem(6);
          return;
        } else {
          sound.playWrong();
          updatePlayerScore(soloStealer.id, -stealPts);
          const hasRemainingStealer = players.some(
            (p) => p.id !== activePlayerId && !nextStealAnswers[p.id]
          );
          if (hasRemainingStealer && localStealRemainingOnBuzz > 0) {
            setLocalSubPhase("STEAL_OPEN");
            setLocalTimeRem(localStealRemainingOnBuzz);
            setLocalResultMsg(
              `❌ ${soloStealer.name} trả lời sai (-${stealPts}đ) và mất quyền ở câu này! Chuông mở lại (${localStealRemainingOnBuzz}s) cho thí sinh khác!`
            );
            return;
          }
          setLocalResultMsg(
            `❌ CƯỚP ĐIỂM THẤT BẠI! ${soloStealer.name} bị trừ -${stealPts}đ! Đáp án đúng: ${currentQ.correctAnswer}`
          );
        }
      }
      setLocalSubPhase("REVEAL");
      setLocalTimeRem(6);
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
    const candidate = players.find((p) => p.id !== activePlayerId && !localStealAnswers[p.id]);
    if (!candidate) return;
    setLocalStealRemainingOnBuzz(Math.max(1, localTimeRem));
    setLocalStealerId(candidate.id);
    setLocalSubPhase("STEAL_ANSWER");
    setLocalTimeRem(15);
    setLocalResultMsg(`🔔 ${candidate.name} bấm chuông cướp điểm! (15 giây chọn đáp án)`);
  };

  const handleStealSkip = async () => {
    if (!canIClickSkip) return;
    sound.playClick();
    if (isMultiplayer && onOlympiaAction) {
      await onOlympiaAction("VD_STEAL_SKIP");
      return;
    }
    setLocalStealSkippedIds(otherPlayers.map((p) => p.id));
    setLocalSubPhase("REVEAL");
    setLocalTimeRem(6);
    setLocalResultMsg(`⏭️ Đã bỏ qua quyền cướp điểm. Đáp án đúng: ${currentQ.correctAnswer}`);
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
            ⭐ Mỗi thí sinh có {questionsPerPlayer} câu hỏi ưu tiên (tối đa 2 Ngôi sao hy vọng). Nếu sai, thí sinh khác bấm chuông cướp 50% điểm ({stealPts}đ), mỗi người 1 lần — ai trả lời đúng sẽ dừng ngay!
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

      {/* Countdown Progress Bar */}
      {(() => {
        const phaseTotal =
          subPhase === "STAR_CHOICE"
            ? 10
            : subPhase === "MAIN_ANSWER"
            ? currentQ.timeLimit || 20
            : subPhase === "STEAL_OPEN"
            ? 30
            : subPhase === "STEAL_ANSWER"
            ? 15
            : 6;
        const pct = Math.max(0, Math.min(100, Math.round((timeRemaining / Math.max(1, phaseTotal)) * 100)));
        return (
          <div className="w-full h-3 rounded-full bg-slate-200 border border-black overflow-hidden">
            <div
              className={cn(
                "h-full transition-all duration-300",
                subPhase === "STEAL_OPEN" || subPhase === "STEAL_ANSWER"
                  ? "bg-rose-500"
                  : timeRemaining <= 5
                  ? "bg-amber-500"
                  : "bg-gradient-to-r from-[#C7F284] to-emerald-400"
              )}
              style={{ width: `${pct}%` }}
            />
          </div>
        );
      })()}

      {/* Active Player Spotlight */}
      <div className="p-3.5 rounded-2xl bg-indigo-50 border-2 border-black flex flex-wrap items-center justify-between gap-3 shadow-[2px_2px_0px_#000]">
        <div className="flex items-center gap-3">
          <AvatarDisplay avatar={activePlayer?.avatar} size="sm" />
          <div>
            <div className="text-[10px] font-black uppercase text-indigo-700">
              Thí sinh đang Về Đích (Câu {questionNumForPlayer}/{questionsPerPlayer})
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
              <span className="block mt-1 text-amber-800">
                {canUseStar
                  ? `Còn ${starsRemaining}/2 lượt Ngôi sao hy vọng cho thí sinh này.`
                  : "Thí sinh này đã dùng hết tối đa 2 Ngôi sao hy vọng!"}
              </span>
            </p>
          </div>

          {isMyMainTurn && (
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                disabled={isPaused || !canUseStar}
                onClick={() => handleChooseStar(true)}
                className="px-5 py-3 rounded-2xl bg-amber-400 hover:bg-amber-500 text-black font-black text-xs sm:text-sm border-2 border-black shadow-[3px_3px_0px_#000] flex items-center gap-2 active:translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Star className="w-4 h-4 fill-black" />{" "}
                {canUseStar ? "Đặt Ngôi sao hy vọng (x2)" : "Đã hết Ngôi sao (tối đa 2)"}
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
          {/* Clean QUIZ.com-Style Stage (Left: Prompt + Steal Buzzer + Stacked Pill Answers | Right: Large 16:9 Media) */}
          {(() => {
            const hasMedia = Boolean(
              currentQ.youtubeUrl ||
                currentQ.imageUrl ||
                currentQ.mediaType === "CLUE_VIDEO" ||
                (currentQ.videoClues && currentQ.videoClues.length > 0)
            );
            const canInteractNow =
              !isPaused &&
              ((subPhase === "MAIN_ANSWER" && isMyMainTurn) ||
                (subPhase === "STEAL_ANSWER" && isMyStealTurn));

            const showRightCard = hasMedia || subPhase === "REVEAL";

            return (
              <div
                className={cn(
                  "w-full",
                  showRightCard ? "grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch" : "flex flex-col"
                )}
              >
                {/* CARD 1: Prompt + Status + Answers */}
                <div
                  className={cn(
                    "w-full bg-[#FFFDF9] rounded-2xl p-5 sm:p-6 border-2 border-black shadow-[3px_4px_0px_#000] flex flex-col items-center justify-center gap-4",
                    showRightCard ? "lg:col-span-6" : ""
                  )}
                >
                  <div className="w-full max-w-xl flex flex-col items-center gap-4">
                    <div className="flex items-center justify-center gap-2 flex-wrap">
                      <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-800 border border-black/25">
                        {currentQ.category || "Tổng hợp"}
                      </span>
                      <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-[#FFE58F] text-slate-950 border border-black">
                        {basePts} Điểm {starActive && `(⭐ x2 = ${basePts * 2}đ)`}
                      </span>
                    </div>

                    <h3 className="text-xl sm:text-2xl font-black text-slate-900 leading-snug text-center">
                      {currentQ.prompt}
                    </h3>

                    <div className="w-full max-w-md flex flex-col gap-3">
                      {/* Result / Status Banner */}
                      {resultMessage && (
                        <div
                          className={cn(
                            "p-3 rounded-2xl border-2 border-black text-xs font-black flex items-center justify-center text-center gap-2 shadow-[0_2px_0_#000]",
                            subPhase === "REVEAL" ? "bg-[#A8F5CF] text-black" : "bg-[#FFE58F] text-amber-950"
                          )}
                        >
                          <span>{resultMessage}</span>
                        </div>
                      )}

                      {/* STEAL BUZZER + SKIP BUTTONS (30s window, skip immediately advances when all remaining skip) */}
                      {subPhase === "STEAL_OPEN" && (
                        <div className="w-full flex flex-col sm:flex-row gap-2.5">
                          <button
                            type="button"
                            disabled={!canIClickSteal}
                            onClick={handleStealBuzz}
                            className={cn(
                              "flex-1 py-3.5 px-5 rounded-full border-2 border-black font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-[0_3px_0_#000]",
                              canIClickSteal
                                ? "bg-rose-500 hover:bg-rose-600 text-white cursor-pointer animate-pulse active:translate-y-[2px]"
                                : "bg-slate-100 text-slate-500 border-slate-300 shadow-none cursor-not-allowed"
                            )}
                          >
                            <Bell className={cn("w-5 h-5 shrink-0", canIClickSteal && "animate-bounce")} />
                            <span>
                              {currentPlayerId === activePlayerId
                                ? `⏳ Chờ thí sinh khác (${timeRemaining}s) — ${stealDoneCount}/${otherPlayers.length} xong`
                                : isStealBuzzerLockedBySync
                                ? "⏳ Chuẩn bị mở chuông..."
                                : hasAlreadyStolen
                                ? `❌ Đã hết lượt cướp điểm (${timeRemaining}s)`
                                : hasAlreadySkipped
                                ? `⏭️ Bạn đã bỏ qua (${stealDoneCount}/${otherPlayers.length}) — ${timeRemaining}s`
                                : `🔔 CƯỚP ĐIỂM (+${stealPts}đ) — ${timeRemaining}s`}
                            </span>
                          </button>

                          {(!isMultiplayer || currentPlayerId !== activePlayerId) && (
                            <button
                              type="button"
                              disabled={!canIClickSkip}
                              onClick={handleStealSkip}
                              className={cn(
                                "sm:w-auto w-full py-3.5 px-5 rounded-full border-2 font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all shrink-0",
                                canIClickSkip
                                  ? "bg-white hover:bg-slate-100 text-slate-900 border-black shadow-[0_3px_0_#000] cursor-pointer active:translate-y-[2px]"
                                  : "bg-slate-100 text-slate-400 border-slate-300 cursor-not-allowed"
                              )}
                            >
                              <ArrowRight className="w-4 h-4 shrink-0" />
                              <span>{hasAlreadySkipped ? "Đã bỏ qua" : "Bỏ qua"}</span>
                            </button>
                          )}
                        </div>
                      )}

                      {subPhase === "STEAL_ANSWER" && stealerPlayer && (
                        <div className="w-full py-2.5 px-4 rounded-2xl bg-[#FFE58F] border-2 border-black text-black font-black text-xs sm:text-sm text-center flex items-center justify-center gap-2 shadow-[0_2px_0_#000]">
                          <Bell className="w-4 h-4 text-rose-600 animate-bounce shrink-0" />
                          <span>
                            {isMyStealTurn
                              ? `⚡ LƯỢT CỦA BẠN (${stealerPlayer.name}) — TRẢ LỜI CƯỚP ĐIỂM (${timeRemaining}s)`
                              : `⏳ ${stealerPlayer.name} đã bấm chuông và đang trả lời (${timeRemaining}s)...`}
                          </span>
                        </div>
                      )}

                      {/* Answer Input Area (Supports all 5 Quiz formats) */}
                      {qType === "MULTIPLE" ? (
                        <div className="flex flex-col gap-2.5">
                          {currentQ.options?.map((opt, idx) => {
                            const isChecked = selectedMultiple.includes(opt);
                            const isCorrectOpt = (currentQ.correctAnswers || [currentQ.correctAnswer]).some(
                              (a) => a.trim().toLowerCase() === opt.trim().toLowerCase()
                            );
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
                                  subPhase === "REVEAL"
                                    ? isCorrectOpt
                                      ? "bg-[#A8F5CF] ring-4 ring-emerald-300"
                                      : isChecked
                                      ? "bg-[#FFA3A3]"
                                      : "bg-slate-100 text-slate-600 border-slate-300 opacity-85 shadow-none"
                                    : isChecked
                                    ? `${optColor} ring-4 ring-white scale-[1.01]`
                                    : canInteractNow
                                    ? "bg-white/95 hover:bg-white"
                                    : "bg-white/75 opacity-70 cursor-not-allowed"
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
                              className="mt-1 w-full py-3 rounded-full bg-[#FFE58F] hover:bg-[#ffd966] text-slate-950 font-black text-sm border-2 border-black shadow-[0_3px_0_#000] disabled:opacity-50"
                            >
                              Xác nhận ({selectedMultiple.length} đã chọn)
                            </button>
                          )}
                        </div>
                      ) : qType === "REORDER" ? (
                        <div className="flex flex-col gap-3">
                          <ReorderDragList
                            items={reorderItems}
                            originalItems={currentQ.options || currentQ.correctOrder}
                            canInteract={canInteractNow}
                            showReveal={subPhase === "REVEAL"}
                            revealedUpTo={revealedCorrectUpTo}
                            onReorder={setReorderItems}
                          />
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
                              className="w-full py-3 rounded-full bg-[#FFE58F] text-slate-950 font-black text-sm border-2 border-black shadow-[0_3px_0_#000] flex items-center justify-center gap-1.5"
                            >
                              <ArrowUpDown className="w-4 h-4" /> Xác nhận thứ tự
                            </button>
                          )}
                        </div>
                      ) : qType === "RANGE" ? (
                        <div className="p-4 rounded-2xl bg-white/95 border-2 border-black flex flex-col gap-3 items-center shadow-[0_4px_0_#000]">
                          <div className="px-5 py-1.5 rounded-full bg-[#D8B4FE] border-2 border-black text-2xl font-black font-mono">
                            {sliderValue}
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
                          {canInteractNow && (
                            <button
                              type="button"
                              onClick={() => {
                                const target = currentQ.rangeCorrect ?? (parseInt(currentQ.correctAnswer) || 0);
                                const tol = currentQ.rangeTolerance ?? 2;
                                submitUnifiedAnswer(sliderValue, Math.abs(sliderValue - target) <= tol);
                              }}
                              className="w-full py-2.5 rounded-full bg-[#A8F5CF] text-slate-950 font-black text-sm border-2 border-black shadow-[0_3px_0_#000] flex items-center justify-center gap-1.5"
                            >
                              <Sliders className="w-4 h-4" /> Xác nhận {sliderValue}
                            </button>
                          )}
                        </div>
                      ) : qType === "TYPE_ANSWER" ? (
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
                          className="flex flex-col gap-2.5"
                        >
                          <input
                            type="text"
                            disabled={!canInteractNow}
                            value={typedAnswer}
                            onChange={(e) => setTypedAnswer(e.target.value)}
                            placeholder="Gõ đáp án của bạn..."
                            className="w-full px-5 py-3.5 rounded-full bg-white border-2 border-black font-black text-sm sm:text-base text-center text-slate-950 focus:outline-none focus:ring-4 focus:ring-[#A8F5CF] shadow-[0_3px_0_#000] disabled:opacity-70"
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
                      ) : (
                        <div className="flex flex-col gap-2.5">
                          {currentQ.options?.map((option, idx) => {
                            const isCorrectAns =
                              option.trim().toLowerCase() === currentQ.correctAnswer.trim().toLowerCase();
                            const isPicked = selectedOption === option || stealerOption === option;

                            const vdOptionColors = [
                              "bg-[#A8F5CF] hover:bg-[#91efc0]",
                              "bg-[#CEEE7A] hover:bg-[#c1e85e]",
                              "bg-[#FFC371] hover:bg-[#ffb552]",
                              "bg-[#FFA3A3] hover:bg-[#ff8c8c]",
                            ];
                            const optColor = vdOptionColors[idx % vdOptionColors.length];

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
                                  "w-full py-3.5 px-6 rounded-full border-2 border-black transition-all font-black text-sm sm:text-base text-center flex items-center justify-center gap-2 shadow-[0_3px_0_#000] text-slate-950",
                                  subPhase === "REVEAL"
                                    ? isCorrectAns
                                      ? "bg-[#A8F5CF] ring-4 ring-emerald-300"
                                      : isPicked
                                      ? "bg-[#FFA3A3]"
                                      : "bg-slate-100 text-slate-600 border-slate-300 opacity-85 shadow-none"
                                    : canInteractNow
                                    ? `${optColor} cursor-pointer active:translate-y-[2px] active:shadow-none`
                                    : `${optColor} opacity-80 cursor-not-allowed`
                                )}
                              >
                                {subPhase === "REVEAL" && isCorrectAns && (
                                  <CheckCircle2 className="w-5 h-5 text-emerald-800 shrink-0" />
                                )}
                                {subPhase === "REVEAL" && isPicked && !isCorrectAns && (
                                  <XCircle className="w-5 h-5 text-rose-800 shrink-0" />
                                )}
                                <span className="leading-snug">{option}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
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
                    {subPhase === "REVEAL" && (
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
        </>
      )}
    </div>
  );
};
