"use client";

import React, { useEffect } from "react";
import { useGameStore } from "@/features/game/stores/useGameStore";
import { Play, RotateCcw, ArrowRight, CheckCircle2, XCircle, Clock, Lightbulb } from "lucide-react";
import { sound } from "@/lib/sound";
import { cn } from "@/lib/utils";

export const KhoiDongRoundView: React.FC = () => {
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

  const startTimer = useGameStore((s) => s.startTimer);
  const tickTimer = useGameStore((s) => s.tickTimer);
  const submitAnswer = useGameStore((s) => s.submitAnswer);
  const nextQuestion = useGameStore((s) => s.nextQuestion);

  const roundQuestions = questions.filter((q) => q.round === currentRound);
  const currentQ = roundQuestions[currentQuestionIndex];
  const activePlayer = players[activePlayerIndex];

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
      <div className="p-8 text-center bg-white rounded-2xl border border-sky-100">
        <p className="text-slate-600 font-semibold">Đã hoàn thành vòng Khởi Động!</p>
        <button
          onClick={() => nextQuestion()}
          className="mt-4 px-5 py-2.5 rounded-xl bg-sky-500 text-white font-bold text-sm shadow-md"
        >
          Tiến vào Vượt Chướng Ngại Vật <ArrowRight className="w-4 h-4 inline ml-1" />
        </button>
      </div>
    );
  }

  return (
    <div className="w-full bg-white rounded-3xl p-6 border border-sky-200/80 shadow-lg flex flex-col gap-5">
      {/* Question Header & Active Contestant */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 font-black flex items-center justify-center text-sm">
            Q{currentQuestionIndex + 1}/{roundQuestions.length}
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Thí sinh trả lời:
            </div>
            <div className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
              <span>{activePlayer?.avatar}</span>
              <span className="text-sky-700">{activePlayer?.name}</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 font-bold">
                {currentQ.category}
              </span>
            </div>
          </div>
        </div>

        {/* Timer & Controls */}
        <div className="flex items-center gap-3">
          <div
            className={cn(
              "flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-black text-sm border transition-colors",
              isTimerRunning && timeRemaining <= 3
                ? "bg-red-50 text-red-600 border-red-300 animate-pulse"
                : "bg-slate-50 text-slate-800 border-slate-200"
            )}
          >
            <Clock className="w-4 h-4 text-sky-600" />
            <span>{timeRemaining} giây</span>
          </div>

          {!isTimerRunning && !isAnswerSubmitted && (
            <button
              onClick={() => {
                sound.playClick();
                startTimer(currentQ.timeLimit || 10);
              }}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs shadow-md transition-all"
            >
              <Play className="w-4 h-4" /> Bắt đầu đếm giờ
            </button>
          )}

          {isAnswerSubmitted && (
            <button
              onClick={nextQuestion}
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-xs shadow-md transition-all"
            >
              Câu tiếp theo <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Main Question Text */}
      <div className="bg-gradient-to-r from-sky-50/70 via-white to-amber-50/50 p-6 rounded-2xl border border-sky-100">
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

          let btnStyle = "bg-slate-50 border-slate-200 hover:bg-sky-50/80 hover:border-sky-300 text-slate-800";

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
                    ? "bg-sky-500 text-white"
                    : "bg-white text-slate-600 border border-slate-200"
                )}
              >
                {letter}
              </div>
              <span className="flex-1">{option}</span>
              {isAnswerSubmitted && isCorrectAnswer && (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              )}
              {isAnswerSubmitted && isSelected && !isCurrentAnswerCorrect && (
                <XCircle className="w-5 h-5 text-red-600 shrink-0" />
              )}
            </button>
          );
        })}
      </div>

      {/* Explanation & Result Banner */}
      {isAnswerSubmitted && (
        <div
          className={cn(
            "p-4 rounded-2xl border flex items-start gap-3",
            isCurrentAnswerCorrect
              ? "bg-emerald-50/90 border-emerald-200 text-emerald-950"
              : "bg-amber-50/90 border-amber-200 text-amber-950"
          )}
        >
          <Lightbulb
            className={cn(
              "w-5 h-5 shrink-0 mt-0.5",
              isCurrentAnswerCorrect ? "text-emerald-600" : "text-amber-600"
            )}
          />
          <div className="text-xs leading-relaxed">
            <span className="font-bold">
              {isCurrentAnswerCorrect ? "Chính xác! (+10 điểm)" : "Chưa chính xác!"}
            </span>{" "}
            {currentQ.explanation || `Đáp án đúng là: ${currentQ.correctAnswer}`}
          </div>
        </div>
      )}
    </div>
  );
};

