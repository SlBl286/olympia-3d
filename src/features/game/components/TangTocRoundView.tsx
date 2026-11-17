"use client";

import React, { useState, useEffect } from "react";
import { useGameStore } from "@/features/game/stores/useGameStore";
import { Gauge, Clock, Play, ArrowRight, Zap, CheckCircle2, Award } from "lucide-react";
import { sound } from "@/lib/sound";
import { cn } from "@/lib/utils";

export const TangTocRoundView: React.FC = () => {
  const currentRound = useGameStore((s) => s.currentRound);
  const questions = useGameStore((s) => s.questions);
  const currentQuestionIndex = useGameStore((s) => s.currentQuestionIndex);
  const timeRemaining = useGameStore((s) => s.timeRemaining);
  const isTimerRunning = useGameStore((s) => s.isTimerRunning);
  const players = useGameStore((s) => s.players);
  const startTimer = useGameStore((s) => s.startTimer);
  const tickTimer = useGameStore((s) => s.tickTimer);
  const nextQuestion = useGameStore((s) => s.nextQuestion);
  const updatePlayerScore = useGameStore((s) => s.updatePlayerScore);

  const roundQuestions = questions.filter((q) => q.round === currentRound);
  const currentQ = roundQuestions[currentQuestionIndex];

  const [recordedResponses, setRecordedResponses] = useState<
    {
      playerId: string;
      answer: string;
      responseTime: number;
      isCorrect: boolean;
      points: number;
    }[]
  >([]);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [isEvaluated, setIsEvaluated] = useState(false);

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

  const handleStartTimer = () => {
    sound.playClick();
    setIsEvaluated(false);
    setRecordedResponses([]);
    setSelectedAnswers({});
    startTimer(30);
  };

  const handlePlayerAnswer = (playerId: string, answer: string) => {
    sound.playClick();
    setSelectedAnswers((prev) => ({ ...prev, [playerId]: answer }));
  };

  const handleEvaluate = () => {
    if (!currentQ) return;
    sound.playTransition();

    // Assign mock realistic response times
    const speeds = [3.2, 5.8, 9.4, 14.1];
    const pointLevels = [40, 30, 20, 10];
    let correctCount = 0;

    const results = players.map((p, idx) => {
      const ans = selectedAnswers[p.id] || currentQ.options?.[idx % (currentQ.options?.length || 1)] || "";
      const isCorrect = ans.trim().toLowerCase() === currentQ.correctAnswer.trim().toLowerCase();
      let pts = 0;
      if (isCorrect && correctCount < pointLevels.length) {
        pts = pointLevels[correctCount];
        correctCount++;
        updatePlayerScore(p.id, pts);
      }
      return {
        playerId: p.id,
        answer: ans,
        responseTime: speeds[idx],
        isCorrect,
        points: pts,
      };
    });

    results.sort((a, b) => b.points - a.points);
    setRecordedResponses(results);
    setIsEvaluated(true);
    sound.playCorrect();
  };

  if (!currentQ) {
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-sky-100">
        <p className="text-slate-600 font-semibold">Đã hoàn thành vòng Tăng Tốc!</p>
        <button
          onClick={() => nextQuestion()}
          className="mt-4 px-5 py-2.5 rounded-xl bg-sky-500 text-white font-bold text-sm shadow-md"
        >
          Tiến vào Vòng Về Đích <ArrowRight className="w-4 h-4 inline ml-1" />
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
            <Gauge className="w-5 h-5 text-indigo-500" /> VÒNG TĂNG TỐC - CÂU {currentQuestionIndex + 1}/{roundQuestions.length}
          </h3>
          <p className="text-xs text-slate-500">
            Cơ cấu điểm số: 40đ (nhanh nhất) • 30đ (thứ nhì) • 20đ (thứ ba) • 10đ (thứ tư)
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 font-black text-sm">
            <Clock className="w-4 h-4 text-sky-600" />
            <span>{timeRemaining}s / 30s</span>
          </div>

          {!isTimerRunning && !isEvaluated && (
            <button
              onClick={handleStartTimer}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 text-white font-bold text-xs shadow hover:bg-emerald-600"
            >
              <Play className="w-4 h-4" /> Bắt đầu 30s
            </button>
          )}

          {isTimerRunning && (
            <button
              onClick={handleEvaluate}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 text-white font-bold text-xs shadow hover:bg-amber-600"
            >
              <Zap className="w-4 h-4" /> Chấm điểm tốc độ
            </button>
          )}

          {isEvaluated && (
            <button
              onClick={() => {
                setIsEvaluated(false);
                nextQuestion();
              }}
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-sky-500 text-white font-bold text-xs shadow hover:bg-sky-600"
            >
              Câu tiếp theo <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Main Question */}
      <div className="bg-gradient-to-r from-indigo-50/70 via-white to-sky-50/50 p-6 rounded-2xl border border-indigo-100">
        <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider block mb-1">
          Lĩnh vực: {currentQ.category}
        </span>
        <h3 className="text-lg md:text-xl font-bold text-slate-900 leading-relaxed">
          {currentQ.prompt}
        </h3>
      </div>

      {/* Multi-Player Speed Answer Submission Panel */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {players.map((p) => {
          const result = recordedResponses.find((r) => r.playerId === p.id);
          return (
            <div
              key={p.id}
              className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xl">{p.avatar}</span>
                  <span className="text-xs font-bold text-slate-800">{p.name}</span>
                </div>
                {result && (
                  <span
                    className={cn(
                      "text-xs font-black px-2 py-0.5 rounded-full flex items-center gap-1",
                      result.points > 0
                        ? "bg-amber-100 text-amber-800 border border-amber-300"
                        : "bg-slate-200 text-slate-600"
                    )}
                  >
                    <Award className="w-3.5 h-3.5" /> +{result.points} điểm ({result.responseTime}s)
                  </span>
                )}
              </div>

              {/* Contestant selected answer options */}
              <div className="grid grid-cols-2 gap-1.5">
                {currentQ.options?.map((opt, oIdx) => {
                  const isSelected = selectedAnswers[p.id] === opt;
                  return (
                    <button
                      key={oIdx}
                      disabled={isEvaluated}
                      onClick={() => handlePlayerAnswer(p.id, opt)}
                      className={cn(
                        "px-2.5 py-1.5 rounded-xl text-[11px] font-semibold text-left truncate border transition-all",
                        isSelected
                          ? "bg-indigo-500 text-white border-indigo-600 shadow-sm"
                          : "bg-white text-slate-700 border-slate-200 hover:border-indigo-300"
                      )}
                    >
                      {String.fromCharCode(65 + oIdx)}. {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Answer & Explanation */}
      {isEvaluated && (
        <div className="p-4 rounded-2xl bg-indigo-50/90 border border-indigo-200 text-indigo-950 flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed">
            <span className="font-bold">Đáp án chính xác: {currentQ.correctAnswer}.</span>{" "}
            {currentQ.explanation}
          </div>
        </div>
      )}
    </div>
  );
};

