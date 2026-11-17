"use client";

import React, { useState, useEffect } from "react";
import { Question } from "@/features/questions/types";
import { sound } from "@/lib/sound";
import { playConfetti } from "@/lib/utils";
import {
  Clock,
  Flame,
  Award,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface StandardQuiz2DViewProps {
  questions: Question[];
  roomTitle: string;
  timePerQuestion?: number;
  onFinish?: (score: number, accuracy: number) => void;
  onExit?: () => void;
}

export const StandardQuiz2DView: React.FC<StandardQuiz2DViewProps> = ({
  questions,
  roomTitle,
  timePerQuestion = 20,
  onFinish,
  onExit,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);

  // Gamification metrics (Quizizz style)
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [highestStreak, setHighestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(timePerQuestion);
  const [earnedPoints, setEarnedPoints] = useState(0);
  const [isFinished, setIsFinished] = useState(false);

  const currentQ = questions[currentIndex];
  const totalQuestions = questions.length;

  // Countdown timer
  useEffect(() => {
    if (isAnswered || isFinished || !currentQ) return;

    const timer = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleTimeExpire();
          return 0;
        }
        if (prev <= 4) sound.playTick(true);
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [currentIndex, isAnswered, isFinished, currentQ]);

  // Handle timeout
  const handleTimeExpire = () => {
    sound.playWrong();
    setIsAnswered(true);
    setIsCorrect(false);
    setSelectedOption(null);
    setStreak(0);
  };

  // Submit Answer
  const handleSelectOption = (option: string) => {
    if (isAnswered || !currentQ) return;

    const correct = option.trim().toLowerCase() === currentQ.correctAnswer.trim().toLowerCase();
    setSelectedOption(option);
    setIsAnswered(true);
    setIsCorrect(correct);

    if (correct) {
      sound.playCorrect();
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      if (nextStreak > highestStreak) setHighestStreak(nextStreak);
      setCorrectCount((prev) => prev + 1);

      // Quizizz formula: Base (1000) + speed bonus (remaining * 30) + streak bonus (streak * 150)
      const speedBonus = Math.floor(timeRemaining * 30);
      const streakBonus = Math.min(nextStreak * 150, 600);
      const pts = (currentQ.points || 1000) + speedBonus + streakBonus;
      setEarnedPoints(pts);
      setScore((prev) => prev + pts);
    } else {
      sound.playWrong();
      setStreak(0);
      setEarnedPoints(0);
    }
  };

  // Advance to next question
  const handleNext = () => {
    sound.playClick();
    if (currentIndex + 1 >= totalQuestions) {
      setIsFinished(true);
      sound.playVictory();
      playConfetti();
      const accuracy = Math.round(((correctCount + (isCorrect ? 1 : 0)) / totalQuestions) * 100);
      onFinish?.(score, accuracy);
    } else {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
      setIsAnswered(false);
      setIsCorrect(null);
      setTimeRemaining(questions[currentIndex + 1]?.timeLimit || timePerQuestion);
    }
  };

  // Restart quiz
  const handleRestart = () => {
    sound.playClick();
    setCurrentIndex(0);
    setSelectedOption(null);
    setIsAnswered(false);
    setIsCorrect(null);
    setScore(0);
    setStreak(0);
    setHighestStreak(0);
    setCorrectCount(0);
    setIsFinished(false);
    setTimeRemaining(questions[0]?.timeLimit || timePerQuestion);
  };

  // Color theme for options A, B, C, D (Quizizz Style)
  const optionThemes = [
    {
      bg: "bg-rose-500 hover:bg-rose-600 text-white border-rose-600 shadow-rose-500/20",
      shape: "▲",
      letter: "A",
    },
    {
      bg: "bg-blue-500 hover:bg-blue-600 text-white border-blue-600 shadow-blue-500/20",
      shape: "◆",
      letter: "B",
    },
    {
      bg: "bg-amber-500 hover:bg-amber-600 text-white border-amber-600 shadow-amber-500/20",
      shape: "●",
      letter: "C",
    },
    {
      bg: "bg-emerald-500 hover:bg-emerald-600 text-white border-emerald-600 shadow-emerald-500/20",
      shape: "■",
      letter: "D",
    },
  ];

  // --- GAME OVER VIEW ---
  if (isFinished) {
    const accuracy = Math.round((correctCount / totalQuestions) * 100);
    return (
      <div className="w-full max-w-3xl mx-auto py-10 px-4 flex flex-col items-center">
        <div className="w-full bg-white rounded-3xl p-8 border border-sky-100 shadow-2xl flex flex-col items-center text-center animate-scaleUp">
          <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-amber-400 via-yellow-300 to-amber-200 flex items-center justify-center text-4xl shadow-xl border-4 border-amber-300 mb-4 animate-bounce">
            🏆
          </div>

          <span className="text-xs font-black uppercase tracking-widest text-amber-600 bg-amber-50 px-3 py-1 rounded-full border border-amber-200 mb-2">
            HOÀN THÀNH BÀI THI
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mb-1">{roomTitle}</h2>
          <p className="text-xs text-slate-500 mb-6">Đấu trường trắc nghiệm 2D Quizizz Style</p>

          {/* Big Score Card */}
          <div className="w-full grid grid-cols-3 gap-3 p-4 rounded-2xl bg-gradient-to-r from-sky-50 via-indigo-50/50 to-amber-50 border border-sky-200/80 mb-6">
            <div className="flex flex-col items-center">
              <span className="text-[11px] font-bold text-slate-400 uppercase">Tổng điểm</span>
              <span className="text-2xl sm:text-3xl font-black text-amber-600">
                {score.toLocaleString()}
              </span>
            </div>
            <div className="flex flex-col items-center border-x border-slate-200/60">
              <span className="text-[11px] font-bold text-slate-400 uppercase">Độ chính xác</span>
              <span className="text-2xl sm:text-3xl font-black text-emerald-600">{accuracy}%</span>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-[11px] font-bold text-slate-400 uppercase">Chuỗi Streak</span>
              <span className="text-2xl sm:text-3xl font-black text-rose-500 flex items-center gap-1">
                🔥 {highestStreak}
              </span>
            </div>
          </div>

          <div className="text-xs text-slate-600 mb-6">
            Bạn đã trả lời đúng <span className="font-bold text-emerald-600">{correctCount}</span> trên tổng số{" "}
            <span className="font-bold text-slate-900">{totalQuestions}</span> câu hỏi!
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 w-full">
            <button
              onClick={handleRestart}
              className="flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-600 text-white font-black text-sm shadow-lg shadow-sky-500/25 hover:scale-105 transition-all"
            >
              <RotateCcw className="w-4 h-4" /> Làm lại bài thi
            </button>
            {onExit && (
              <button
                onClick={onExit}
                className="px-6 py-3.5 rounded-2xl border border-slate-200 text-slate-700 font-bold text-sm hover:bg-slate-50 transition-colors"
              >
                Rời phòng thi
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const progressPercent = Math.round(((currentIndex + 1) / totalQuestions) * 100);
  const timePercent = Math.round((timeRemaining / (currentQ?.timeLimit || timePerQuestion)) * 100);

  return (
    <div className="w-full max-w-4xl mx-auto py-6 px-4 flex flex-col gap-5">
      {/* --- TOP 2D QUIZ HEADER --- */}
      <div className="w-full bg-white rounded-2xl p-4 border border-sky-100 shadow-md flex items-center justify-between gap-4">
        {/* Progress & Question Counter */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center font-black text-sm text-indigo-700">
            {currentIndex + 1}/{totalQuestions}
          </div>
          <div className="flex flex-col">
            <span className="text-xs font-bold text-slate-900 truncate max-w-[180px] sm:max-w-xs">
              {roomTitle}
            </span>
            <div className="w-28 sm:w-40 h-2 bg-slate-100 rounded-full overflow-hidden mt-1">
              <div
                className="h-full bg-gradient-to-r from-sky-500 to-indigo-600 transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Live Score & Streak */}
        <div className="flex items-center gap-3">
          {streak > 1 && (
            <div className="flex items-center gap-1 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-600 text-xs font-black animate-pulse">
              <Flame className="w-4 h-4 fill-rose-500 text-rose-600" />
              <span>x{streak} Streak!</span>
            </div>
          )}

          <div className="flex flex-col items-end">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Điểm</span>
            <span className="text-lg font-black text-amber-600 leading-none">
              {score.toLocaleString()}
            </span>
          </div>

          {/* Time Remaining Pill */}
          <div
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-black text-sm border transition-colors",
              timeRemaining <= 4
                ? "bg-rose-50 text-rose-600 border-rose-300 animate-pulse"
                : "bg-slate-50 text-slate-800 border-slate-200"
            )}
          >
            <Clock className="w-4 h-4 text-sky-600" />
            <span>{timeRemaining}s</span>
          </div>
        </div>
      </div>

      {/* --- TIME PROGRESS BAR --- */}
      <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
        <div
          className={cn(
            "h-full transition-all duration-1000 linear",
            timeRemaining <= 5 ? "bg-rose-500" : "bg-sky-500"
          )}
          style={{ width: `${timePercent}%` }}
        />
      </div>

      {/* --- MAIN 2D QUESTION CARD --- */}
      <div className="w-full bg-white rounded-3xl p-6 sm:p-10 border border-sky-100 shadow-xl flex flex-col gap-4 text-center relative overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full">
            {currentQ.category || "Tổng hợp"}
          </span>
          <span className="text-xs font-black text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
            +{currentQ.points || 1000} đ
          </span>
        </div>

        <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 leading-snug py-4">
          {currentQ.prompt}
        </h2>
      </div>

      {/* --- 4 QUIZIZZ-STYLE OPTION CARDS --- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {currentQ.options?.map((option, idx) => {
          const theme = optionThemes[idx % optionThemes.length];
          const isSelected = selectedOption === option;
          const isCorrectAnswer =
            option.trim().toLowerCase() === currentQ.correctAnswer.trim().toLowerCase();

          let cardStyle = `${theme.bg} shadow-md`;

          if (isAnswered) {
            if (isCorrectAnswer) {
              cardStyle =
                "bg-emerald-500 text-white border-emerald-600 ring-4 ring-emerald-300 shadow-lg scale-[1.02]";
            } else if (isSelected && !isCorrect) {
              cardStyle = "bg-rose-600 text-white border-rose-700 opacity-90 ring-4 ring-rose-300";
            } else {
              cardStyle = "bg-slate-200 text-slate-400 border-slate-300 opacity-40 cursor-not-allowed";
            }
          }

          return (
            <button
              key={idx}
              disabled={isAnswered}
              onClick={() => handleSelectOption(option)}
              className={cn(
                "p-5 rounded-2xl border-2 flex items-center gap-4 text-left font-bold text-base transition-all duration-200 active:scale-95 group",
                cardStyle
              )}
            >
              {/* Shape / Icon Badge */}
              <div className="w-10 h-10 rounded-xl bg-black/15 flex items-center justify-center text-lg font-black shrink-0">
                {theme.shape}
              </div>
              <span className="flex-1 leading-snug">{option}</span>
            </button>
          );
        })}
      </div>

      {/* --- POST-ANSWER FEEDBACK BANNER (QUIZIZZ STYLE) --- */}
      {isAnswered && (
        <div
          className={cn(
            "p-5 rounded-2xl border-2 shadow-lg flex flex-col sm:flex-row items-center justify-between gap-4 animate-scaleUp",
            isCorrect
              ? "bg-emerald-50 border-emerald-300 text-emerald-950"
              : "bg-rose-50 border-rose-300 text-rose-950"
          )}
        >
          <div className="flex items-start gap-3">
            {isCorrect ? (
              <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
            )}
            <div>
              <div className="text-sm font-black flex items-center gap-2">
                <span>{isCorrect ? "CHÍNH XÁC!" : "CHƯA CHÍNH XÁC!"}</span>
                {isCorrect && (
                  <span className="text-xs bg-emerald-200 text-emerald-900 px-2 py-0.5 rounded-full">
                    +{earnedPoints} điểm
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                {isCorrect
                  ? currentQ.explanation || "Xuất sắc! Bạn đã trả lời hoàn toàn chính xác."
                  : `Đáp án đúng là: ${currentQ.correctAnswer}. ${currentQ.explanation || ""}`}
              </p>
            </div>
          </div>

          <button
            onClick={handleNext}
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-black text-sm shadow-md shrink-0 transition-transform hover:scale-105"
          >
            {currentIndex + 1 >= totalQuestions ? "Xem kết quả" : "Câu tiếp theo"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
