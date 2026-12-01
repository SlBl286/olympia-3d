"use client";

import React, { useState, useEffect } from "react";
import { useGameStore } from "@/features/game/stores/useGameStore";
import { HelpCircle, Key, Eye, CheckCircle, ArrowRight, Trophy, Bell, AlertCircle, Sparkles, Check, X, Clock } from "lucide-react";
import { sound } from "@/lib/sound";
import { cn } from "@/lib/utils";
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
  const [localSubPhase, setLocalSubPhase] = useState<"PICKING" | "ANSWERING" | "RESULT" | "FINAL_GUESS" | "DONE">("PICKING");
  const [localTimerSec, setLocalTimerSec] = useState(10);
  const [localPlayedRows, setLocalPlayedRows] = useState<number[]>([]);
  const [localOpenedPieces, setLocalOpenedPieces] = useState<number[]>([]);
  const [localRevealedAnswerRows, setLocalRevealedAnswerRows] = useState<number[]>([]);
  const [localActiveRowIdx, setLocalActiveRowIdx] = useState<number | null>(null);

  const [syncedTimerSec, setSyncedTimerSec] = useState(10);
  const advanceLockRef = React.useRef(false);

  const currentTurnIdx = isMultiplayer ? (remoteCnv?.currentTurnIdx ?? 0) : localTurnIdx;
  const subPhase: "PICKING" | "ANSWERING" | "RESULT" | "FINAL_GUESS" | "DONE" = isMultiplayer
    ? (remoteCnv?.subPhase || "PICKING")
    : localSubPhase;
  const playedRowIndices: number[] = isMultiplayer ? (remoteCnv?.playedRowIndices || []) : localPlayedRows;
  const openedPieceIndices: number[] = isMultiplayer ? (remoteCnv?.openedPieceIndices || []) : localOpenedPieces;
  const revealedAnswerRows: number[] = isMultiplayer ? (remoteCnv?.revealedAnswerRowIndices || []) : localRevealedAnswerRows;
  const activeCnvRowIndex: number | null = isMultiplayer ? (remoteCnv?.activeRowIndex ?? null) : localActiveRowIdx;
  const isCnvSolved = isMultiplayer ? Boolean(remoteCnv?.isCnvSolved) : storeIsCnvSolved;
  const cnvWinnerPlayerId = isMultiplayer ? (remoteCnv?.cnvWinnerPlayerId ?? null) : storeCnvWinnerPlayerId;
  const cnvGuessedPlayerIds: string[] = isMultiplayer ? (remoteCnv?.guessedPlayerIds || []) : storeCnvGuessedPlayerIds;

  const displayTimer = isMultiplayer ? syncedTimerSec : localTimerSec;
  const activeTurnPlayer = turnOrderPlayers[currentTurnIdx % Math.max(1, turnOrderPlayers.length)];

  // Self-only row answering state
  const selfId = currentPlayerId || players[0]?.id || "";
  const [myRowAnswer, setMyRowAnswer] = useState("");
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
            const targetAns = (rowObj?.answer || "").trim().toUpperCase().replace(/\s+/g, "");
            const playerAns = myRowAnswer.trim().toUpperCase().replace(/\s+/g, "");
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
            if (localPlayedRows.length >= cnv.rows.length) {
              setLocalSubPhase("FINAL_GUESS");
              return 50;
            } else {
              setLocalTurnIdx((t) => (t + 1) % Math.max(1, turnOrderPlayers.length));
              setLocalActiveRowIdx(null);
              setLocalRowGradingResult(null);
              setLocalSubPhase("PICKING");
              return 10;
            }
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
    const targetAnswer = currentRow.answer.trim().toUpperCase().replace(/\s+/g, "");
    const playerAns = myRowAnswer.trim().toUpperCase().replace(/\s+/g, "");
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
    }
    setShowObstacleModal(false);
    setObstacleGuessInput("");
  };

  // Eligible players who haven't guessed CNV yet
  const eligiblePlayers = players.filter((p) => !cnvGuessedPlayerIds.includes(p.id));
  const haveIGuessedCnv = Boolean(selfId && cnvGuessedPlayerIds.includes(selfId));
  const canIGuessCnv = !isCnvSolved && subPhase !== "DONE" && (isMultiplayer ? !haveIGuessedCnv : eligiblePlayers.length > 0);

  return (
    <div className="w-full bg-white rounded-3xl p-6 border-2 border-black shadow-[4px_5px_0px_#000] flex flex-col gap-6">
      {/* Round Header & Obstacle Bell Button */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-black pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-xl bg-black text-[#C7F284] font-black text-xs uppercase tracking-wider">
              Vòng 2: Vượt Chướng Ngại Vật
            </span>
            <span className="text-xs font-black text-slate-700">
              Điểm CNV hiện tại: <strong className="text-amber-600 font-black">{currentCnvPoints} điểm</strong> ({revealedCount}/{piecesCount} mảnh đã mở)
            </span>
          </div>
          <p className="text-[11px] font-bold text-slate-500 mt-1">
            ⚡ Luật chơi: Tất cả thí sinh cùng trả lời hàng ngang (+10đ nếu đúng). Mỗi người chỉ được bấm chuông giải CNV 1 lần duy nhất trong toàn vòng!
          </p>
        </div>

        <div className="flex items-center gap-2">
          {!isCnvSolved && subPhase !== "DONE" ? (
            <button
              disabled={!canIGuessCnv || isPaused}
              onClick={() => {
                sound.playBuzzer();
                setGuessingPlayerId(isMultiplayer ? selfId : (eligiblePlayers[0]?.id || selfId));
                setShowObstacleModal(true);
              }}
              className={cn(
                "flex items-center gap-2 px-4 py-2.5 rounded-xl font-black text-xs border-2 border-black shadow-[3px_3px_0px_#000] transition-all",
                canIGuessCnv && !isPaused
                  ? "bg-gradient-to-r from-red-500 to-amber-500 text-white hover:scale-105 active:translate-y-0.5"
                  : "bg-slate-200 text-slate-500 opacity-65 cursor-not-allowed"
              )}
            >
              <Bell className="w-4 h-4 animate-bounce" />
              <span>
                {haveIGuessedCnv && isMultiplayer
                  ? "Đã dùng lượt giải CNV"
                  : `Bấm chuông giải CNV (+${currentCnvPoints}đ)`}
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
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C7F284] hover:bg-[#b6e56e] text-black font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000] transition-all"
            >
              Tiến vào Vòng Tăng Tốc <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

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

      {/* Turn Order Bar (Lowest score -> Highest score from previous round) + Phase Timer */}
      <div className="p-3.5 rounded-2xl bg-amber-50 border-2 border-black flex flex-wrap items-center justify-between gap-2 shadow-[2px_2px_0px_#000]">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="text-xs font-black text-amber-950">
            🎯 Thứ tự (thấp → cao):
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {turnOrderPlayers.map((tp: any, idx: number) => {
              const isCurrentTurn = activeTurnPlayer?.id === tp.id;
              return (
                <span
                  key={tp.id}
                  className={cn(
                    "px-2.5 py-1 rounded-full text-[11px] font-black border border-black flex items-center gap-1 transition-all",
                    isCurrentTurn
                      ? "bg-[#C7F284] text-black ring-2 ring-black scale-105"
                      : "bg-white text-slate-600"
                  )}
                >
                  <span>{idx + 1}.</span>
                  <span>{tp.name}</span>
                  <span className="text-[10px] opacity-75">({tp.score}đ)</span>
                  {isCurrentTurn && subPhase === "PICKING" && (
                    <span className="text-[10px] text-emerald-800">← Đang chọn</span>
                  )}
                </span>
              );
            })}
          </div>
        </div>

        {/* Live Phase Timer */}
        {!isCnvSolved && subPhase !== "DONE" && (
          <div
            className={cn(
              "px-3 py-1 rounded-xl border-2 border-black font-mono text-xs font-black flex items-center gap-1.5 shadow-[1px_1px_0px_#000]",
              isPaused
                ? "bg-[#FFE58F] text-amber-950"
                : displayTimer <= 3
                ? "bg-rose-500 text-white animate-pulse"
                : "bg-white text-slate-900"
            )}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>
              {isPaused
                ? `⏸ ${displayTimer}s`
                : subPhase === "PICKING"
                ? `Chọn mảnh: ${displayTimer}s`
                : subPhase === "ANSWERING"
                ? `Trả lời: ${displayTimer}s`
                : subPhase === "FINAL_GUESS"
                ? `Giải CNV cuối: ${displayTimer}s`
                : `Kết quả: ${displayTimer}s`}
            </span>
          </div>
        )}
      </div>

      {/* Feedback banner for CNV guess */}
      {remoteCnv?.lastGuessFeedback && !isCnvSolved && (
        <div className="p-3 rounded-2xl bg-rose-100 border-2 border-black text-xs font-black text-rose-950 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{remoteCnv.lastGuessFeedback}</span>
        </div>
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
          <p className="text-xs font-bold text-slate-700">
            Tất cả mảnh ghép đã được trả lời nhưng chưa có thí sinh nào giải được CNV. Mỗi người có đúng <strong>1 lần</strong> nhập từ khóa Chướng Ngại Vật!
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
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
        {/* Left: 4 Rows & Self-Only Answer Input (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          <span className="text-[11px] font-black uppercase text-slate-500 tracking-wider">
            Các hàng ngang gợi ý (Mảnh ghép chỉ mở khi có người trả lời đúng):
          </span>

          {cnv.rows.map((row, idx) => {
            const isActiveNow = activeCnvRowIndex === idx && (subPhase === "ANSWERING" || subPhase === "RESULT");
            const isPlayed = playedRowIndices.includes(idx);
            const isQuestionVisible = isActiveNow || isPlayed || isCnvSolved;
            const isAnswerRevealed = revealedAnswerRows.includes(idx) || isCnvSolved;
            const isPieceOpened = openedPieceIndices.includes(idx) || isCnvSolved;
            const canPickThis =
              !isPaused &&
              !isCnvSolved &&
              subPhase === "PICKING" &&
              !isPlayed &&
              (!currentPlayerId || activeTurnPlayer?.id === currentPlayerId);

            return (
              <div
                key={row.rowNumber}
                onClick={() => canPickThis && handlePickPiece(idx)}
                className={cn(
                  "p-3.5 rounded-2xl border-2 border-black transition-all flex flex-col gap-1.5 shadow-[2px_2px_0px_#000]",
                  isActiveNow
                    ? "bg-[#FFD54F] ring-2 ring-black scale-[1.01]"
                    : isPlayed
                    ? "bg-white"
                    : canPickThis
                    ? "bg-slate-100 hover:bg-amber-50 border-dashed cursor-pointer"
                    : "bg-slate-100 border-dashed opacity-85"
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="w-6 h-6 rounded-lg bg-black text-white font-black text-xs flex items-center justify-center shrink-0">
                      {row.rowNumber}
                    </span>

                    {/* Word-separated square letter boxes */}
                    <div className="flex flex-wrap items-center gap-2.5">
                      {row.answer
                        .trim()
                        .split(/\s+/)
                        .filter(Boolean)
                        .map((word, wIdx) => (
                          <div key={wIdx} className="flex items-center gap-1">
                            {Array.from(word).map((ch, cIdx) => (
                              <span
                                key={cIdx}
                                className={cn(
                                  "w-5 h-5 sm:w-6 sm:h-6 rounded-md border-[1.5px] border-black font-black text-[11px] sm:text-xs flex items-center justify-center uppercase transition-all",
                                  isAnswerRevealed
                                    ? "bg-[#C7F284] text-black shadow-[1px_1px_0px_#000]"
                                    : "bg-white text-slate-400"
                                )}
                              >
                                {isAnswerRevealed ? ch : ""}
                              </span>
                            ))}
                          </div>
                        ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {isPlayed && !isPieceOpened && (
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 border border-slate-400">
                        Chưa mở ảnh
                      </span>
                    )}
                    <span className="text-[10px] font-bold text-slate-500">
                      ({row.answer.replace(/\s+/g, "").length} chữ)
                    </span>
                  </div>
                </div>

                {isQuestionVisible ? (
                  <p className="text-xs font-medium text-slate-800 pl-8">{row.question}</p>
                ) : (
                  <p className="text-xs font-bold text-slate-500 italic pl-8">
                    {subPhase === "PICKING"
                      ? `🔒 Chờ ${activeTurnPlayer?.name || "thí sinh"} chọn mảnh ghép #${row.rowNumber}...`
                      : "🔒 Chưa đến lượt mở mảnh ghép này"}
                  </p>
                )}
              </div>
            );
          })}

          {/* Current Row: Self-Only Answer Input */}
          {currentRow && (
            <form
              onSubmit={handleSubmitMyRowAnswer}
              className="mt-2 p-5 rounded-2xl bg-slate-50 border-2 border-black flex flex-col gap-3.5 shadow-[3px_3px_0px_#000]"
            >
              <div className="flex items-center justify-between border-b border-black/20 pb-2">
                <span className="text-xs font-black uppercase text-slate-800">
                  ✍️ Nhập đáp án của bạn (Mảnh ghép #{currentRow.rowNumber}):
                </span>
                <div className="flex items-center gap-2">
                  {isMultiplayer && (
                    <span className="text-[11px] font-bold text-slate-600 bg-white px-2 py-0.5 rounded border border-slate-300">
                      Đã nộp: {Object.keys(submittedAnswersMap).length}/{players.length}
                    </span>
                  )}
                  <span className="text-[11px] font-mono font-bold text-sky-700 bg-sky-100 px-2 py-0.5 rounded border border-sky-300">
                    {currentRow.answer.replace(/\s+/g, "").length} chữ cái
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  disabled={hasISubmittedRow || Boolean(rowGradingResult?.submitted)}
                  value={hasISubmittedRow && isMultiplayer ? (submittedAnswersMap[selfId] || myRowAnswer) : myRowAnswer}
                  onChange={(e) => setMyRowAnswer(e.target.value)}
                  placeholder="Gõ đáp án hàng ngang của bạn..."
                  className="flex-1 px-4 py-2.5 rounded-xl border-2 border-black bg-white text-sm font-black uppercase focus:outline-none focus:ring-2 focus:ring-black disabled:bg-slate-100 disabled:text-slate-500"
                />
                {!hasISubmittedRow && !rowGradingResult?.submitted ? (
                  <button
                    type="submit"
                    disabled={!myRowAnswer.trim()}
                    className="px-5 py-2.5 rounded-xl bg-black hover:bg-slate-800 text-[#C7F284] font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000] active:translate-y-0.5 disabled:opacity-50 shrink-0"
                  >
                    Gửi đáp án
                  </button>
                ) : (
                  <span className="px-4 py-2.5 rounded-xl bg-slate-200 text-slate-700 font-black text-xs border border-slate-300 flex items-center justify-center shrink-0">
                    🔒 Đã ghi nhận
                  </span>
                )}
              </div>

              {rowGradingResult?.submitted && (
                <div
                  className={cn(
                    "p-3 rounded-xl border-2 border-black text-xs font-bold flex items-center justify-between",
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

                <div className="relative aspect-square w-full rounded-2xl overflow-hidden border-2 border-black shadow-[4px_4px_0px_#000] bg-slate-950 select-none">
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
                      className="absolute inset-0 w-full h-full object-cover transition-all duration-700"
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

      {/* Obstacle Guess Modal */}
      {showObstacleModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleObstacleSubmit}
            className="bg-white rounded-3xl p-6 max-w-md w-full border-2 border-black shadow-[6px_6px_0px_#000] flex flex-col gap-4 animate-scaleUp"
          >
            <div className="flex items-center gap-2 text-red-600 font-black text-sm uppercase">
              <Bell className="w-5 h-5 animate-bounce" /> Chuông giành quyền giải Chướng Ngại Vật (+{currentCnvPoints}đ)
            </div>

            <p className="text-xs text-slate-600 font-medium">
              Lưu ý: Mỗi thí sinh chỉ có duy nhất 1 cơ hội trả lời Chướng Ngại Vật trong toàn bộ vòng này. Nếu đoán sai sẽ mất quyền!
            </p>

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

            <div>
              <label className="text-xs font-black text-slate-800 block mb-1">
                Dự đoán Từ khóa Chướng Ngại Vật:
              </label>
              <input
                type="text"
                autoFocus
                value={obstacleGuessInput}
                onChange={(e) => setObstacleGuessInput(e.target.value)}
                placeholder="Nhập từ khóa bí mật..."
                className="w-full px-4 py-2.5 rounded-xl border-2 border-black text-sm font-black uppercase focus:outline-none focus:ring-2 focus:ring-black"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowObstacleModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={!obstacleGuessInput.trim()}
                className="px-5 py-2 rounded-xl text-xs font-black bg-red-500 hover:bg-red-600 text-white border-2 border-black shadow-[2px_2px_0px_#000] disabled:opacity-50"
              >
                Xác nhận trả lời (+{currentCnvPoints}đ)
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
