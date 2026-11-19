"use client";

import React, { useState } from "react";
import { useGameStore } from "@/features/game/stores/useGameStore";
import { HelpCircle, Key, Eye, CheckCircle, ArrowRight, Trophy, Bell, AlertCircle, Sparkles, Check, X } from "lucide-react";
import { sound } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { FALLBACK_IMAGE_URL } from "@/lib/unsplash";
import { AvatarDisplay } from "@/features/rooms/components/AvatarDisplay";

export const VuotCNVRoundView: React.FC = () => {
  const cnv = useGameStore((s) => s.cnv);
  const activeCnvRowIndex = useGameStore((s) => s.activeCnvRowIndex);
  const isCnvSolved = useGameStore((s) => s.isCnvSolved);
  const cnvWinnerPlayerId = useGameStore((s) => s.cnvWinnerPlayerId);
  const cnvGuessedPlayerIds = useGameStore((s) => s.cnvGuessedPlayerIds || []);
  const players = useGameStore((s) => s.players);

  const revealCnvRow = useGameStore((s) => s.revealCnvRow);
  const revealCnvPiece = useGameStore((s) => s.revealCnvPiece);
  const solveCnvObstacle = useGameStore((s) => s.solveCnvObstacle);
  const updatePlayerScore = useGameStore((s) => s.updatePlayerScore);
  const setRound = useGameStore((s) => s.setRound);

  // All 4 Players simultaneous row answering state
  const [playerRowAnswers, setPlayerRowAnswers] = useState<Record<string, string>>({});
  const [rowGradingResult, setRowGradingResult] = useState<{
    correctPlayerIds: string[];
    submitted: boolean;
  } | null>(null);

  // CNV Obstacle Guessing Modal State
  const [obstacleGuessInput, setObstacleGuessInput] = useState("");
  const [showObstacleModal, setShowObstacleModal] = useState(false);
  const [guessingPlayerId, setGuessingPlayerId] = useState(() => {
    const available = players.find((p) => !cnvGuessedPlayerIds.includes(p.id));
    return available ? available.id : players[0]?.id;
  });

  const currentRow = cnv.rows[activeCnvRowIndex];
  const winnerPlayer = players.find((p) => p.id === cnvWinnerPlayerId);

  // Calculate current point reward according to revealed pieces count
  const piecesCount = cnv.piecesCount || 5;
  const revealedCount = (cnv.revealedPieces || []).slice(0, piecesCount).filter(Boolean).length;
  const getCnvPoints = () => {
    if (revealedCount === 0) return 80;
    if (revealedCount === 1) return 60;
    if (revealedCount === 2) return 50;
    if (revealedCount === 3) return 40;
    if (revealedCount === 4) return 30;
    return 20;
  };
  const currentCnvPoints = getCnvPoints();

  // Handle all players simultaneous submit for current row
  const handleGradeAllPlayersRow = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentRow) return;

    const targetAnswer = currentRow.answer.trim().toUpperCase().replace(/\s+/g, "");
    const correctIds: string[] = [];

    players.forEach((p) => {
      const playerAns = (playerRowAnswers[p.id] || "").trim().toUpperCase().replace(/\s+/g, "");
      if (playerAns === targetAnswer && targetAnswer.length > 0) {
        correctIds.push(p.id);
        updatePlayerScore(p.id, 10);
      }
    });

    if (correctIds.length > 0) {
      sound.playCorrect();
    } else {
      sound.playWrong();
    }

    revealCnvRow(activeCnvRowIndex);
    setRowGradingResult({
      correctPlayerIds: correctIds,
      submitted: true,
    });
  };

  // Switch to another row
  const handleSelectRow = (idx: number) => {
    sound.playClick();
    revealCnvRow(idx);
    setPlayerRowAnswers({});
    setRowGradingResult(null);
  };

  // Submit obstacle guess
  const handleObstacleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!obstacleGuessInput.trim()) return;

    solveCnvObstacle(guessingPlayerId, obstacleGuessInput);
    setShowObstacleModal(false);
    setObstacleGuessInput("");
  };

  // Eligible players who haven't guessed CNV yet
  const eligiblePlayers = players.filter((p) => !cnvGuessedPlayerIds.includes(p.id));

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
          {!isCnvSolved ? (
            <button
              disabled={eligiblePlayers.length === 0}
              onClick={() => {
                sound.playBuzzer();
                if (eligiblePlayers.length > 0) {
                  setGuessingPlayerId(eligiblePlayers[0].id);
                }
                setShowObstacleModal(true);
              }}
              className={cn(
                "flex items-center gap-2 px-4 py-2.5 rounded-xl font-black text-xs border-2 border-black shadow-[3px_3px_0px_#000] transition-all",
                eligiblePlayers.length > 0
                  ? "bg-gradient-to-r from-red-500 to-amber-500 text-white hover:scale-105 active:translate-y-0.5"
                  : "bg-slate-200 text-slate-400 opacity-60 cursor-not-allowed"
              )}
            >
              <Bell className="w-4 h-4 animate-bounce" />
              <span>Bấm chuông giải CNV (+{currentCnvPoints}đ)</span>
            </button>
          ) : (
            <button
              onClick={() => setRound("TANG_TOC")}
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
            <Trophy className="w-6 h-6 text-black" />
            <div>
              CHÚC MỪNG {winnerPlayer.name} ({winnerPlayer.avatar}) ĐÃ GIẢI THÀNH CÔNG CHƯỚNG NGẠI VẬT!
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

      {/* Main Grid: Left is Rows & Simultaneous Answering, Right is 1 Big Master Image */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: 4 Rows & 4-Player Answering Deck (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          <span className="text-[11px] font-black uppercase text-slate-500 tracking-wider">
            Các hàng ngang gợi ý:
          </span>

          {cnv.rows.map((row, idx) => {
            const isSelected = activeCnvRowIndex === idx;
            return (
              <div
                key={row.rowNumber}
                onClick={() => handleSelectRow(idx)}
                className={cn(
                  "p-3.5 rounded-2xl border-2 border-black transition-all cursor-pointer flex flex-col gap-1.5 shadow-[2px_2px_0px_#000]",
                  isSelected
                    ? "bg-[#FFD54F] ring-2 ring-black scale-[1.01]"
                    : "bg-white hover:bg-slate-50"
                )}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-black text-white font-black text-xs flex items-center justify-center">
                      {row.rowNumber}
                    </span>
                    <span className="text-xs font-black text-slate-900">
                      Hàng ngang số {row.rowNumber} ({row.answer.replace(/\s+/g, "").length} chữ cái)
                    </span>
                  </div>
                  {row.isRevealed && (
                    <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-[#C7F284] text-black border border-black flex items-center gap-1">
                      <CheckCircle className="w-3.5 h-3.5" /> {row.answer}
                    </span>
                  )}
                </div>

                <p className="text-xs font-medium text-slate-800 pl-8">{row.question}</p>
              </div>
            );
          })}

          {/* Current Row: Simultaneous Answering for all 4 Players */}
          {currentRow && (
            <div className="mt-2 p-5 rounded-2xl bg-slate-50 border-2 border-black flex flex-col gap-4 shadow-[3px_3px_0px_#000]">
              <div className="flex items-center justify-between border-b border-black/20 pb-2">
                <span className="text-xs font-black uppercase text-slate-800">
                  ⚡ Tất cả 4 thí sinh cùng nhập câu trả lời (Hàng {currentRow.rowNumber}):
                </span>
                <span className="text-[11px] font-mono font-bold text-sky-700 bg-sky-100 px-2 py-0.5 rounded border border-sky-300">
                  {currentRow.answer.replace(/\s+/g, "").length} chữ cái
                </span>
              </div>

              {/* 4 Contestant Inputs Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {players.map((p) => {
                  const isCorrect =
                    rowGradingResult?.submitted &&
                    rowGradingResult.correctPlayerIds.includes(p.id);
                  const isWrong =
                    rowGradingResult?.submitted &&
                    !rowGradingResult.correctPlayerIds.includes(p.id);

                  return (
                    <div
                      key={p.id}
                      className={cn(
                        "p-3 rounded-xl border-2 border-black bg-white flex flex-col gap-1.5 shadow-[1px_1px_0px_#000]",
                        isCorrect && "bg-[#C7F284]/40 border-black",
                        isWrong && "bg-rose-50 border-rose-300 opacity-90"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                          <AvatarDisplay avatar={p.avatar} size="sm" className="w-5 h-5 text-xs" />
                          <span>{p.name}</span>
                        </span>
                        {isCorrect && (
                          <span className="text-[10px] font-black text-emerald-700 flex items-center gap-0.5">
                            <Check className="w-3 h-3 stroke-[3]" /> Đúng (+10đ)
                          </span>
                        )}
                        {isWrong && (
                          <span className="text-[10px] font-black text-rose-600 flex items-center gap-0.5">
                            <X className="w-3 h-3 stroke-[3]" /> Sai
                          </span>
                        )}
                      </div>

                      <input
                        type="text"
                        value={playerRowAnswers[p.id] || ""}
                        onChange={(e) =>
                          setPlayerRowAnswers((prev) => ({
                            ...prev,
                            [p.id]: e.target.value,
                          }))
                        }
                        placeholder={`Câu trả lời của ${p.name}...`}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold uppercase focus:outline-none focus:ring-2 focus:ring-black"
                      />
                    </div>
                  );
                })}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => {
                    // Quick autofill correct answer for testing / demo
                    const correctMap: Record<string, string> = {};
                    players.forEach((p) => {
                      correctMap[p.id] = currentRow.answer;
                    });
                    setPlayerRowAnswers(correctMap);
                  }}
                  className="text-[11px] font-bold text-slate-500 hover:text-black hover:underline"
                >
                  ⚡ Điền nhanh đáp án đúng cho cả 4
                </button>

                <button
                  type="button"
                  onClick={handleGradeAllPlayersRow}
                  className="px-5 py-2 rounded-xl bg-black hover:bg-slate-800 text-[#C7F284] font-black text-xs shadow-[2px_2px_0px_#000] active:translate-y-0.5"
                >
                  Chấm điểm cả 4 thí sinh & Mở mảnh ghép
                </button>
              </div>

              {rowGradingResult?.submitted && (
                <div className="p-3 rounded-xl bg-[#C7F284]/60 border border-black text-xs font-bold text-black flex items-center justify-between">
                  <span>
                    Đáp án đúng: <strong>{currentRow.answer}</strong> ({rowGradingResult.correctPlayerIds.length}/4 thí sinh đúng)
                  </span>
                  <span className="font-mono text-emerald-900">+10đ cho mỗi người đúng</span>
                </div>
              )}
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

                  {/* Classic 5-Piece Olympia Layout (4 corners + 1 center) */}
                  {isClassic5 ? (
                    <div className="absolute inset-0 z-10 pointer-events-auto">
                      {/* Quadrant 0: Top-Left (Row 1) */}
                      <div className="absolute top-0 left-0 w-1/2 h-1/2 p-1">
                        <div
                          onClick={() => revealCnvPiece(0)}
                          className={cn(
                            "w-full h-full rounded-xl flex flex-col items-center justify-center cursor-pointer transition-all duration-700 shadow-md border-2",
                            cnv.revealedPieces[0] || isCnvSolved
                              ? "opacity-0 pointer-events-none scale-95"
                              : "bg-slate-900/95 border-amber-400 text-white backdrop-blur-sm"
                          )}
                          title="Click để lật mở / đóng mảnh #1"
                        >
                          <HelpCircle className="w-5 h-5 text-amber-400 mb-1" />
                          <span className="text-[11px] font-black text-amber-300">#1 (Hàng 1)</span>
                        </div>
                      </div>

                      {/* Quadrant 1: Top-Right (Row 2) */}
                      <div className="absolute top-0 right-0 w-1/2 h-1/2 p-1">
                        <div
                          onClick={() => revealCnvPiece(1)}
                          className={cn(
                            "w-full h-full rounded-xl flex flex-col items-center justify-center cursor-pointer transition-all duration-700 shadow-md border-2",
                            cnv.revealedPieces[1] || isCnvSolved
                              ? "opacity-0 pointer-events-none scale-95"
                              : "bg-slate-900/95 border-amber-400 text-white backdrop-blur-sm"
                          )}
                          title="Click để lật mở / đóng mảnh #2"
                        >
                          <HelpCircle className="w-5 h-5 text-amber-400 mb-1" />
                          <span className="text-[11px] font-black text-amber-300">#2 (Hàng 2)</span>
                        </div>
                      </div>

                      {/* Quadrant 2: Bottom-Left (Row 3) */}
                      <div className="absolute bottom-0 left-0 w-1/2 h-1/2 p-1">
                        <div
                          onClick={() => revealCnvPiece(2)}
                          className={cn(
                            "w-full h-full rounded-xl flex flex-col items-center justify-center cursor-pointer transition-all duration-700 shadow-md border-2",
                            cnv.revealedPieces[2] || isCnvSolved
                              ? "opacity-0 pointer-events-none scale-95"
                              : "bg-slate-900/95 border-amber-400 text-white backdrop-blur-sm"
                          )}
                          title="Click để lật mở / đóng mảnh #3"
                        >
                          <HelpCircle className="w-5 h-5 text-amber-400 mb-1" />
                          <span className="text-[11px] font-black text-amber-300">#3 (Hàng 3)</span>
                        </div>
                      </div>

                      {/* Quadrant 3: Bottom-Right (Row 4) */}
                      <div className="absolute bottom-0 right-0 w-1/2 h-1/2 p-1">
                        <div
                          onClick={() => revealCnvPiece(3)}
                          className={cn(
                            "w-full h-full rounded-xl flex flex-col items-center justify-center cursor-pointer transition-all duration-700 shadow-md border-2",
                            cnv.revealedPieces[3] || isCnvSolved
                              ? "opacity-0 pointer-events-none scale-95"
                              : "bg-slate-900/95 border-amber-400 text-white backdrop-blur-sm"
                          )}
                          title="Click để lật mở / đóng mảnh #4"
                        >
                          <HelpCircle className="w-5 h-5 text-amber-400 mb-1" />
                          <span className="text-[11px] font-black text-amber-300">#4 (Hàng 4)</span>
                        </div>
                      </div>

                      {/* Center Piece #5: Trung tâm (Ô số 5) */}
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2/5 h-2/5 p-1 z-20">
                        <div
                          onClick={() => revealCnvPiece(4)}
                          className={cn(
                            "w-full h-full rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all duration-700 shadow-2xl border-2",
                            cnv.revealedPieces[4] || isCnvSolved
                              ? "opacity-0 pointer-events-none scale-95"
                              : "bg-red-950/95 border-red-400 text-white backdrop-blur-md"
                          )}
                          title="Click để lật mở / đóng mảnh Trung tâm"
                        >
                          <HelpCircle className="w-6 h-6 text-red-400 mb-1" />
                          <span className="text-[10px] font-black text-red-300 uppercase">#5 Trung Tâm</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* Grid Layout for 6 to 10 Pieces */
                    <div className="absolute inset-0 z-10 grid grid-cols-3 grid-rows-2 p-1 gap-1">
                      {Array.from({ length: piecesCount }).map((_, pIdx) => (
                        <div
                          key={pIdx}
                          onClick={() => revealCnvPiece(pIdx)}
                          className={cn(
                            "rounded-xl flex flex-col items-center justify-center cursor-pointer transition-all duration-700 shadow-md border-2",
                            cnv.revealedPieces[pIdx] || isCnvSolved
                              ? "opacity-0 pointer-events-none scale-95"
                              : "bg-slate-900/95 border-amber-400 text-white"
                          )}
                          title={`Click mở mảnh #${pIdx + 1}`}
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
          <div className="bg-white rounded-3xl p-6 max-w-md w-full border-2 border-black shadow-[6px_6px_0px_#000] flex flex-col gap-4 animate-scaleUp">
            <div className="flex items-center gap-2 text-red-600 font-black text-sm uppercase">
              <Bell className="w-5 h-5 animate-bounce" /> Chuông giành quyền giải Chướng Ngại Vật (+{currentCnvPoints}đ)
            </div>

            <p className="text-xs text-slate-600 font-medium">
              Lưu ý: Mỗi thí sinh chỉ có duy nhất 1 cơ hội trả lời Chướng Ngại Vật trong toàn bộ vòng này. Nếu đoán sai sẽ mất quyền ở các lượt tiếp theo!
            </p>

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
                type="button"
                onClick={handleObstacleSubmit}
                className="px-5 py-2 rounded-xl text-xs font-black bg-red-500 hover:bg-red-600 text-white border-2 border-black shadow-[2px_2px_0px_#000]"
              >
                Xác nhận trả lời (+{currentCnvPoints}đ)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
