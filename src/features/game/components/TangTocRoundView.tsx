"use client";

import React, { useState, useEffect } from "react";
import { useGameStore } from "@/features/game/stores/useGameStore";
import { Gauge, Clock, Play, ArrowRight, Zap, CheckCircle2, Award, XCircle, Check, X, Sparkles } from "lucide-react";
import { sound } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { QuizMediaDisplay } from "@/components/common/QuizMediaDisplay";
import { AvatarDisplay } from "@/features/rooms/components/AvatarDisplay";

interface PlayerResponseRecord {
  playerId: string;
  answer: string;
  responseTime: number; // in seconds
  isSubmitted: boolean;
}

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

  // Elapsed stopwatch from start of question (in tenths of a second)
  const [elapsedTenths, setElapsedTenths] = useState<number>(0);

  // Per-player answers and submitted timestamp
  const [responses, setResponses] = useState<Record<string, PlayerResponseRecord>>({});
  const [isEvaluated, setIsEvaluated] = useState(false);
  const [evaluationResults, setEvaluationResults] = useState<
    {
      playerId: string;
      answer: string;
      responseTime: number;
      isCorrect: boolean;
      pointsAwarded: number;
      rank: number | null;
    }[]
  >([]);

  // Reset when question changes
  useEffect(() => {
    setIsEvaluated(false);
    setElapsedTenths(0);
    setEvaluationResults([]);
    const initialResponses: Record<string, PlayerResponseRecord> = {};
    players.forEach((p) => {
      initialResponses[p.id] = {
        playerId: p.id,
        answer: "",
        responseTime: 0,
        isSubmitted: false,
      };
    });
    setResponses(initialResponses);
  }, [currentQuestionIndex, players]);

  // Main countdown timer
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isTimerRunning && !isEvaluated) {
      interval = setInterval(() => {
        tickTimer();
        setElapsedTenths((prev) => prev + 1);
      }, 100);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTimerRunning, isEvaluated, tickTimer]);

  // Start question timer
  const handleStartTimer = () => {
    sound.playClick();
    setIsEvaluated(false);
    setElapsedTenths(0);
    const initialResponses: Record<string, PlayerResponseRecord> = {};
    players.forEach((p) => {
      initialResponses[p.id] = {
        playerId: p.id,
        answer: "",
        responseTime: 0,
        isSubmitted: false,
      };
    });
    setResponses(initialResponses);
    startTimer(30);
  };

  // Contestant submits their answer
  const handlePlayerSubmit = (playerId: string, answerText: string) => {
    sound.playClick();
    const recordedSec = Math.max(0.5, Number((elapsedTenths / 10).toFixed(1)));
    setResponses((prev) => ({
      ...prev,
      [playerId]: {
        playerId,
        answer: answerText,
        responseTime: prev[playerId]?.isSubmitted ? prev[playerId].responseTime : recordedSec,
        isSubmitted: true,
      },
    }));
  };

  // Evaluate all answers and award decreasing points by speed
  const handleEvaluate = () => {
    if (!currentQ || isEvaluated) return;
    sound.playTransition();

    const speedTiers = [40, 30, 20, 10]; // 40đ nhanh nhất, 30đ thứ nhì, 20đ thứ ba, 10đ thứ tư
    const target = currentQ.correctAnswer.trim().toLowerCase();

    // Map all player results
    const mapped = players.map((p, idx) => {
      const resp = responses[p.id];
      const ans = resp?.answer || "";
      const isCorrect = ans.trim().toLowerCase() === target;
      // Default fallback simulated speed if not submitted manually
      const fallbackSpeeds = [3.2, 5.8, 9.4, 14.1];
      const time = resp?.isSubmitted && resp.responseTime > 0 ? resp.responseTime : fallbackSpeeds[idx % 4];

      return {
        playerId: p.id,
        answer: ans || (isCorrect ? currentQ.correctAnswer : "Chưa trả lời"),
        responseTime: time,
        isCorrect,
        pointsAwarded: 0,
        rank: null as number | null,
      };
    });

    // Filter correct ones and sort by fastest response time (ascending)
    const correctPlayers = mapped.filter((m) => m.isCorrect).sort((a, b) => a.responseTime - b.responseTime);

    correctPlayers.forEach((cp, rankIdx) => {
      if (rankIdx < speedTiers.length) {
        cp.pointsAwarded = speedTiers[rankIdx];
        cp.rank = rankIdx + 1;
        updatePlayerScore(cp.playerId, cp.pointsAwarded);
      }
    });

    // Recombine and sort: highest points first, then fastest
    mapped.sort((a, b) => {
      if (b.pointsAwarded !== a.pointsAwarded) return b.pointsAwarded - a.pointsAwarded;
      return a.responseTime - b.responseTime;
    });

    setEvaluationResults(mapped);
    setIsEvaluated(true);

    if (correctPlayers.length > 0) {
      sound.playCorrect();
    } else {
      sound.playWrong();
    }
  };

  if (!currentQ) {
    return (
      <div className="p-8 text-center bg-white rounded-3xl border border-sky-100 shadow-xl flex flex-col items-center">
        <Sparkles className="w-12 h-12 text-indigo-500 mb-2 animate-bounce" />
        <h3 className="text-xl font-black text-slate-900 mb-1">ĐÃ HOÀN THÀNH VÒNG TĂNG TỐC!</h3>
        <p className="text-sm text-slate-600 mb-5">
          Các nhà leo núi đã bứt phá tốc độ với những điểm số rất ấn tượng.
        </p>
        <button
          onClick={() => nextQuestion()}
          className="px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-sm shadow-lg hover:scale-105 transition-all flex items-center gap-2"
        >
          Tiến vào Vòng Về Đích <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="w-full bg-white rounded-3xl p-6 border-2 border-black shadow-[4px_5px_0px_#000] flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-black pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-xl bg-black text-[#C7F284] font-black text-xs uppercase tracking-wider">
              Vòng 3: Tăng Tốc
            </span>
            <span className="text-xs font-black text-slate-700">
              Câu {currentQuestionIndex + 1}/{roundQuestions.length} • Lĩnh vực: <strong className="text-indigo-700">{currentQ.category}</strong>
            </span>
          </div>
          <p className="text-[11px] font-bold text-slate-500 mt-1">
            ⚡ Luật chơi: Tất cả thí sinh cùng trả lời đồng thời trong 30 giây. Điểm số tụt dần theo thời gian gửi đáp án: <strong>40đ (nhanh nhất) ➔ 30đ ➔ 20đ ➔ 10đ</strong>!
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          <div
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-black text-xs border-2 border-black shadow-[1px_1px_0px_#000]",
              timeRemaining <= 5 && isTimerRunning ? "bg-red-400 text-white animate-pulse" : "bg-white text-slate-800"
            )}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>{timeRemaining}s / 30s</span>
          </div>

          {!isTimerRunning && !isEvaluated && (
            <button
              onClick={handleStartTimer}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C7F284] hover:bg-[#b6e56e] text-black font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000] transition-all"
            >
              <Play className="w-3.5 h-3.5" /> Bắt đầu 30s
            </button>
          )}

          {isTimerRunning && (
            <button
              onClick={handleEvaluate}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-black font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000] transition-all animate-bounce"
            >
              <Zap className="w-3.5 h-3.5" /> Chấm điểm tốc độ ngay
            </button>
          )}

          {isEvaluated && (
            <button
              onClick={() => {
                setIsEvaluated(false);
                nextQuestion();
              }}
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-black hover:bg-slate-800 text-[#C7F284] font-black text-xs shadow-[2px_2px_0px_#000] transition-all"
            >
              Câu tiếp theo <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Main Question Display */}
      <div className="bg-slate-50 p-6 rounded-2xl border-2 border-black flex flex-col gap-3 shadow-inner">
        <div className="flex items-center justify-between text-xs font-black uppercase text-slate-500">
          <span>Câu hỏi Tăng Tốc:</span>
          <span>Tối đa 40 Điểm</span>
        </div>
        <QuizMediaDisplay question={currentQ} />
        <h3 className="text-base sm:text-lg md:text-xl font-black text-slate-900 leading-snug">
          {currentQ.prompt}
        </h3>
      </div>

      {/* 4 Contestants Simultaneous Answering Grid */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-black uppercase text-slate-500 tracking-wider">
            Đáp án của 4 thí sinh (Nhập đáp án hoặc chọn nhanh phương án):
          </span>
          <span className="text-[11px] font-mono font-bold text-slate-600">
            Bấm nút Nộp bài để chốt thời gian phản hồi (giây)
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {players.map((p) => {
            const resp = responses[p.id];
            const isSubmitted = resp?.isSubmitted;
            const evalResult = evaluationResults.find((r) => r.playerId === p.id);

            return (
              <div
                key={p.id}
                className={cn(
                  "p-4 rounded-2xl border-2 border-black flex flex-col justify-between gap-3 transition-all shadow-[2px_2px_0px_#000]",
                  evalResult?.isCorrect
                    ? "bg-[#C7F284]/50 border-black"
                    : evalResult
                    ? "bg-rose-50 border-rose-300 opacity-90"
                    : isSubmitted
                    ? "bg-amber-50 border-black"
                    : "bg-white"
                )}
              >
                {/* Contestant Header */}
                <div className="flex items-center justify-between border-b border-black/10 pb-2">
                  <div className="flex items-center gap-1.5">
                    <AvatarDisplay avatar={p.avatar} size="sm" />
                    <div className="flex flex-col">
                      <span className="text-xs font-black text-slate-900">{p.name}</span>
                      <span className="text-[10px] font-bold text-slate-500">{p.score} điểm</span>
                    </div>
                  </div>

                  {isSubmitted && (
                    <span className="text-[11px] font-mono font-black px-2 py-0.5 rounded-lg bg-black text-[#C7F284]">
                      {resp.responseTime}s
                    </span>
                  )}
                </div>

                {/* Input or Options */}
                {currentQ.options && currentQ.options.length > 0 ? (
                  <div className="grid grid-cols-2 gap-1.5">
                    {currentQ.options.map((opt, oIdx) => {
                      const letter = String.fromCharCode(65 + oIdx);
                      const isSelected = resp?.answer === opt;
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          disabled={isEvaluated}
                          onClick={() => handlePlayerSubmit(p.id, opt)}
                          className={cn(
                            "p-1.5 rounded-xl text-[11px] font-bold border transition-all truncate text-left flex items-center gap-1",
                            isSelected
                              ? "bg-black text-white border-black"
                              : "bg-slate-50 border-slate-300 hover:bg-slate-100 text-slate-800"
                          )}
                          title={opt}
                        >
                          <span className="w-4 h-4 rounded bg-white text-black text-[9px] font-black flex items-center justify-center shrink-0">
                            {letter}
                          </span>
                          <span className="truncate">{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      disabled={isEvaluated}
                      value={resp?.answer || ""}
                      onChange={(e) =>
                        setResponses((prev) => ({
                          ...prev,
                          [p.id]: {
                            playerId: p.id,
                            answer: e.target.value,
                            responseTime: prev[p.id]?.responseTime || 0,
                            isSubmitted: false,
                          },
                        }))
                      }
                      placeholder="Nhập đáp án..."
                      className="flex-1 px-2.5 py-1.5 rounded-xl border border-slate-300 text-xs font-bold uppercase focus:outline-none focus:ring-1 focus:ring-black"
                    />
                    <button
                      type="button"
                      disabled={isEvaluated}
                      onClick={() => handlePlayerSubmit(p.id, resp?.answer || "")}
                      className="px-2.5 py-1.5 rounded-xl bg-black text-white text-xs font-black shrink-0 hover:bg-slate-800"
                    >
                      Nộp
                    </button>
                  </div>
                )}

                {/* Result Tag if Evaluated */}
                {evalResult && (
                  <div className="pt-2 border-t border-black/10 flex items-center justify-between text-xs">
                    {evalResult.isCorrect ? (
                      <span className="font-black text-emerald-800 flex items-center gap-1">
                        <Check className="w-3.5 h-3.5 stroke-[3]" /> Đúng (+{evalResult.pointsAwarded}đ)
                      </span>
                    ) : (
                      <span className="font-black text-rose-600 flex items-center gap-1">
                        <X className="w-3.5 h-3.5 stroke-[3]" /> Sai (0đ)
                      </span>
                    )}
                    {evalResult.rank && (
                      <span className="px-2 py-0.5 rounded-full bg-black text-[#C7F284] font-black text-[10px]">
                        Hạng {evalResult.rank}
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Speed Ranking Leaderboard after Evaluation */}
      {isEvaluated && (
        <div className="p-5 rounded-2xl bg-slate-50 border-2 border-black flex flex-col gap-3 shadow-[3px_3px_0px_#000]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase text-slate-800 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-500" /> Bảng xếp hạng tốc độ câu {currentQuestionIndex + 1}:
            </span>
            <span className="text-xs font-black text-black bg-[#C7F284] px-2.5 py-0.5 rounded-lg border border-black">
              Đáp án đúng: {currentQ.correctAnswer}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            {evaluationResults.map((res) => {
              const p = players.find((x) => x.id === res.playerId);
              const medal =
                res.rank === 1 ? "🥇 40đ" : res.rank === 2 ? "🥈 30đ" : res.rank === 3 ? "🥉 20đ" : res.rank === 4 ? "🎖️ 10đ" : "0đ";

              return (
                <div
                  key={res.playerId}
                  className={cn(
                    "p-3 rounded-xl border-2 border-black flex flex-col gap-1 shadow-[1px_1px_0px_#000]",
                    res.isCorrect ? "bg-white" : "bg-slate-100 opacity-60"
                  )}
                >
                  <div className="flex items-center justify-between text-xs font-black">
                    <span className="truncate max-w-[100px]">{p?.name}</span>
                    <span className="font-mono text-indigo-700">{res.responseTime}s</span>
                  </div>
                  <div className="text-[11px] text-slate-600 truncate font-semibold">
                    Đáp án: <strong className="text-black">{res.answer || "(Trống)"}</strong>
                  </div>
                  <div className="text-xs font-black mt-1 flex items-center justify-between">
                    <span>{res.isCorrect ? "Chính xác" : "Chưa đúng"}</span>
                    <span className={cn(res.pointsAwarded > 0 ? "text-emerald-700 font-black" : "text-slate-400")}>
                      {medal}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
