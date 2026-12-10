"use client";

import React, { useState, useEffect, useRef } from "react";
import { useGameStore } from "@/features/game/stores/useGameStore";
import { HelpCircle, Key, Eye, CheckCircle, ArrowRight, Trophy, Bell, AlertCircle, Sparkles, Check, X, Clock } from "lucide-react";
import { sound } from "@/lib/sound";
import { cn, normalizeCnvAnswer } from "@/lib/utils";
import { FALLBACK_IMAGE_URL } from "@/lib/unsplash";
import { AvatarDisplay } from "@/features/rooms/components/AvatarDisplay";

interface VuotCNVRoundViewProps {
  isHost?: boolean;
  currentPlayerId?: string;
  gameState?: any;
  serverOffset?: number;
  onOlympiaAction?: (subAction: string, extra?: Record<string, any>) => Promise<any>;
}

export const VuotCNVRoundView: React.FC<VuotCNVRoundViewProps> = ({
  isHost = false,
  currentPlayerId,
  gameState,
  serverOffset = 0,
  onOlympiaAction,
}) => {
  const cnv = useGameStore((s) => s.cnv);
  const storeIsCnvSolved = useGameStore((s) => s.isCnvSolved);
  const storeCnvWinnerPlayerId = useGameStore((s) => s.cnvWinnerPlayerId);
  const storeCnvGuessedPlayerIds = useGameStore((s) => s.cnvGuessedPlayerIds || []);
  const players = useGameStore((s) => s.players);

  const revealCnvRow = useGameStore((s) => s.revealCnvRow);
  const revealCnvPiece = useGameStore((s) => s.revealCnvPiece);
  const solveCnvObstacle = useGameStore((s) => s.solveCnvObstacle);
  const updatePlayerScore = useGameStore((s) => s.updatePlayerScore);
  const setRound = useGameStore((s) => s.setRound);

  const isMultiplayer = Boolean(onOlympiaAction && gameState?.olympia);
  const oly = gameState?.olympia;
  const remoteCnv = oly?.cnv;
  const isPaused = Boolean(gameState?.isPaused || oly?.isPaused);

  // Turn order sorted by score from LOWEST to HIGHEST from previous round
  const turnOrderPlayers = React.useMemo(() => {
    if (isMultiplayer && Array.isArray(remoteCnv?.turnOrderPlayerIds) && remoteCnv.turnOrderPlayerIds.length > 0) {
      const byId = new Map(players.map((p) => [p.id, p]));
      return remoteCnv.turnOrderPlayerIds.map((id: string) => byId.get(id)).filter(Boolean);
    }
    return [...players].sort((a, b) => (a.score || 0) - (b.score || 0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMultiplayer, remoteCnv?.turnOrderPlayerIds, players.length]);

  const [localTurnIdx, setLocalTurnIdx] = useState(0);
  const [localSubPhase, setLocalSubPhase] = useState<"PICKING" | "ANSWERING" | "RESULT" | "QUEUED_SOLVE" | "FINAL_GUESS" | "DONE">("PICKING");
  const [localTimerSec, setLocalTimerSec] = useState(10);
  const [localPlayedRows, setLocalPlayedRows] = useState<number[]>([]);
  const [localOpenedPieces, setLocalOpenedPieces] = useState<number[]>([]);
  const [localRevealedAnswerRows, setLocalRevealedAnswerRows] = useState<number[]>([]);
  const [localActiveRowIdx, setLocalActiveRowIdx] = useState<number | null>(null);
  const [localQueuedCnvPlayerIds, setLocalQueuedCnvPlayerIds] = useState<string[]>([]);
  const [localActiveCnvBuzzPlayerId, setLocalActiveCnvBuzzPlayerId] = useState<string | null>(null);

  const [syncedTimerSec, setSyncedTimerSec] = useState(10);
  const advanceLockRef = React.useRef(false);

  const currentTurnIdx = isMultiplayer ? (remoteCnv?.currentTurnIdx ?? 0) : localTurnIdx;
  const subPhase: "PICKING" | "ANSWERING" | "RESULT" | "QUEUED_SOLVE" | "FINAL_GUESS" | "DONE" = isMultiplayer
    ? (remoteCnv?.subPhase || "PICKING")
    : localSubPhase;
  const playedRowIndices: number[] = isMultiplayer ? (remoteCnv?.playedRowIndices || []) : localPlayedRows;
  const openedPieceIndices: number[] = isMultiplayer ? (remoteCnv?.openedPieceIndices || []) : localOpenedPieces;
  const revealedAnswerRows: number[] = isMultiplayer ? (remoteCnv?.revealedAnswerRowIndices || []) : localRevealedAnswerRows;
  const activeCnvRowIndex: number | null = isMultiplayer ? (remoteCnv?.activeRowIndex ?? null) : localActiveRowIdx;
  const isCnvSolved = isMultiplayer ? Boolean(remoteCnv?.isCnvSolved) : storeIsCnvSolved;
  const cnvWinnerPlayerId = isMultiplayer ? (remoteCnv?.cnvWinnerPlayerId ?? null) : storeCnvWinnerPlayerId;
  const cnvGuessedPlayerIds: string[] = isMultiplayer ? (remoteCnv?.guessedPlayerIds || []) : storeCnvGuessedPlayerIds;
  const queuedCnvPlayerIds: string[] = isMultiplayer ? (remoteCnv?.queuedCnvPlayerIds || []) : localQueuedCnvPlayerIds;
  const activeCnvBuzzPlayerId: string | null = isMultiplayer ? (remoteCnv?.activeCnvBuzzPlayerId ?? null) : localActiveCnvBuzzPlayerId;

  const displayTimer = isMultiplayer ? syncedTimerSec : localTimerSec;
  const activeTurnPlayer = turnOrderPlayers[currentTurnIdx % Math.max(1, turnOrderPlayers.length)];

  // Self-only row answering state
  const selfId = currentPlayerId || players[0]?.id || "";
  const [myRowAnswer, setMyRowAnswer] = useState("");
  const finalGuessInputRef = useRef<HTMLInputElement>(null);
  const rowInputRef = useRef<HTMLInputElement>(null);
  const obstacleInputRef = useRef<HTMLInputElement>(null);
  const [localRowGradingResult, setLocalRowGradingResult] = useState<{
    correctPlayerIds: string[];
    submitted: boolean;
  } | null>(null);
  const rowGradingResult = isMultiplayer ? (remoteCnv?.rowGradingResult || null) : localRowGradingResult;
  const submittedAnswersMap: Record<string, string> = isMultiplayer ? (remoteCnv?.submittedAnswers || {}) : {};
  const hasISubmittedRow = isMultiplayer
    ? Boolean(selfId && submittedAnswersMap[selfId] !== undefined)
    : Boolean(localRowGradingResult?.submitted);

  // CNV Obstacle Guessing Modal State
  const [obstacleGuessInput, setObstacleGuessInput] = useState("");
  const [showObstacleModal, setShowObstacleModal] = useState(false);
  const [guessingPlayerId, setGuessingPlayerId] = useState(() => {
    if (currentPlayerId) return currentPlayerId;
    const available = players.find((p) => !cnvGuessedPlayerIds.includes(p.id));
    return available ? available.id : players[0]?.id;
  });

  const currentRow =
    activeCnvRowIndex !== null && (subPhase === "ANSWERING" || subPhase === "RESULT")
      ? cnv.rows[activeCnvRowIndex]
      : undefined;
  const winnerPlayer = players.find((p) => p.id === cnvWinnerPlayerId);

  // Reset input when entering new PICKING phase
  useEffect(() => {
    if (subPhase === "PICKING") {
      setMyRowAnswer("");
    }
  }, [subPhase, activeCnvRowIndex]);

  // Multiplayer synced timer + host auto-advance (10s PICKING -> 20s ANSWERING -> 3s RESULT)
  useEffect(() => {
    if (!isMultiplayer || !oly) return;

    const tick = () => {
      if (isPaused || isCnvSolved) {
        if (typeof oly.pausedRemaining === "number") {
          setSyncedTimerSec(Math.max(0, Math.ceil(oly.pausedRemaining)));
        }
        return;
      }

      const nowSynced = Date.now() + (serverOffset || 0);
      const elapsed = (nowSynced - (oly.phaseStartTime || nowSynced)) / 1000;
      const rem = Math.max(0, Math.ceil((oly.phaseDuration || 10) - elapsed));
      setSyncedTimerSec(rem);

      if (
        elapsed >= (oly.phaseDuration || 0) &&
        isHost &&
        onOlympiaAction &&
        subPhase !== "DONE" &&
        !advanceLockRef.current
      ) {
        advanceLockRef.current = true;
        onOlympiaAction("CNV_ADVANCE").finally(() => {
          setTimeout(() => {
            advanceLockRef.current = false;
          }, 700);
        });
      }
    };

    tick();
    const interval = setInterval(tick, 200);
    return () => clearInterval(interval);
  }, [isMultiplayer, oly, isPaused, isCnvSolved, serverOffset, isHost, onOlympiaAction, subPhase]);

  // Solo mode timer (10s PICKING -> auto-pick smallest, 20s ANSWERING -> grade, 3s RESULT -> next turn)
  useEffect(() => {
    if (isMultiplayer || isPaused || isCnvSolved || subPhase === "DONE") return;

    const timer = setInterval(() => {
      setLocalTimerSec((prev) => {
        if (prev <= 1) {
          if (subPhase === "PICKING") {
            let smallest = 0;
            for (let i = 0; i < cnv.rows.length; i++) {
              if (!localPlayedRows.includes(i)) {
                smallest = i;
                break;
              }
            }
            setLocalActiveRowIdx(smallest);
            setLocalSubPhase("ANSWERING");
            setMyRowAnswer("");
            setLocalRowGradingResult(null);
            return 20;
          } else if (subPhase === "ANSWERING") {
            const rowIdx = localActiveRowIdx ?? 0;
            const rowObj = cnv.rows[rowIdx];
            const targetAns = normalizeCnvAnswer(rowObj?.answer || "");
            const playerAns = normalizeCnvAnswer(myRowAnswer);
            const isCorrect = targetAns.length > 0 && playerAns === targetAns;
            const correctIds: string[] = [];
            if (isCorrect && selfId) {
              correctIds.push(selfId);
              updatePlayerScore(selfId, 10);
              if (!cnv.revealedPieces[rowIdx]) revealCnvPiece(rowIdx);
              setLocalOpenedPieces((p) => (p.includes(rowIdx) ? p : [...p, rowIdx]));
              sound.playCorrect();
            } else {
              sound.playWrong();
            }
            revealCnvRow(rowIdx);
            setLocalPlayedRows((p) => (p.includes(rowIdx) ? p : [...p, rowIdx]));
            setLocalRevealedAnswerRows((p) => (p.includes(rowIdx) ? p : [...p, rowIdx]));
            setLocalRowGradingResult({ correctPlayerIds: correctIds, submitted: true });
            setLocalSubPhase("RESULT");
            return 3;
          } else if (subPhase === "RESULT") {
            if (localQueuedCnvPlayerIds.length > 0 && !isCnvSolved) {
              setLocalTurnIdx((t) => (t + 1) % Math.max(1, turnOrderPlayers.length));
              setLocalActiveRowIdx(null);
              setLocalRowGradingResult(null);
              setLocalActiveCnvBuzzPlayerId(localQueuedCnvPlayerIds[0]);
              setLocalSubPhase("QUEUED_SOLVE");
              return 20;
            } else if (localPlayedRows.length >= cnv.rows.length) {
              setLocalSubPhase("FINAL_GUESS");
              return 50;
            } else {
              setLocalTurnIdx((t) => (t + 1) % Math.max(1, turnOrderPlayers.length));
              setLocalActiveRowIdx(null);
              setLocalRowGradingResult(null);
              setLocalSubPhase("PICKING");
              return 10;
            }
          } else if (subPhase === "QUEUED_SOLVE") {
            const nextQueue = localQueuedCnvPlayerIds.filter((id) => id !== localActiveCnvBuzzPlayerId);
            setLocalQueuedCnvPlayerIds(nextQueue);
            if (nextQueue.length > 0) {
              setLocalActiveCnvBuzzPlayerId(nextQueue[0]);
              return 20;
            }
            setLocalActiveCnvBuzzPlayerId(null);
            if (localPlayedRows.length >= cnv.rows.length) {
              setLocalSubPhase("FINAL_GUESS");
              return 50;
            }
            setLocalSubPhase("PICKING");
            return 10;
          } else if (subPhase === "FINAL_GUESS") {
            setLocalSubPhase("DONE");
            return 0;
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMultiplayer, isPaused, isCnvSolved, subPhase, localPlayedRows, localActiveRowIdx, myRowAnswer]);

  // Calculate current point reward according to opened pieces count
  const piecesCount = cnv.piecesCount || 5;
  const revealedCount = openedPieceIndices.length;
  const getCnvPoints = () => {
    if (revealedCount === 0) return 80;
    if (revealedCount === 1) return 60;
    if (revealedCount === 2) return 50;
    if (revealedCount === 3) return 40;
    if (revealedCount === 4) return 30;
    return 20;
  };
  const currentCnvPoints = getCnvPoints();

  // Submit ONLY current player's answer for current row
  const handleSubmitMyRowAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentRow || !selfId || isPaused || subPhase !== "ANSWERING" || hasISubmittedRow) return;
    if (!myRowAnswer.trim()) return;

    if (isMultiplayer && onOlympiaAction) {
      sound.playClick();
      await onOlympiaAction("CNV_SUBMIT_ANSWER", {
        rowIndex: activeCnvRowIndex,
        playerId: selfId,
        answer: myRowAnswer.trim(),
      });
      return;
    }

    const rowIdx = activeCnvRowIndex ?? 0;
    const targetAnswer = normalizeCnvAnswer(currentRow.answer || "");
    const playerAns = normalizeCnvAnswer(myRowAnswer);
    const isCorrect = playerAns === targetAnswer && targetAnswer.length > 0;
    const correctIds: string[] = [];

    if (isCorrect) {
      correctIds.push(selfId);
      updatePlayerScore(selfId, 10);
      if (!cnv.revealedPieces[rowIdx]) revealCnvPiece(rowIdx);
      setLocalOpenedPieces((prev) => (prev.includes(rowIdx) ? prev : [...prev, rowIdx]));
      sound.playCorrect();
    } else {
      sound.playWrong();
    }

    revealCnvRow(rowIdx);
    setLocalPlayedRows((prev) => (prev.includes(rowIdx) ? prev : [...prev, rowIdx]));
    setLocalRevealedAnswerRows((prev) => (prev.includes(rowIdx) ? prev : [...prev, rowIdx]));
    setLocalRowGradingResult({
      correctPlayerIds: correctIds,
      submitted: true,
    });
    setLocalSubPhase("RESULT");
    setLocalTimerSec(3);
  };

  // Strict Turn-Only Pick: ONLY the active turn player can pick during PICKING, and cannot switch once picked!
  const handlePickPiece = async (pieceIdx: number) => {
    if (isCnvSolved || isPaused) return;
    if (subPhase !== "PICKING") return; // Locked once picked!
    const targetRowIdx = Math.min(pieceIdx, Math.max(0, cnv.rows.length - 1));
    if (playedRowIndices.includes(targetRowIdx)) return;

    // Strictly ONLY the turn player (not even Host for someone else!)
    if (currentPlayerId && activeTurnPlayer && currentPlayerId !== activeTurnPlayer.id) {
      return;
    }

    sound.playClick();
    if (isMultiplayer && onOlympiaAction) {
      setMyRowAnswer("");
      await onOlympiaAction("CNV_PICK_PIECE", { pieceIdx: targetRowIdx });
      return;
    }

    setLocalActiveRowIdx(targetRowIdx);
    setLocalSubPhase("ANSWERING");
    setLocalTimerSec(20);
    setMyRowAnswer("");
    setLocalRowGradingResult(null);
  };

  // Submit obstacle guess
  const handleObstacleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!obstacleGuessInput.trim() || isCnvSolved || subPhase === "DONE") return;
    const actor = isMultiplayer ? selfId : guessingPlayerId;
    if (cnvGuessedPlayerIds.includes(actor)) return;

    if (isMultiplayer && onOlympiaAction) {
      await onOlympiaAction("CNV_SOLVE", {
        playerId: actor,
        guess: obstacleGuessInput,
        fallbackKeyword: cnv.mainKeyword,
      });
    } else {
      solveCnvObstacle(actor, obstacleGuessInput);
      if (subPhase === "QUEUED_SOLVE") {
        const nextQueue = localQueuedCnvPlayerIds.filter((id) => id !== actor);
        setLocalQueuedCnvPlayerIds(nextQueue);
        if (nextQueue.length > 0) {
          setLocalActiveCnvBuzzPlayerId(nextQueue[0]);
          setLocalTimerSec(20);
        } else {
          setLocalActiveCnvBuzzPlayerId(null);
          if (localPlayedRows.length >= cnv.rows.length) {
            setLocalSubPhase("FINAL_GUESS");
            setLocalTimerSec(50);
          } else {
            setLocalSubPhase("PICKING");
            setLocalTimerSec(10);
          }
        }
      }
    }
    setShowObstacleModal(false);
    setObstacleGuessInput("");
  };

  // Eligible players who haven't guessed CNV yet
  const eligiblePlayers = players.filter((p) => !cnvGuessedPlayerIds.includes(p.id));
  const haveIGuessedCnv = Boolean(selfId && cnvGuessedPlayerIds.includes(selfId));
  const haveIQueuedCnv = Boolean(selfId && queuedCnvPlayerIds.includes(selfId));
  const isMidRowQuestion = subPhase === "ANSWERING" || subPhase === "RESULT";
  const canIGuessCnv =
    !isCnvSolved &&
    subPhase !== "DONE" &&
    (subPhase === "QUEUED_SOLVE"
      ? !isMultiplayer || activeCnvBuzzPlayerId === selfId
      : isMultiplayer
      ? !haveIGuessedCnv && !haveIQueuedCnv
      : eligiblePlayers.length > 0);
  const queuedBuzzPlayer = players.find((p) => p.id === activeCnvBuzzPlayerId);
  const mainKeywordLetterCount = (cnv.mainKeyword || "").replace(/\s+/g, "").length;

  const renderMainKeywordBoxes = (interactive: boolean, onFocusInput?: () => void) => {
    const words = (cnv.mainKeyword || "").trim().split(/\s+/).filter(Boolean);
    const totalLetters = words.reduce((acc, w) => acc + Array.from(w).length, 0);
    const typedChars = Array.from(obstacleGuessInput.replace(/\s+/g, "").toUpperCase());
    let globalIdx = 0;
    const boxSizeClass =
      totalLetters >= 16
        ? "w-6 h-6 sm:w-7 sm:h-7 text-[11px] sm:text-xs"
        : totalLetters >= 12
        ? "w-7 h-7 sm:w-8 sm:h-8 text-xs sm:text-sm"
        : "w-8 h-8 sm:w-9 sm:h-9 text-sm sm:text-base";
    const letterGapClass = totalLetters >= 16 ? "gap-0.5" : totalLetters >= 12 ? "gap-1" : "gap-1.5";
    const wordGapClass = totalLetters >= 16 ? "gap-2" : totalLetters >= 12 ? "gap-2.5" : "gap-3";

    return (
      <div
        onClick={() => interactive && onFocusInput?.()}
        className={cn(
          "flex flex-nowrap items-center overflow-x-auto px-1.5 py-2 max-w-full",
          wordGapClass,
          interactive && "cursor-text"
        )}
      >
        {words.map((word, wIdx) => (
          <div key={wIdx} className={cn("flex items-center shrink-0", letterGapClass)}>
            {Array.from(word).map((_, cIdx) => {
              const idx = globalIdx++;
              const typedCh = typedChars[idx] || "";
              const isCursor = interactive && idx === typedChars.length;
              return (
                <span
                  key={cIdx}
                  className={cn(
                    "rounded-lg border-2 font-black flex items-center justify-center uppercase transition-all select-none shrink-0",
                    boxSizeClass,
                    typedCh
                      ? "bg-[#FFE58F] border-black text-black shadow-[1.5px_1.5px_0px_#000]"
                      : isCursor
                      ? "bg-white border-rose-600 ring-2 ring-rose-400 text-slate-400 shadow-[1px_1px_0px_#000]"
                      : "bg-white border-black text-slate-400 shadow-[1px_1px_0px_#000]"
                  )}
                >
                  {typedCh}
                </span>
              );
            })}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="w-full bg-white rounded-2xl p-3.5 sm:p-4 border-2 border-black shadow-[3px_4px_0px_#000] flex flex-col gap-3.5">
      {/* Compact Header & Turn Order + Bell Button */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b-2 border-black/15 pb-3">
        <div className="flex flex-col gap-1.5 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-lg bg-amber-100 border border-black text-amber-950 font-black text-xs">
              🔑 CNV: {mainKeywordLetterCount} chữ cái
            </span>
            <span className="text-xs font-black text-slate-700">
              Điểm CNV: <strong className="text-amber-600">{currentCnvPoints}đ</strong> ({revealedCount}/{piecesCount} mảnh)
            </span>
            <span className="text-[11px] font-bold text-slate-400 hidden sm:inline">•</span>
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[11px] font-black text-slate-600">Lượt:</span>
              {turnOrderPlayers.map((tp: any, idx: number) => {
                const isCurrentTurn = activeTurnPlayer?.id === tp.id;
                return (
                  <span
                    key={tp.id}
                    className={cn(
                      "px-2 py-0.5 rounded-full text-[10px] font-black border border-black flex items-center gap-1",
                      isCurrentTurn ? "bg-[#C7F284] text-black" : "bg-slate-50 text-slate-600"
                    )}
                  >
                    {idx + 1}. {tp.name}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!isCnvSolved && subPhase !== "DONE" && (
            <div
              className={cn(
                "px-2.5 py-1.5 rounded-xl border-2 border-black font-mono text-xs font-black flex items-center gap-1",
                isPaused
                  ? "bg-[#FFE58F] text-amber-950"
                  : displayTimer <= 3
                  ? "bg-rose-500 text-white animate-pulse"
                  : "bg-slate-50 text-slate-900"
              )}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>
                {isPaused
                  ? `⏸ ${displayTimer}s`
                  : subPhase === "PICKING"
                  ? `Chọn: ${displayTimer}s`
                  : subPhase === "ANSWERING"
                  ? `${displayTimer}s`
                  : subPhase === "QUEUED_SOLVE"
                  ? `CNV: ${displayTimer}s`
                  : subPhase === "FINAL_GUESS"
                  ? `Cuối: ${displayTimer}s`
                  : `${displayTimer}s`}
              </span>
            </div>
          )}

          {!isCnvSolved && subPhase !== "DONE" ? (
            <button
              disabled={!canIGuessCnv || isPaused || (subPhase === "QUEUED_SOLVE" && activeCnvBuzzPlayerId !== selfId)}
              onClick={async () => {
                sound.playBuzzer();
                if (isMidRowQuestion) {
                  if (isMultiplayer && onOlympiaAction) {
                    await onOlympiaAction("CNV_QUEUE_BUZZ", { playerId: selfId });
                  } else if (selfId) {
                    setLocalQueuedCnvPlayerIds((prev) => (prev.includes(selfId) ? prev : [...prev, selfId]));
                  }
                  return;
                }
                setGuessingPlayerId(isMultiplayer ? selfId : (eligiblePlayers[0]?.id || selfId));
                setShowObstacleModal(true);
              }}
              className={cn(
                "flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000] transition-all",
                canIGuessCnv && !isPaused
                  ? "bg-gradient-to-r from-red-500 to-amber-500 text-white hover:scale-[1.02] active:translate-y-0.5"
                  : "bg-slate-200 text-slate-500 opacity-65 cursor-not-allowed"
              )}
            >
              <Bell className="w-3.5 h-3.5 animate-bounce" />
              <span>
                {haveIGuessedCnv && isMultiplayer
                  ? "Đã hết lượt CNV"
                  : haveIQueuedCnv
                  ? "Đã bấm chuông (chờ hết câu)"
                  : isMidRowQuestion
                  ? `Bấm chuông CNV (+${currentCnvPoints}đ)`
                  : `Giải CNV (+${currentCnvPoints}đ)`}
              </span>
            </button>
          ) : (
            <button
              onClick={() => {
                if (isMultiplayer && onOlympiaAction) {
                  onOlympiaAction("SET_ROUND", { round: "TANG_TOC" });
                } else {
                  setRound("TANG_TOC");
                }
              }}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#C7F284] hover:bg-[#b6e56e] text-black font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000] transition-all"
            >
              Tiến vào Vòng Tăng Tốc <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Countdown Progress Bar */}
      {!isCnvSolved && subPhase !== "DONE" && (
        <div className="w-full h-2.5 rounded-full bg-slate-200 border border-black overflow-hidden">
          <div
            className={cn(
              "h-full transition-all duration-300",
              displayTimer <= 3
                ? "bg-rose-500"
                : subPhase === "FINAL_GUESS"
                ? "bg-amber-400"
                : "bg-gradient-to-r from-[#C7F284] to-emerald-400"
            )}
            style={{
              width: `${Math.max(
                0,
                Math.min(
                  100,
                  Math.round(
                    (displayTimer /
                      (subPhase === "PICKING"
                        ? 10
                        : subPhase === "ANSWERING"
                        ? 20
                        : subPhase === "FINAL_GUESS"
                        ? 50
                        : 3)) *
                      100
                  )
                )
              )}%`,
            }}
          />
        </div>
      )}

      {/* CNV Winner Banner if solved */}
      {isCnvSolved && winnerPlayer && (
        <div className="p-4 rounded-2xl bg-[#C7F284] border-2 border-black text-black font-black text-sm flex items-center justify-between shadow-[3px_3px_0px_#000] animate-scaleUp">
          <div className="flex items-center gap-3">
            <Trophy className="w-6 h-6 text-black shrink-0" />
            <AvatarDisplay avatar={winnerPlayer.avatar} size="sm" className="w-8 h-8 text-sm border-2 shadow-none" />
            <div>
              CHÚC MỪNG {winnerPlayer.name} ĐÃ GIẢI THÀNH CÔNG CHƯỚNG NGẠI VẬT!
              <div className="text-xs font-bold text-slate-800">
                Từ khóa chính xác: &quot;{cnv.mainKeyword}&quot;
              </div>
            </div>
          </div>
          <span className="text-xs bg-black text-[#C7F284] px-3 py-1.5 rounded-xl font-mono">
            +{currentCnvPoints}đ
          </span>
        </div>
      )}

      {/* Feedback banner for CNV guess */}
      {remoteCnv?.lastGuessFeedback && !isCnvSolved && (
        <div className="p-3 rounded-2xl bg-rose-100 border-2 border-black text-xs font-black text-rose-950 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{remoteCnv.lastGuessFeedback}</span>
        </div>
      )}

      {/* Queued CNV Buzzer Notice during row question */}
      {isMidRowQuestion && queuedCnvPlayerIds.length > 0 && !isCnvSolved && (
        <div className="px-4 py-2.5 rounded-xl bg-amber-100 border-2 border-black text-xs font-black text-amber-950 flex items-center gap-2 shadow-[2px_2px_0px_#000]">
          <Bell className="w-4 h-4 text-rose-600 animate-bounce shrink-0" />
          <span>
            {queuedCnvPlayerIds
              .map((id) => players.find((p) => p.id === id)?.name || "Thí sinh")
              .join(", ")}{" "}
            đã bấm chuông giải CNV — sẽ mở nhập đáp án ngay sau khi xong câu hàng ngang này!
          </span>
        </div>
      )}

      {/* Queued CNV Solve Panel (after row question ends for buzzer player) */}
      {subPhase === "QUEUED_SOLVE" && !isCnvSolved && (
        <form
          onSubmit={handleObstacleSubmit}
          className="p-5 rounded-2xl bg-gradient-to-r from-amber-100 via-rose-50 to-amber-100 border-[2.5px] border-black shadow-[4px_4px_0px_#000] flex flex-col gap-3 animate-scaleUp"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-black text-rose-950">
              <Bell className="w-5 h-5 text-rose-600 animate-bounce" />
              <span>
                {!isMultiplayer || activeCnvBuzzPlayerId === selfId
                  ? `ĐẾN LƯỢT BẠN (${queuedBuzzPlayer?.name || "Thí sinh"}) GIẢI CHƯỚNG NGẠI VẬT!`
                  : `⏳ ${queuedBuzzPlayer?.name || "Thí sinh"} đang trả lời Chướng Ngại Vật...`}
              </span>
            </div>
            <span className="px-3 py-1 rounded-xl bg-black text-[#FFE58F] font-mono text-xs font-black">
              ⏱️ Còn {displayTimer}s
            </span>
          </div>
          {renderMainKeywordBoxes(
            !isPaused && (!isMultiplayer || activeCnvBuzzPlayerId === selfId),
            () => finalGuessInputRef.current?.focus()
          )}
          {(!isMultiplayer || activeCnvBuzzPlayerId === selfId) && (
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                ref={finalGuessInputRef}
                type="text"
                autoFocus
                disabled={isPaused}
                value={obstacleGuessInput}
                onChange={(e) => setObstacleGuessInput(e.target.value)}
                placeholder="Nhập từ khóa Chướng Ngại Vật..."
                className="flex-1 px-4 py-2.5 rounded-xl border-2 border-black bg-white text-sm font-black uppercase focus:outline-none focus:ring-2 focus:ring-black"
              />
              <button
                type="submit"
                disabled={!obstacleGuessInput.trim() || isPaused}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000] disabled:opacity-50 shrink-0"
              >
                Gửi đáp án CNV (+{currentCnvPoints}đ)
              </button>
            </div>
          )}
        </form>
      )}

      {/* 50-Second Final CNV Guess Panel (after all rows are answered & nobody solved yet) */}
      {subPhase === "FINAL_GUESS" && !isCnvSolved && (
        <form
          onSubmit={handleObstacleSubmit}
          className="p-5 rounded-2xl bg-gradient-to-r from-amber-100 via-rose-50 to-amber-100 border-[2.5px] border-black shadow-[4px_4px_0px_#000] flex flex-col gap-3 animate-scaleUp"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-black text-rose-950">
              <Bell className="w-5 h-5 text-rose-600 animate-bounce" />
              <span>CƠ HỘI CUỐI: 50 GIÂY GIẢI CHƯỚNG NGẠI VẬT!</span>
            </div>
            <span className="px-3 py-1 rounded-xl bg-black text-[#FFE58F] font-mono text-xs font-black">
              ⏱️ Còn {displayTimer}s
            </span>
          </div>
          {renderMainKeywordBoxes(
            canIGuessCnv && !isPaused,
            () => finalGuessInputRef.current?.focus()
          )}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              ref={finalGuessInputRef}
              type="text"
              disabled={!canIGuessCnv || isPaused}
              value={obstacleGuessInput}
              onChange={(e) => setObstacleGuessInput(e.target.value)}
              placeholder={
                haveIGuessedCnv
                  ? "Bạn đã sử dụng quyền trả lời CNV..."
                  : "Nhập từ khóa Chướng Ngại Vật..."
              }
              className="flex-1 px-4 py-2.5 rounded-xl border-2 border-black bg-white text-sm font-black uppercase focus:outline-none focus:ring-2 focus:ring-black disabled:bg-slate-100 disabled:text-slate-500"
            />
            {canIGuessCnv ? (
              <button
                type="submit"
                disabled={!obstacleGuessInput.trim() || isPaused}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000] disabled:opacity-50 shrink-0"
              >
                Gửi đáp án CNV (+{currentCnvPoints}đ)
              </button>
            ) : (
              <span className="px-4 py-2.5 rounded-xl bg-slate-200 text-slate-700 font-black text-xs border border-slate-400 flex items-center justify-center shrink-0">
                🔒 Đã hết lượt giải CNV
              </span>
            )}
          </div>
        </form>
      )}

      {/* Main Grid: Left is Rows & Simultaneous Answering, Right is 1 Big Master Image */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Compact Row Pills + Large Focused Question Area (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-3.5">
          {/* Compact Row Status Strip */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-black uppercase text-slate-500 tracking-wider mr-1">
              Hàng ngang:
            </span>
            {cnv.rows.map((row, idx) => {
              const isActiveNow =
                activeCnvRowIndex === idx && (subPhase === "ANSWERING" || subPhase === "RESULT");
              const isPlayed = playedRowIndices.includes(idx);
              const isAnswerRevealed = revealedAnswerRows.includes(idx) || isCnvSolved;
              const isPieceOpened = openedPieceIndices.includes(idx) || isCnvSolved;
              const canPickThis =
                !isPaused &&
                !isCnvSolved &&
                subPhase === "PICKING" &&
                !isPlayed &&
                (!currentPlayerId || activeTurnPlayer?.id === currentPlayerId);

              return (
                <button
                  key={row.rowNumber}
                  type="button"
                  disabled={!canPickThis}
                  onClick={() => canPickThis && handlePickPiece(idx)}
                  className={cn(
                    "px-2.5 py-1.5 rounded-xl border-2 border-black text-xs font-black flex items-center gap-1.5 transition-all",
                    isActiveNow
                      ? "bg-[#FFD54F] text-black shadow-[2px_2px_0px_#000] scale-105"
                      : isAnswerRevealed
                      ? isPieceOpened
                        ? "bg-[#C7F284] text-black"
                        : "bg-slate-200 text-slate-700"
                      : canPickThis
                      ? "bg-white hover:bg-amber-50 text-slate-900 cursor-pointer shadow-[1.5px_1.5px_0px_#000]"
                      : "bg-slate-100 text-slate-500 opacity-75 cursor-default"
                  )}
                >
                  <span className="w-5 h-5 rounded-md bg-black text-white text-[10px] flex items-center justify-center">
                    {row.rowNumber}
                  </span>
                  {isAnswerRevealed ? (
                    <span className="uppercase tracking-wide">{row.answer}</span>
                  ) : (
                    <span>({row.answer.replace(/\s+/g, "").length} chữ)</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Waiting banner when someone else is picking */}
          {subPhase === "PICKING" && !isCnvSolved && (
            <div className="p-6 rounded-2xl bg-amber-50 border-2 border-black shadow-[3px_3px_0px_#000] flex flex-col items-center text-center gap-2">
              <span className="text-sm sm:text-base font-black text-slate-900">
                ⏳ Đang chờ <span className="text-indigo-700">{activeTurnPlayer?.name || "thí sinh"}</span> chọn hàng ngang tiếp theo ({displayTimer}s)...
              </span>
              <span className="text-xs font-bold text-slate-500">
                Câu hỏi sẽ hiển thị phóng to ngay khi mảnh ghép được chọn.
              </span>
            </div>
          )}

          {/* Large Focused Active Row Card (ANSWERING / RESULT) */}
          {currentRow && (subPhase === "ANSWERING" || subPhase === "RESULT") && (
            <div className="p-5 sm:p-6 rounded-3xl bg-[#FFFDF2] border-[2.5px] border-black shadow-[4px_5px_0px_#000] flex flex-col gap-4 animate-scaleUp">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-black/15 pb-3">
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-xl bg-black text-[#FFD54F] font-black text-xs uppercase tracking-wider">
                    Hàng ngang #{currentRow.rowNumber}
                  </span>
                  <span className="px-2.5 py-1 rounded-xl bg-sky-100 text-sky-800 border border-sky-300 font-mono text-xs font-black">
                    {currentRow.answer.replace(/\s+/g, "").length} chữ cái
                  </span>
                </div>
                {isMultiplayer && (
                  <span className="text-xs font-black text-slate-600 bg-white px-2.5 py-1 rounded-xl border border-black/30">
                    Đã nộp: {Object.keys(submittedAnswersMap).length}/{players.length}
                  </span>
                )}
              </div>

              {/* Interactive Word-separated Square Letter Boxes (Click any box to type; supports Vietnamese Telex/VNI) */}
              {(() => {
                const isRowRevealed =
                  revealedAnswerRows.includes(currentRow.rowNumber - 1) ||
                  revealedAnswerRows.includes(activeCnvRowIndex ?? -1) ||
                  isCnvSolved;
                const activeValue =
                  hasISubmittedRow && isMultiplayer
                    ? submittedAnswersMap[selfId] || myRowAnswer
                    : myRowAnswer;
                const typedChars = Array.from(activeValue.replace(/\s+/g, "").toUpperCase());
                let globalIdx = 0;

                const words = currentRow.answer.trim().split(/\s+/).filter(Boolean);
                const totalLetters = words.reduce((acc, w) => acc + Array.from(w).length, 0);
                const boxSizeClass =
                  totalLetters >= 16
                    ? "w-6 h-6 sm:w-7 sm:h-7 text-[11px] sm:text-xs"
                    : totalLetters >= 12
                    ? "w-7 h-7 sm:w-8 sm:h-8 text-xs sm:text-sm"
                    : "w-8 h-8 sm:w-9 sm:h-9 text-sm sm:text-base";
                const letterGapClass = totalLetters >= 16 ? "gap-0.5" : totalLetters >= 12 ? "gap-1" : "gap-1.5";
                const wordGapClass = totalLetters >= 16 ? "gap-2" : totalLetters >= 12 ? "gap-2.5" : "gap-3";

                return (
                  <div
                    onClick={() => !isRowRevealed && !hasISubmittedRow && rowInputRef.current?.focus()}
                    className={cn(
                      "flex flex-nowrap items-center overflow-x-auto px-1.5 py-2 max-w-full",
                      wordGapClass,
                      !isRowRevealed && !hasISubmittedRow && "cursor-text"
                    )}
                    title={!isRowRevealed ? "Bấm vào ô chữ để nhập trực tiếp" : undefined}
                  >
                    {words.map((word, wIdx) => (
                      <div key={wIdx} className={cn("flex items-center shrink-0", letterGapClass)}>
                        {Array.from(word).map((ch, cIdx) => {
                          const idx = globalIdx++;
                          const typedCh = typedChars[idx] || "";
                          const isCursor =
                            !isRowRevealed &&
                            !hasISubmittedRow &&
                            idx === typedChars.length;
                          const displayCh = isRowRevealed ? ch : typedCh;

                          return (
                            <span
                              key={cIdx}
                              className={cn(
                                "rounded-lg border-2 font-black flex items-center justify-center uppercase transition-all select-none shrink-0",
                                boxSizeClass,
                                isRowRevealed
                                  ? "bg-[#C7F284] border-black text-black shadow-[1.5px_1.5px_0px_#000]"
                                  : typedCh
                                  ? "bg-[#FFE58F] border-black text-black shadow-[1.5px_1.5px_0px_#000]"
                                  : isCursor
                                  ? "bg-white border-indigo-600 ring-2 ring-indigo-400 text-slate-400 shadow-[1px_1px_0px_#000]"
                                  : "bg-white border-black text-slate-400 shadow-[1px_1px_0px_#000]"
                              )}
                            >
                              {displayCh}
                            </span>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                );
              })()}

              {/* Large Question Prompt */}
              <h3 className="text-base sm:text-xl font-black text-slate-900 leading-relaxed">
                {currentRow.question}
              </h3>

              {/* Self-Only Answer Input */}
              <form onSubmit={handleSubmitMyRowAnswer} className="flex flex-col gap-3 pt-1">
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    ref={rowInputRef}
                    type="text"
                    autoFocus
                    disabled={hasISubmittedRow || Boolean(rowGradingResult?.submitted)}
                    value={hasISubmittedRow && isMultiplayer ? (submittedAnswersMap[selfId] || myRowAnswer) : myRowAnswer}
                    onChange={(e) => setMyRowAnswer(e.target.value)}
                    placeholder="Gõ đáp án hàng ngang của bạn..."
                    className="flex-1 px-4 py-3 rounded-xl border-2 border-black bg-white text-sm sm:text-base font-black uppercase focus:outline-none focus:ring-2 focus:ring-black disabled:bg-slate-100 disabled:text-slate-500"
                  />
                  {!hasISubmittedRow && !rowGradingResult?.submitted ? (
                    <button
                      type="submit"
                      disabled={!myRowAnswer.trim()}
                      className="px-6 py-3 rounded-xl bg-black hover:bg-slate-800 text-[#C7F284] font-black text-xs sm:text-sm border-2 border-black shadow-[2px_2px_0px_#000] active:translate-y-0.5 disabled:opacity-50 shrink-0"
                    >
                      Gửi đáp án
                    </button>
                  ) : (
                    <span className="px-4 py-3 rounded-xl bg-slate-200 text-slate-700 font-black text-xs border border-slate-300 flex items-center justify-center shrink-0">
                      🔒 Đã ghi nhận
                    </span>
                  )}
                </div>

                {rowGradingResult?.submitted && (
                  <div
                    className={cn(
                      "p-3.5 rounded-xl border-2 border-black text-xs sm:text-sm font-bold flex items-center justify-between",
                      rowGradingResult.correctPlayerIds.includes(selfId)
                        ? "bg-[#C7F284] text-black"
                        : "bg-rose-100 text-rose-950"
                    )}
                  >
                    <span>
                      Đáp án đúng: <strong>{currentRow.answer}</strong> ({rowGradingResult.correctPlayerIds.length}/{players.length} thí sinh đúng)
                    </span>
                    <span className="font-mono font-black">
                      {rowGradingResult.correctPlayerIds.includes(selfId) ? "+10đ ✓" : "0đ"}
                    </span>
                  </div>
                )}
              </form>
            </div>
          )}

          {/* Review all rows when round is solved or finished */}
          {(isCnvSolved || subPhase === "DONE" || subPhase === "FINAL_GUESS") && (
            <div className="flex flex-col gap-2">
              {cnv.rows.map((row, idx) => {
                const isAnswerRevealed = revealedAnswerRows.includes(idx) || isCnvSolved;
                return (
                  <div
                    key={row.rowNumber}
                    className="p-3 rounded-2xl bg-slate-50 border-2 border-black flex flex-col gap-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-slate-900">
                        #{row.rowNumber}: {isAnswerRevealed ? row.answer : `(${row.answer.replace(/\s+/g, "").length} chữ)`}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-slate-700">{row.question}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Master Obstacle Image with 5 to 10 Hidden Pieces (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          {(() => {
            const masterImageUrl = cnv.imageUrl || cnv.imagePieces?.[0];
            const isClassic5 = piecesCount === 5;

            return (
              <>
                <span className="text-[11px] font-black uppercase text-slate-500 tracking-wider flex items-center justify-between">
                  <span>Bức tranh CNV ({piecesCount} mảnh)</span>
                  <span className="text-black font-black bg-[#C7F284] px-2 py-0.5 rounded border border-black">
                    Đã mở {revealedCount}/{piecesCount} mảnh
                  </span>
                </span>

                <div className="relative aspect-square w-full max-h-[360px] mx-auto rounded-2xl overflow-hidden border-2 border-black shadow-[3px_3px_0px_#000] bg-slate-950 select-none">
                  {/* 1 Big Master Image Underneath */}
                  {masterImageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={masterImageUrl}
                      alt="Hình ảnh Chướng Ngại Vật"
                      onError={(e) => {
                        const target = e.currentTarget;
                        if (target.src !== FALLBACK_IMAGE_URL) {
                          target.src = FALLBACK_IMAGE_URL;
                        }
                      }}
                      className={cn(
                        "absolute inset-0 w-full h-full object-cover transition-all duration-700",
                        !isCnvSolved && revealedCount <= 1
                          ? "blur-[4px] scale-105 brightness-90"
                          : !isCnvSolved && revealedCount === 2
                          ? "blur-[2px] scale-[1.02]"
                          : "blur-0 scale-100"
                      )}
                    />
                  )}

                  {/* Classic 5-Piece Olympia Layout (4 flush quadrants + 1 center, zero gaps!) */}
                  {isClassic5 ? (
                    <div className="absolute inset-0 z-10 pointer-events-auto">
                      {/* Quadrant 0: Top-Left (Row 1) */}
                      <div
                        onClick={() => handlePickPiece(0)}
                        className={cn(
                          "absolute top-0 left-0 w-1/2 h-1/2 flex flex-col items-center justify-center transition-all duration-700 border-r border-b border-amber-400/80",
                          openedPieceIndices.includes(0) || isCnvSolved
                            ? "opacity-0 pointer-events-none scale-95"
                            : "bg-slate-950 text-white hover:bg-slate-900 cursor-pointer"
                        )}
                        title="Mảnh #1 (Hàng 1)"
                      >
                        <HelpCircle className="w-5 h-5 text-amber-400 mb-1" />
                        <span className="text-[11px] font-black text-amber-300">#1 (Hàng 1)</span>
                      </div>

                      {/* Quadrant 1: Top-Right (Row 2) */}
                      <div
                        onClick={() => handlePickPiece(1)}
                        className={cn(
                          "absolute top-0 right-0 w-1/2 h-1/2 flex flex-col items-center justify-center transition-all duration-700 border-l border-b border-amber-400/80",
                          openedPieceIndices.includes(1) || isCnvSolved
                            ? "opacity-0 pointer-events-none scale-95"
                            : "bg-slate-950 text-white hover:bg-slate-900 cursor-pointer"
                        )}
                        title="Mảnh #2 (Hàng 2)"
                      >
                        <HelpCircle className="w-5 h-5 text-amber-400 mb-1" />
                        <span className="text-[11px] font-black text-amber-300">#2 (Hàng 2)</span>
                      </div>

                      {/* Quadrant 2: Bottom-Left (Row 3) */}
                      <div
                        onClick={() => handlePickPiece(2)}
                        className={cn(
                          "absolute bottom-0 left-0 w-1/2 h-1/2 flex flex-col items-center justify-center transition-all duration-700 border-r border-t border-amber-400/80",
                          openedPieceIndices.includes(2) || isCnvSolved
                            ? "opacity-0 pointer-events-none scale-95"
                            : "bg-slate-950 text-white hover:bg-slate-900 cursor-pointer"
                        )}
                        title="Mảnh #3 (Hàng 3)"
                      >
                        <HelpCircle className="w-5 h-5 text-amber-400 mb-1" />
                        <span className="text-[11px] font-black text-amber-300">#3 (Hàng 3)</span>
                      </div>

                      {/* Quadrant 3: Bottom-Right (Row 4) */}
                      <div
                        onClick={() => handlePickPiece(3)}
                        className={cn(
                          "absolute bottom-0 right-0 w-1/2 h-1/2 flex flex-col items-center justify-center transition-all duration-700 border-l border-t border-amber-400/80",
                          openedPieceIndices.includes(3) || isCnvSolved
                            ? "opacity-0 pointer-events-none scale-95"
                            : "bg-slate-950 text-white hover:bg-slate-900 cursor-pointer"
                        )}
                        title="Mảnh #4 (Hàng 4)"
                      >
                        <HelpCircle className="w-5 h-5 text-amber-400 mb-1" />
                        <span className="text-[11px] font-black text-amber-300">#4 (Hàng 4)</span>
                      </div>

                      {/* Center Piece #5: Trung tâm */}
                      <div
                        onClick={() => handlePickPiece(4)}
                        className={cn(
                          "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[38%] h-[38%] z-20 rounded-xl flex flex-col items-center justify-center transition-all duration-700 shadow-2xl border-2",
                          openedPieceIndices.includes(4) || isCnvSolved
                            ? "opacity-0 pointer-events-none scale-95"
                            : "bg-red-950 border-red-400 text-white hover:bg-red-900 cursor-pointer"
                        )}
                        title="Mảnh Trung tâm"
                      >
                        <HelpCircle className="w-6 h-6 text-red-400 mb-1" />
                        <span className="text-[10px] font-black text-red-300 uppercase">#5 Trung Tâm</span>
                      </div>
                    </div>
                  ) : (
                    /* Flush Grid Layout for 6 to 10 Pieces (zero gaps!) */
                    <div className="absolute inset-0 z-10 grid grid-cols-3 grid-rows-2">
                      {Array.from({ length: piecesCount }).map((_, pIdx) => (
                        <div
                          key={pIdx}
                          onClick={() => handlePickPiece(pIdx)}
                          className={cn(
                            "flex flex-col items-center justify-center cursor-pointer transition-all duration-700 border border-amber-400/70",
                            openedPieceIndices.includes(pIdx) || isCnvSolved
                              ? "opacity-0 pointer-events-none scale-95"
                              : "bg-slate-950 text-white hover:bg-slate-900"
                          )}
                          title={`Mảnh #${pIdx + 1}`}
                        >
                          <span className="text-xs font-black text-amber-300">#{pIdx + 1}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Points Ladder Card */}
                <div className="p-3.5 rounded-2xl bg-slate-50 border-2 border-black flex flex-col gap-1.5 shadow-[2px_2px_0px_#000]">
                  <span className="text-[10px] font-black uppercase text-slate-500">
                    Bậc thang điểm Chướng Ngại Vật:
                  </span>
                  <div className="grid grid-cols-6 gap-1 text-center text-[10px] font-black">
                    <div className={cn("p-1 rounded border", revealedCount === 0 ? "bg-black text-[#C7F284]" : "bg-white")}>
                      0 ô: 80đ
                    </div>
                    <div className={cn("p-1 rounded border", revealedCount === 1 ? "bg-black text-[#C7F284]" : "bg-white")}>
                      1 ô: 60đ
                    </div>
                    <div className={cn("p-1 rounded border", revealedCount === 2 ? "bg-black text-[#C7F284]" : "bg-white")}>
                      2 ô: 50đ
                    </div>
                    <div className={cn("p-1 rounded border", revealedCount === 3 ? "bg-black text-[#C7F284]" : "bg-white")}>
                      3 ô: 40đ
                    </div>
                    <div className={cn("p-1 rounded border", revealedCount === 4 ? "bg-black text-[#C7F284]" : "bg-white")}>
                      4 ô: 30đ
                    </div>
                    <div className={cn("p-1 rounded border", revealedCount >= 5 ? "bg-black text-[#C7F284]" : "bg-white")}>
                      5+ ô: 20đ
                    </div>
                  </div>
                </div>
              </>
            );
          })()}
        </div>
      </div>

      {/* Pick Row / Piece Popup (Only shown to active turn player during PICKING) */}
      {!isPaused &&
        !isCnvSolved &&
        !showObstacleModal &&
        subPhase === "PICKING" &&
        (!currentPlayerId || activeTurnPlayer?.id === currentPlayerId) && (
          <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl overflow-hidden max-w-xl w-full border-[3px] border-black shadow-[6px_8px_0px_#000] flex flex-col animate-scaleUp">
              {/* Modal Header */}
              <div className="bg-slate-950 text-white px-5 py-4 flex items-center justify-between gap-3 border-b-[3px] border-black">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-[#C7F284] text-black text-[10px] font-black uppercase tracking-wider">
                      Lượt chọn
                    </span>
                    <span className="text-[11px] font-bold text-amber-300">
                      CNV: {mainKeywordLetterCount} chữ cái
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-black truncate mt-0.5">
                    🎯 {activeTurnPlayer?.name || "Bạn"} chọn 1 hàng ngang
                  </h3>
                </div>
                <span
                  className={cn(
                    "px-3.5 py-1.5 rounded-xl font-mono text-sm font-black shrink-0 border-2",
                    displayTimer <= 3
                      ? "bg-rose-500 text-white border-white animate-pulse"
                      : "bg-[#FFE58F] text-black border-black"
                  )}
                >
                  {displayTimer}s
                </span>
              </div>

              {/* Crossword-style Row List */}
              <div className="p-4 sm:p-5 flex flex-col gap-2.5 bg-[#FFFDF7]">
                {cnv.rows.map((row, idx) => {
                  const isPlayed = playedRowIndices.includes(idx);
                  const isRevealed = revealedAnswerRows.includes(idx) || isCnvSolved;
                  const letterCount = row.answer.replace(/\s+/g, "").length;
                  const words = row.answer.trim().split(/\s+/).filter(Boolean);

                  return (
                    <button
                      key={row.rowNumber}
                      type="button"
                      disabled={isPlayed}
                      onClick={() => handlePickPiece(idx)}
                      className={cn(
                        "w-full px-3.5 py-3 rounded-2xl border-2 border-black flex items-center justify-between gap-3 transition-all text-left",
                        isPlayed
                          ? "bg-slate-100 text-slate-400 border-slate-300 cursor-not-allowed opacity-75"
                          : "bg-white hover:bg-[#FFF3BF] text-slate-900 shadow-[3px_3px_0px_#000] hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <span
                          className={cn(
                            "w-8 h-8 rounded-xl font-black text-xs flex items-center justify-center border-2 border-black shrink-0",
                            isPlayed ? "bg-slate-200 text-slate-500 border-slate-300" : "bg-black text-[#C7F284]"
                          )}
                        >
                          #{row.rowNumber}
                        </span>

                        <div className="flex flex-col gap-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs sm:text-sm font-black whitespace-nowrap">
                              Hàng ngang {row.rowNumber}
                            </span>
                            <span className="text-[11px] font-bold text-slate-500 whitespace-nowrap">
                              ({letterCount} chữ)
                            </span>
                          </div>

                          {/* Mini crossword letter cells preview (single-line) */}
                          <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto max-w-full">
                            {words.map((word, wIdx) => (
                              <div key={wIdx} className="flex items-center gap-0.5 shrink-0">
                                {Array.from(word).map((ch, cIdx) => (
                                  <span
                                    key={cIdx}
                                    className={cn(
                                      "rounded-[4px] border font-black flex items-center justify-center uppercase shrink-0",
                                      letterCount >= 14 ? "w-3.5 h-3.5 text-[8px]" : "w-4 h-4 text-[9px]",
                                      isRevealed
                                        ? "bg-[#C7F284] border-black text-black"
                                        : isPlayed
                                        ? "bg-slate-200 border-slate-300 text-transparent"
                                        : "bg-amber-50 border-black/50 text-transparent"
                                    )}
                                  >
                                    {isRevealed ? ch : ""}
                                  </span>
                                ))}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      <span
                        className={cn(
                          "px-3 py-1.5 rounded-xl text-xs font-black whitespace-nowrap shrink-0 border-2",
                          isPlayed
                            ? "bg-slate-200 text-slate-500 border-slate-300"
                            : "bg-[#C7F284] text-black border-black shadow-[1.5px_1.5px_0px_#000]"
                        )}
                      >
                        {isPlayed ? "Đã mở" : "Mở ô →"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

      {/* Obstacle Guess Modal */}
      {showObstacleModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleObstacleSubmit}
            className="bg-white rounded-3xl overflow-hidden max-w-lg w-full border-[3px] border-black shadow-[6px_8px_0px_#000] flex flex-col animate-scaleUp"
          >
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-rose-600 to-amber-500 text-white px-5 py-4 flex items-center justify-between gap-3 border-b-[3px] border-black">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-black/25 border border-white/30 flex items-center justify-center shrink-0">
                  <Bell className="w-5 h-5 animate-bounce text-[#FFE58F]" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-black uppercase tracking-wide truncate">
                    Giải Chướng Ngại Vật
                  </h3>
                  <p className="text-[11px] font-bold text-amber-100">
                    Từ khóa gồm {mainKeywordLetterCount} chữ cái
                  </p>
                </div>
              </div>
              <span className="px-3 py-1 rounded-xl bg-black text-[#C7F284] font-mono text-xs font-black border border-white/20 shrink-0">
                +{currentCnvPoints}đ
              </span>
            </div>

            <div className="p-5 flex flex-col gap-4 bg-[#FFFDF7]">
              <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-[11px] text-rose-900 font-bold leading-relaxed">
                ⚠️ Mỗi thí sinh chỉ có <strong>1 cơ hội duy nhất</strong> giải CNV trong toàn vòng. Nếu đoán sai sẽ mất quyền!
              </div>

              {!isMultiplayer && (
                <div>
                  <label className="text-xs font-black text-slate-800 block mb-1">
                    Thí sinh bấm chuông:
                  </label>
                  <select
                    value={guessingPlayerId}
                    onChange={(e) => setGuessingPlayerId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border-2 border-black text-xs font-black text-slate-800 bg-white"
                  >
                    {players.map((p) => {
                      const alreadyGuessed = cnvGuessedPlayerIds.includes(p.id);
                      return (
                        <option key={p.id} value={p.id} disabled={alreadyGuessed}>
                          {p.name} ({p.score}đ) {alreadyGuessed ? "❌ (Đã hết quyền giải CNV)" : "✅"}
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}

              {/* Live Word-separated Letter Boxes Preview */}
              {(() => {
                const words = (cnv.mainKeyword || "").trim().split(/\s+/).filter(Boolean);
                const typedChars = Array.from(obstacleGuessInput.replace(/\s+/g, "").toUpperCase());
                let globalIdx = 0;

                return (
                  <div className="flex flex-col gap-2">
                    <span className="text-xs font-black text-slate-800">
                      Ô chữ Chướng Ngại Vật ({mainKeywordLetterCount} chữ cái):
                    </span>
                    <div
                      onClick={() => obstacleInputRef.current?.focus()}
                      title="Bấm vào ô chữ để gõ trực tiếp"
                      className="p-3 rounded-2xl bg-slate-950 border-2 border-black flex flex-wrap items-center justify-center gap-3 cursor-text"
                    >
                      {words.map((word, wIdx) => (
                        <div key={wIdx} className="flex items-center gap-1">
                          {Array.from(word).map((_, cIdx) => {
                            const idx = globalIdx++;
                            const ch = typedChars[idx] || "";
                            const isCursor = idx === typedChars.length;
                            return (
                              <span
                                key={cIdx}
                                className={cn(
                                  "w-7 h-7 sm:w-8 sm:h-8 rounded-lg border-2 font-black text-xs sm:text-sm flex items-center justify-center uppercase transition-all select-none",
                                  ch
                                    ? "bg-[#FFE58F] border-amber-300 text-black shadow-[0_0_8px_rgba(251,191,36,0.45)] scale-105"
                                    : isCursor
                                    ? "bg-slate-800 border-amber-400 ring-2 ring-amber-400/60 text-slate-400"
                                    : "bg-slate-800 border-slate-600 text-slate-500"
                                )}
                              >
                                {ch}
                              </span>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              <div>
                <input
                  ref={obstacleInputRef}
                  type="text"
                  autoFocus
                  value={obstacleGuessInput}
                  onChange={(e) => setObstacleGuessInput(e.target.value)}
                  placeholder="Gõ từ khóa Chướng Ngại Vật..."
                  className="w-full px-4 py-3 rounded-xl border-2 border-black bg-white text-sm font-black uppercase focus:outline-none focus:ring-2 focus:ring-black shadow-[2px_2px_0px_#000]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowObstacleModal(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-black text-slate-700 hover:bg-slate-100 border border-slate-300"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={!obstacleGuessInput.trim()}
                  className="px-5 py-2.5 rounded-xl text-xs font-black bg-rose-600 hover:bg-rose-700 text-white border-2 border-black shadow-[2px_2px_0px_#000] active:translate-y-0.5 disabled:opacity-50"
                >
                  Xác nhận trả lời (+{currentCnvPoints}đ)
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
