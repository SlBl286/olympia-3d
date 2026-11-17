"use client";

import React, { useState, useEffect } from "react";
import { useGameStore } from "@/features/game/stores/useGameStore";
import { Flag, Star, Bell, Clock, Play, ArrowRight, Award, AlertTriangle, CheckCircle2 } from "lucide-react";
import { sound } from "@/lib/sound";
import { cn } from "@/lib/utils";

export const VeDichRoundView: React.FC = () => {
  const currentRound = useGameStore((s) => s.currentRound);
  const questions = useGameStore((s) => s.questions);
  const currentQuestionIndex = useGameStore((s) => s.currentQuestionIndex);
  const timeRemaining = useGameStore((s) => s.timeRemaining);
  const isTimerRunning = useGameStore((s) => s.isTimerRunning);
  const selectedOption = useGameStore((s) => s.selectedOption);
  const isAnswerSubmitted = useGameStore((s) => s.isAnswerSubmitted);
  const isCurrentAnswerCorrect = useGameStore((s) => s.isCurrentAnswerCorrect);
  const activePlayerIndex = useGameStore((s) => s.activePlayerIndex);
  const players = useGameStore((s) => s.players);
  const isStarOfHopeActive = useGameStore((s) => s.isStarOfHopeActive);
  const buzzerStealPlayerId = useGameStore((s) => s.buzzerStealPlayerId);

  const startTimer = useGameStore((s) => s.startTimer);
  const tickTimer = useGameStore((s) => s.tickTimer);
  const submitAnswer = useGameStore((s) => s.submitAnswer);
  const nextQuestion = useGameStore((s) => s.nextQuestion);
  const toggleStarOfHope = useGameStore((s) => s.toggleStarOfHope);
  const triggerBuzzerSteal = useGameStore((s) => s.triggerBuzzerSteal);
  const setRound = useGameStore((s) => s.setRound);

  const roundQuestions = questions.filter((q) => q.round === currentRound);
  const currentQ = roundQuestions[currentQuestionIndex];
  const activePlayer = players[activePlayerIndex];
  const buzzerStealPlayer = players.find((p) => p.id === buzzerStealPlayerId);

  // Timer interval hook
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isTimerRunning) {
      interval = setInterval(() => {
        tickTimer();
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTimerRunning, tickTimer]);

  if (!currentQ) {
    return (
      <div className="p-8 text-center bg-white rounded-3xl border border-sky-100 shadow-xl flex flex-col items-center">
        <Award className="w-16 h-16 text-amber-500 mb-3 animate-bounce" />
        <h3 className="text-xl font-black text-slate-900 mb-2">
          ĐÃ HOÀN THÀNH 4 VÒNG THI OLYMPIA!
        </h3>
        <p className="text-sm text-slate-600 max-w-md mb-6">
          Các nhà leo núi đã xuất sắc chinh phục đỉnh núi tri thức. Hãy cùng tiến vào Lễ Vinh Danh và trao Vòng Nguyệt Quế 3D!
        </p>
        <button
          onClick={() => setRound("FINISHED")}
          className="px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 text-white font-black text-sm shadow-xl shadow-amber-500/30 hover:scale-105 transition-all"
        >
          🏆 Tiến vào Bục Vinh Danh 3D
        </button>
      </div>
    );
  }

  return (
    <div className="w-full bg-white rounded-3xl p-6 border border-sky-200/80 shadow-lg flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <Flag className="w-5 h-5 text-amber-500" /> VÒNG VỀ ĐÍCH - GÓI CÂU HỎI {currentQ.points} ĐIỂM
          </h3>
          <p className="text-xs text-slate-500">
            Lượt thi của: <span className="font-bold text-sky-700">{activePlayer?.name}</span> ({activePlayer?.score} điểm)
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3">
          {/* Star of Hope Toggle Button */}
          <button
            onClick={toggleStarOfHope}
            disabled={isAnswerSubmitted}
            className={cn(
              "flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black transition-all border",
              isStarOfHopeActive
                ? "bg-gradient-to-r from-amber-400 to-yellow-300 text-amber-950 border-amber-300 shadow-md shadow-amber-400/30 scale-105 animate-pulse"
                : "bg-slate-50 text-slate-600 border-slate-200 hover:border-amber-300"
            )}
          >
            <Star className={cn("w-4 h-4", isStarOfHopeActive ? "fill-amber-500 text-amber-700" : "text-slate-400")} />
            {isStarOfHopeActive ? "Đang bật Ngôi Sao Hy Vọng (x2)" : "Bật Ngôi Sao Hy Vọng"}
          </button>

          {/* Timer Display */}
          <div className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 font-black text-sm">
            <Clock className="w-4 h-4 text-sky-600" />
            <span>{timeRemaining}s</span>
          </div>

          {!isTimerRunning && !isAnswerSubmitted && (
            <button
              onClick={() => {
                sound.playClick();
                startTimer(currentQ.timeLimit || 20);
              }}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 text-white font-bold text-xs shadow hover:bg-emerald-600"
            >
              <Play className="w-4 h-4" /> Bắt đầu đếm giờ
            </button>
          )}

          {isAnswerSubmitted && (
            <button
              onClick={nextQuestion}
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-sky-500 text-white font-bold text-xs shadow hover:bg-sky-600"
            >
              Câu tiếp theo <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Main Question */}
      <div className="bg-gradient-to-r from-amber-50/70 via-white to-sky-50/50 p-6 rounded-2xl border border-amber-200/60 relative">
        {isStarOfHopeActive && (
          <div className="absolute top-3 right-3 flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-400 text-amber-950 font-black text-[11px] shadow">
            <Star className="w-3.5 h-3.5 fill-amber-950" /> NGÔI SAO HY VỌNG (+{currentQ.points * 2}đ / -{currentQ.points}đ)
          </div>
        )}
        <span className="text-xs font-bold text-amber-700 uppercase tracking-wider block mb-1">
          Lĩnh vực: {currentQ.category} • Thời gian: {currentQ.timeLimit}s
        </span>
        <h3 className="text-lg md:text-xl font-bold text-slate-900 leading-relaxed">
          {currentQ.prompt}
        </h3>
      </div>

      {/* Answer Options Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {currentQ.options?.map((option, idx) => {
          const letter = String.fromCharCode(65 + idx);
          const isSelected = selectedOption === option;
          const isCorrectAnswer =
            option.trim().toLowerCase() === currentQ.correctAnswer.trim().toLowerCase();

          let btnStyle = "bg-slate-50 border-slate-200 hover:bg-amber-50/80 hover:border-amber-300 text-slate-800";

          if (isAnswerSubmitted) {
            if (isCorrectAnswer) {
              btnStyle = "bg-emerald-50 border-emerald-400 text-emerald-900 ring-2 ring-emerald-400";
            } else if (isSelected && !isCurrentAnswerCorrect) {
              btnStyle = "bg-red-50 border-red-400 text-red-900 ring-2 ring-red-400";
            } else {
              btnStyle = "opacity-50 bg-slate-50 border-slate-200";
            }
          }

          return (
            <button
              key={idx}
              disabled={isAnswerSubmitted}
              onClick={() => submitAnswer(option)}
              className={cn(
                "flex items-center gap-3.5 p-4 rounded-2xl border text-left transition-all font-semibold text-sm shadow-sm",
                btnStyle
              )}
            >
              <div
                className={cn(
                  "w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs shrink-0",
                  isSelected
                    ? "bg-amber-500 text-white"
                    : "bg-white text-slate-600 border border-slate-200"
                )}
              >
                {letter}
              </div>
              <span className="flex-1">{option}</span>
            </button>
          );
        })}
      </div>

      {/* Buzzer Steal Section if Wrong */}
      {isAnswerSubmitted && !isCurrentAnswerCorrect && (
        <div className="p-4 rounded-2xl bg-red-50/90 border border-red-200 flex flex-col gap-3">
          <div className="flex items-center gap-2 text-red-800 text-xs font-bold uppercase">
            <AlertTriangle className="w-4 h-4 text-red-600" />
            Cơ hội bấm chuông cướp điểm cho 3 thí sinh còn lại (5 giây):
          </div>

          <div className="grid grid-cols-3 gap-2">
            {players
              .filter((p) => p.id !== activePlayer.id)
              .map((p) => (
                <button
                  key={p.id}
                  onClick={() => triggerBuzzerSteal(p.id)}
                  className="flex items-center justify-center gap-2 p-2.5 rounded-xl bg-white border border-red-300 text-xs font-bold text-red-700 hover:bg-red-100 shadow-sm"
                >
                  <Bell className="w-3.5 h-3.5" /> {p.name}
                </button>
              ))}
          </div>

          {buzzerStealPlayer && (
            <div className="text-xs text-red-900 font-semibold bg-red-100/70 p-2 rounded-lg">
              🔔 Thí sinh <span className="font-bold">{buzzerStealPlayer.name}</span> đã giành quyền bấm chuông trả lời!
            </div>
          )}
        </div>
      )}

      {/* Explanation Banner */}
      {isAnswerSubmitted && (
        <div className="p-4 rounded-2xl bg-amber-50/90 border border-amber-200 text-amber-950 flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed">
            <span className="font-bold">Đáp án đúng: {currentQ.correctAnswer}.</span>{" "}
            {currentQ.explanation}
          </div>
        </div>
      )}
    </div>
  );
};

