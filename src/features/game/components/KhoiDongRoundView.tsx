"use client";

import React, { useState, useEffect } from "react";
import { useGameStore } from "@/features/game/stores/useGameStore";
import { Play, RotateCcw, ArrowRight, CheckCircle2, XCircle, Clock, Lightbulb, Bell, AlertCircle, Sparkles } from "lucide-react";
import { sound } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { QuizMediaDisplay } from "@/components/common/QuizMediaDisplay";
import { AvatarDisplay } from "@/features/rooms/components/AvatarDisplay";

export const KhoiDongRoundView: React.FC = () => {
  const currentRound = useGameStore((s) => s.currentRound);
  const questions = useGameStore((s) => s.questions);
  const currentQuestionIndex = useGameStore((s) => s.currentQuestionIndex);
  const timeRemaining = useGameStore((s) => s.timeRemaining);
  const isTimerRunning = useGameStore((s) => s.isTimerRunning);
  const players = useGameStore((s) => s.players);

  const startTimer = useGameStore((s) => s.startTimer);
  const tickTimer = useGameStore((s) => s.tickTimer);
  const pauseTimer = useGameStore((s) => s.pauseTimer);
  const nextQuestion = useGameStore((s) => s.nextQuestion);
  const updatePlayerScore = useGameStore((s) => s.updatePlayerScore);

  const roundQuestions = questions.filter((q) => q.round === currentRound);
  const currentQ = roundQuestions[currentQuestionIndex];

  // Buzzer & Attempt Tracking per Question
  const [answeringPlayerId, setAnsweringPlayerId] = useState<string | null>(null);
  const [attemptedPlayerIds, setAttemptedPlayerIds] = useState<string[]>([]);
  const [winnerPlayerId, setWinnerPlayerId] = useState<string | null>(null);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isQuestionFinished, setIsQuestionFinished] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [answerTimeRemaining, setAnswerTimeRemaining] = useState<number>(5);

  // Reset state when moving to next question
  useEffect(() => {
    setAnsweringPlayerId(null);
    setAttemptedPlayerIds([]);
    setWinnerPlayerId(null);
    setSelectedOption(null);
    setIsQuestionFinished(false);
    setStatusMessage(null);
    setAnswerTimeRemaining(5);
  }, [currentQuestionIndex]);

  // General Timer interval hook
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isTimerRunning && !isQuestionFinished) {
      interval = setInterval(() => {
        tickTimer();
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTimerRunning, isQuestionFinished, tickTimer]);

  // Answering player countdown (5s to answer once buzzed)
  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;
    if (answeringPlayerId && !isQuestionFinished && answerTimeRemaining > 0) {
      timer = setInterval(() => {
        setAnswerTimeRemaining((prev) => {
          if (prev <= 1) {
            // Player timed out!
            handleWrongAnswer(answeringPlayerId, "Hết thời gian trả lời!");
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [answeringPlayerId, isQuestionFinished, answerTimeRemaining]);

  // Handle a contestant buzzing in
  const handleContestantBuzzer = (playerId: string) => {
    if (isQuestionFinished) return;
    if (attemptedPlayerIds.includes(playerId)) return;
    if (answeringPlayerId) return;

    sound.playBuzzer();
    setAnsweringPlayerId(playerId);
    setAnswerTimeRemaining(5);
    const p = players.find((x) => x.id === playerId);
    setStatusMessage(`🔔 ${p?.name || "Thí sinh"} đã bấm chuông giành quyền trả lời! (Có 5 giây để chọn đáp án)`);
  };

  // Handle wrong answer submission or timeout
  const handleWrongAnswer = (playerId: string, reason?: string) => {
    sound.playWrong();
    const newAttempted = [...attemptedPlayerIds, playerId];
    setAttemptedPlayerIds(newAttempted);
    const failedPlayer = players.find((p) => p.id === playerId);

    if (newAttempted.length >= players.length) {
      // All contestants have attempted and failed
      setIsQuestionFinished(true);
      setAnsweringPlayerId(null);
      setStatusMessage(`❌ Cả 4 thí sinh đều chưa đưa ra đáp án chính xác. Hết quyền trả lời câu hỏi này!`);
    } else {
      // Re-open buzzer for remaining contestants
      setAnsweringPlayerId(null);
      setAnswerTimeRemaining(5);
      setStatusMessage(
        `❌ ${failedPlayer?.name || "Thí sinh"} trả lời sai${reason ? ` (${reason})` : ""} và mất quyền ở câu này. Chuông mở lại cho các thí sinh còn lại!`
      );
    }
  };

  // Handle answer option selection
  const handleSelectOption = (option: string) => {
    if (!answeringPlayerId || isQuestionFinished) return;
    sound.playClick();
    setSelectedOption(option);

    const isCorrect = option.trim().toLowerCase() === currentQ.correctAnswer.trim().toLowerCase();

    if (isCorrect) {
      sound.playCorrect();
      const pts = currentQ.points || 10;
      updatePlayerScore(answeringPlayerId, pts);
      setWinnerPlayerId(answeringPlayerId);
      setIsQuestionFinished(true);
      const winner = players.find((p) => p.id === answeringPlayerId);
      setStatusMessage(`🎉 CHÍNH XÁC! ${winner?.name} giành được +${pts} điểm!`);
    } else {
      handleWrongAnswer(answeringPlayerId);
    }
  };

  // Host manual skip
  const handleSkipQuestion = () => {
    sound.playWrong();
    setIsQuestionFinished(true);
    setAnsweringPlayerId(null);
    setStatusMessage(`Đã đóng câu hỏi. Đáp án đúng là: ${currentQ.correctAnswer}`);
  };

  if (!currentQ) {
    return (
      <div className="p-8 text-center bg-white rounded-3xl border border-sky-100 shadow-xl flex flex-col items-center">
        <Sparkles className="w-12 h-12 text-sky-500 mb-2 animate-bounce" />
        <h3 className="text-xl font-black text-slate-900 mb-1">ĐÃ HOÀN THÀNH VÒNG KHỞI ĐỘNG!</h3>
        <p className="text-sm text-slate-600 mb-5">
          Các thí sinh đã xuất sắc hoàn thành các câu hỏi bấm chuông Khởi Động.
        </p>
        <button
          onClick={() => nextQuestion()}
          className="px-6 py-3 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-black text-sm shadow-lg hover:scale-105 transition-all flex items-center gap-2"
        >
          Tiến vào Vượt Chướng Ngại Vật <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  const activeContestant = players.find((p) => p.id === answeringPlayerId);

  return (
    <div className="w-full bg-white rounded-3xl p-6 border-2 border-black shadow-[4px_5px_0px_#000] flex flex-col gap-6">
      {/* Round Header & Rules Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-black pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-xl bg-black text-[#C7F284] font-black text-xs uppercase tracking-wider">
              Vòng 1: Khởi Động
            </span>
            <span className="text-xs font-black text-slate-600">
              Câu {currentQuestionIndex + 1}/{roundQuestions.length} • Lĩnh vực: <strong className="text-sky-700">{currentQ.category}</strong>
            </span>
          </div>
          <p className="text-[11px] font-bold text-slate-500 mt-1">
            ⚡ Thể thức bấm chuông: Ai bấm trước giành quyền trả lời. Mỗi người chỉ được trả lời 1 lần/câu. Trả lời sai bị loại khỏi câu đó, chuông mở lại cho các bạn còn lại!
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {/* Main Round Timer */}
          <div
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-black text-xs border-2 border-black shadow-[1px_1px_0px_#000]",
              timeRemaining <= 3 ? "bg-red-400 text-white animate-pulse" : "bg-white text-slate-800"
            )}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>{timeRemaining}s</span>
          </div>

          {!isTimerRunning && !isQuestionFinished && (
            <button
              onClick={() => {
                sound.playClick();
                startTimer(currentQ.timeLimit || 15);
              }}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#C7F284] hover:bg-[#b6e56e] text-black font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000] transition-all"
            >
              <Play className="w-3.5 h-3.5" /> Bắt đầu tính giờ
            </button>
          )}

          {!isQuestionFinished && (
            <button
              onClick={handleSkipQuestion}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs border border-slate-300 transition-all"
            >
              Hết giờ / Bỏ qua
            </button>
          )}

          {isQuestionFinished && (
            <button
              onClick={nextQuestion}
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-black hover:bg-slate-800 text-[#C7F284] font-black text-xs shadow-[2px_2px_0px_#000] transition-all"
            >
              Câu tiếp theo <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* 4 Contestant Buzzer Deck */}
      <div className="flex flex-col gap-2">
        <span className="text-[11px] font-black uppercase text-slate-500 tracking-wider flex items-center justify-between">
          <span>Chuông giành quyền trả lời (Bấm chuông của thí sinh):</span>
          {answeringPlayerId && (
            <span className="text-red-600 font-bold animate-pulse flex items-center gap-1">
              <Clock className="w-3 h-3" /> Thời gian trả lời: {answerTimeRemaining}s
            </span>
          )}
        </span>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {players.map((p, idx) => {
            const hasAttempted = attemptedPlayerIds.includes(p.id);
            const isAnswering = answeringPlayerId === p.id;
            const isWinner = winnerPlayerId === p.id;

            return (
              <button
                key={p.id}
                type="button"
                disabled={hasAttempted || isQuestionFinished || (answeringPlayerId !== null && !isAnswering)}
                onClick={() => handleContestantBuzzer(p.id)}
                className={cn(
                  "p-3 rounded-2xl border-2 border-black flex flex-col items-center justify-center gap-1.5 transition-all text-center relative select-none",
                  isWinner
                    ? "bg-[#C7F284] text-black ring-4 ring-black shadow-[3px_3px_0px_#000] scale-105"
                    : isAnswering
                    ? "bg-amber-300 text-black ring-4 ring-red-500 shadow-[3px_3px_0px_#000] scale-105 animate-pulse"
                    : hasAttempted
                    ? "bg-slate-100 text-slate-400 opacity-50 cursor-not-allowed border-dashed"
                    : "bg-white hover:bg-slate-50 text-slate-900 shadow-[2px_2px_0px_#000] hover:scale-102 active:translate-y-0.5 cursor-pointer"
                )}
              >
                <div className="flex items-center justify-between w-full px-1">
                  <span className="text-[10px] font-black text-slate-500">#{idx + 1}</span>
                  <span className="text-xs font-black">{p.score}đ</span>
                </div>

                <AvatarDisplay avatar={p.avatar} size="sm" />
                <div className="text-xs font-black truncate max-w-full">{p.name}</div>

                <div
                  className={cn(
                    "w-full py-1 rounded-xl text-[10px] font-black uppercase flex items-center justify-center gap-1 mt-1 border",
                    isWinner
                      ? "bg-black text-[#C7F284] border-black"
                      : isAnswering
                      ? "bg-red-600 text-white border-red-700 animate-bounce"
                      : hasAttempted
                      ? "bg-slate-200 text-slate-500 border-slate-300"
                      : "bg-red-50 hover:bg-red-500 hover:text-white text-red-700 border-red-300"
                  )}
                >
                  <Bell className="w-3 h-3" />
                  {isWinner ? "Trả lời Đúng" : isAnswering ? "Đang trả lời" : hasAttempted ? "Đã mất quyền" : "BẤM CHUÔNG"}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Question Display */}
      <div className="bg-slate-50 p-6 rounded-2xl border-2 border-black flex flex-col gap-3 shadow-inner">
        <div className="flex items-center justify-between text-xs font-black uppercase text-slate-500">
          <span>Câu hỏi:</span>
          <span>{currentQ.points || 10} Điểm</span>
        </div>
        <QuizMediaDisplay question={currentQ} />
        <h3 className="text-base sm:text-lg md:text-xl font-black text-slate-900 leading-snug">
          {currentQ.prompt}
        </h3>
      </div>

      {/* Status & Feedback Banner */}
      {statusMessage && (
        <div
          className={cn(
            "p-3.5 rounded-2xl border-2 border-black text-xs font-black flex items-center gap-2 shadow-[2px_2px_0px_#000]",
            winnerPlayerId
              ? "bg-[#C7F284] text-black"
              : answeringPlayerId
              ? "bg-amber-100 text-amber-950"
              : isQuestionFinished
              ? "bg-slate-100 text-slate-800"
              : "bg-rose-100 text-rose-950"
          )}
        >
          {winnerPlayerId ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-800" />
          ) : isQuestionFinished ? (
            <AlertCircle className="w-4 h-4 shrink-0 text-slate-700" />
          ) : (
            <Bell className="w-4 h-4 shrink-0 text-red-600 animate-bounce" />
          )}
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Answer Options Grid */}
      <div className="flex flex-col gap-2">
        <span className="text-[11px] font-black uppercase text-slate-500 tracking-wider">
          {answeringPlayerId
            ? `Thí sinh ${activeContestant?.name} chọn đáp án:`
            : isQuestionFinished
            ? "Đáp án câu hỏi:"
            : "Chờ thí sinh bấm chuông để mở quyền chọn đáp án:"}
        </span>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {currentQ.options?.map((option, idx) => {
            const letter = String.fromCharCode(65 + idx);
            const isSelected = selectedOption === option;
            const isCorrectAnswer =
              option.trim().toLowerCase() === currentQ.correctAnswer.trim().toLowerCase();

            let btnStyle = "bg-white border-black text-slate-900 hover:bg-slate-50";

            if (isQuestionFinished) {
              if (isCorrectAnswer) {
                btnStyle = "bg-[#C7F284] border-black text-black ring-2 ring-black font-black";
              } else if (isSelected) {
                btnStyle = "bg-rose-100 border-black text-rose-950 opacity-80";
              } else {
                btnStyle = "opacity-40 bg-slate-100 border-slate-300";
              }
            } else if (!answeringPlayerId) {
              btnStyle = "opacity-50 bg-slate-50 border-slate-300 cursor-not-allowed";
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={!answeringPlayerId || isQuestionFinished}
                onClick={() => handleSelectOption(option)}
                className={cn(
                  "flex items-center gap-3 p-3.5 rounded-2xl border-2 transition-all font-bold text-xs sm:text-sm text-left shadow-[2px_2px_0px_#000] active:translate-y-0.5",
                  btnStyle
                )}
              >
                <div className="w-7 h-7 rounded-xl bg-black text-white flex items-center justify-center font-black text-xs shrink-0">
                  {letter}
                </div>
                <span className="flex-1 font-extrabold">{option}</span>
                {isQuestionFinished && isCorrectAnswer && (
                  <CheckCircle2 className="w-4 h-4 text-black shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Explanation Banner */}
      {isQuestionFinished && (
        <div className="p-4 rounded-2xl bg-slate-100 border-2 border-black flex items-start gap-2.5 text-xs text-slate-800">
          <Lightbulb className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-black text-black">Giải thích đáp án:</span>{" "}
            {currentQ.explanation || `Đáp án đúng là ${currentQ.correctAnswer}`}
          </div>
        </div>
      )}
    </div>
  );
};
