"use client";

import React, { useState } from "react";
import { useGameStore } from "@/features/game/stores/useGameStore";
import { HelpCircle, Key, Eye, CheckCircle, ArrowRight, Trophy, Bell } from "lucide-react";
import { sound } from "@/lib/sound";
import { cn } from "@/lib/utils";

export const VuotCNVRoundView: React.FC = () => {
  const cnv = useGameStore((s) => s.cnv);
  const activeCnvRowIndex = useGameStore((s) => s.activeCnvRowIndex);
  const isCnvSolved = useGameStore((s) => s.isCnvSolved);
  const cnvWinnerPlayerId = useGameStore((s) => s.cnvWinnerPlayerId);
  const players = useGameStore((s) => s.players);
  const activePlayerIndex = useGameStore((s) => s.activePlayerIndex);

  const revealCnvRow = useGameStore((s) => s.revealCnvRow);
  const answerCnvRow = useGameStore((s) => s.answerCnvRow);
  const solveCnvObstacle = useGameStore((s) => s.solveCnvObstacle);
  const setRound = useGameStore((s) => s.setRound);

  const [rowAnswerInput, setRowAnswerInput] = useState("");
  const [obstacleGuessInput, setObstacleGuessInput] = useState("");
  const [showObstacleModal, setShowObstacleModal] = useState(false);
  const [guessingPlayerId, setGuessingPlayerId] = useState(players[0]?.id);

  const currentRow = cnv.rows[activeCnvRowIndex];
  const winnerPlayer = players.find((p) => p.id === cnvWinnerPlayerId);

  const handleRowAnswerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rowAnswerInput.trim() || !currentRow) return;

    const isMatch =
      rowAnswerInput.trim().toUpperCase() === currentRow.answer.trim().toUpperCase();

    answerCnvRow(rowAnswerInput, isMatch);
    setRowAnswerInput("");
  };

  const handleObstacleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!obstacleGuessInput.trim()) return;

    solveCnvObstacle(guessingPlayerId, obstacleGuessInput);
    setShowObstacleModal(false);
    setObstacleGuessInput("");
  };

  return (
    <div className="w-full bg-white rounded-3xl p-6 border border-sky-200/80 shadow-lg flex flex-col gap-6">
      {/* Round Header & Obstacle Bell Button */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <Key className="w-5 h-5 text-amber-500" /> VƯỢT CHƯỚNG NGẠI VẬT
          </h3>
          <p className="text-xs text-slate-500">
            Giải mã 4 hàng ngang và ghép mảnh hình ảnh để tìm ra từ khóa bí mật.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {!isCnvSolved ? (
            <button
              onClick={() => {
                sound.playBuzzer();
                setShowObstacleModal(true);
              }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-red-500 to-amber-500 text-white font-bold text-xs shadow-md hover:scale-105 transition-all"
            >
              <Bell className="w-4 h-4 animate-bounce" /> Bấm chuông giải Chướng Ngại Vật (+60đ)
            </button>
          ) : (
            <button
              onClick={() => setRound("TANG_TOC")}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-500 text-white font-bold text-xs shadow-md hover:bg-sky-600 transition-all"
            >
              Tiến vào Vòng Tăng Tốc <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Main Grid: Left is 4 Rows, Right is 4-Piece Image Puzzle */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: 4 Rows (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            Các hàng ngang gợi ý:
          </span>

          {cnv.rows.map((row, idx) => {
            const isSelected = activeCnvRowIndex === idx;
            return (
              <div
                key={row.rowNumber}
                onClick={() => {
                  sound.playClick();
                  revealCnvRow(idx);
                }}
                className={cn(
                  "p-4 rounded-2xl border transition-all cursor-pointer flex flex-col gap-2",
                  isSelected
                    ? "bg-sky-50/80 border-sky-400 shadow-md ring-2 ring-sky-300"
                    : "bg-slate-50 border-slate-200 hover:border-sky-300"
                )}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-sky-500 text-white font-black text-xs flex items-center justify-center">
                      {row.rowNumber}
                    </span>
                    <span className="text-xs font-bold text-slate-800">
                      Hàng ngang số {row.rowNumber} ({row.answer.replace(/\s+/g, "").length} chữ cái)
                    </span>
                  </div>
                  {row.isRevealed && (
                    <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 flex items-center gap-1">
                      <CheckCircle className="w-3.5 h-3.5" /> {row.answer}
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-600 pl-8">{row.question}</p>
              </div>
            );
          })}

          {/* Current Row Answer Form */}
          {currentRow && !currentRow.isRevealed && (
            <form
              onSubmit={handleRowAnswerSubmit}
              className="mt-2 p-4 rounded-2xl bg-sky-50 border border-sky-200 flex flex-col gap-3"
            >
              <div className="text-xs font-bold text-sky-900">
                Nhập đáp án cho Hàng ngang số {currentRow.rowNumber}:
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={rowAnswerInput}
                  onChange={(e) => setRowAnswerInput(e.target.value)}
                  placeholder={`Gợi ý: ${currentRow.answer.replace(/\s+/g, "").length} chữ cái...`}
                  className="flex-1 px-4 py-2 rounded-xl border border-sky-300 text-xs font-bold uppercase focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-sky-500 hover:bg-sky-600 text-white rounded-xl font-bold text-xs shadow"
                >
                  Kiểm tra
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Right: 4-Piece Hidden Image Puzzle (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
            <span>Mảnh ghép hình ảnh gợi ý</span>
            <span className="text-sky-600">
              Mở {cnv.revealedPieces.filter(Boolean).length}/4 mảnh
            </span>
          </span>

          <div className="relative aspect-square w-full rounded-2xl overflow-hidden border-2 border-slate-200 shadow-inner grid grid-cols-2 grid-rows-2 gap-1 bg-slate-800 p-1">
            {cnv.imagePieces.map((imgUrl, idx) => {
              const isRevealed = cnv.revealedPieces[idx] || isCnvSolved;
              return (
                <div
                  key={idx}
                  className="relative w-full h-full rounded-xl overflow-hidden bg-slate-700 flex items-center justify-center transition-all duration-500"
                >
                  {isRevealed ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={imgUrl}
                      alt={`Mảnh ghép ${idx + 1}`}
                      className="w-full h-full object-cover transition-opacity duration-700 animate-fadeIn"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-slate-400">
                      <HelpCircle className="w-8 h-8 opacity-40 mb-1" />
                      <span className="text-[11px] font-bold">Mảnh #{idx + 1}</span>
                    </div>
                  )}
                </div>
              );
            })}

            {/* If Solved: Golden Overlay */}
            {isCnvSolved && (
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex flex-col items-center justify-end p-4 text-center z-10">
                <Trophy className="w-10 h-10 text-amber-400 mb-1 drop-shadow" />
                <div className="text-xs text-amber-300 font-bold uppercase tracking-wider">
                  Chướng Ngại Vật:
                </div>
                <div className="text-lg font-black text-white tracking-widest">
                  {cnv.mainKeyword}
                </div>
                {winnerPlayer && (
                  <div className="text-xs text-emerald-300 font-semibold mt-1">
                    Giải mã bởi: {winnerPlayer.name} (+60đ)
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Obstacle Guess Modal */}
      {showObstacleModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-sky-100 flex flex-col gap-4 animate-scaleUp">
            <div className="flex items-center gap-2 text-red-600 font-bold text-sm uppercase">
              <Bell className="w-5 h-5" /> Chuông giành quyền giải Chướng Ngại Vật
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Thí sinh bấm chuông:
              </label>
              <select
                value={guessingPlayerId}
                onChange={(e) => setGuessingPlayerId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800"
              >
                {players.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.score} điểm)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Dự đoán Từ khóa Chướng Ngại Vật:
              </label>
              <input
                type="text"
                autoFocus
                value={obstacleGuessInput}
                onChange={(e) => setObstacleGuessInput(e.target.value)}
                placeholder="Nhập từ khóa bí mật..."
                className="w-full px-4 py-2.5 rounded-xl border border-sky-300 text-sm font-bold uppercase focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowObstacleModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleObstacleSubmit}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-red-500 hover:bg-red-600 text-white shadow"
              >
                Xác nhận trả lời
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

