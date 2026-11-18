"use client";

import React, { useState, useEffect } from "react";
import { Question } from "@/features/questions/types";
import { useAuthStore } from "@/features/auth/stores/useAuthStore";
import { sound } from "@/lib/sound";
import { playConfetti } from "@/lib/utils";
import { getYouTubeEmbedUrl, isValidImageUrl } from "@/lib/media";
import {
  Clock,
  Flame,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RotateCcw,
  Trophy,
  ShieldAlert,
  CheckSquare,
  Keyboard,
  Send,
  ArrowUpDown,
  Sliders,
  Eye,
  Minus,
  Plus,
  Volume2,
  VolumeX,
} from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface StandardQuiz2DViewProps {
  questions: Question[];
  roomTitle: string;
  timePerQuestion?: number;
  roomId?: string;
  onFinish?: (score: number, accuracy: number) => void;
  onExit?: () => void;
}

export const StandardQuiz2DView: React.FC<StandardQuiz2DViewProps> = ({
  questions,
  roomTitle,
  timePerQuestion = 20,
  roomId = "default-room",
  onFinish,
  onExit,
}) => {
  const user = useAuthStore((s) => s.user);
  const guestName = useAuthStore((s) => s.guestName);
  const setGuestName = useAuthStore((s) => s.setGuestName);
  const openAuthModal = useAuthStore((s) => s.openAuthModal);

  const [playerName, setPlayerName] = useState(user ? user.username : guestName);
  const [isEditingName, setIsEditingName] = useState(false);

  const [currentIndex, setCurrentIndex] = useState(0);

  // Answering states for all 5 question types
  const [selectedOption, setSelectedOption] = useState<string | null>(null); // For SINGLE
  const [selectedMultiple, setSelectedMultiple] = useState<string[]>([]); // For MULTIPLE
  const [typedAnswer, setTypedAnswer] = useState(""); // For TYPE_ANSWER
  const [reorderItems, setReorderItems] = useState<string[]>([]); // For REORDER
  const [sliderValue, setSliderValue] = useState<number>(0); // For RANGE

  // Media states
  const [manualUnveilImage, setManualUnveilImage] = useState(false);

  const [isAnswered, setIsAnswered] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);

  // Gamification metrics
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [highestStreak, setHighestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(timePerQuestion);
  const [earnedPoints, setEarnedPoints] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [savedStatus, setSavedStatus] = useState<{ saved: boolean; message: string } | null>(null);

  const currentQ = questions[currentIndex];
  const totalQuestions = questions.length;
  const qType = currentQ?.type || "SINGLE";
  const imageEffect = currentQ?.imageEffect || "NONE";

  const [isMuted, setIsMuted] = useState(false);

  // Youtube Embed URL with start/end capping at max 30s & hidden controls
  const youtubeEmbed = getYouTubeEmbedUrl(currentQ?.youtubeUrl, {
    start: currentQ?.youtubeStart || 0,
    end: currentQ?.youtubeEnd || (currentQ?.youtubeStart || 0) + 30,
    autoplay: currentQ?.youtubeAutoplay !== false,
    mute: isMuted,
    hideControls: true,
  });

  // Sync player name if user logs in
  useEffect(() => {
    if (user) {
      setPlayerName(user.username);
    }
  }, [user]);

  // Initialize question states when switching questions
  useEffect(() => {
    if (!currentQ) return;
    setManualUnveilImage(false);

    // Initialize Reorder items with shuffle
    if (qType === "REORDER" && currentQ.options && currentQ.options.length > 0) {
      const shuffled = [...currentQ.options].sort(() => Math.random() - 0.5);
      setReorderItems(shuffled);
    }

    // Initialize Range slider
    if (qType === "RANGE") {
      const min = currentQ.rangeMin ?? 0;
      const max = currentQ.rangeMax ?? 100;
      const mid = Math.round((min + max) / 2);
      setSliderValue(mid);
    }
  }, [currentIndex, qType, currentQ]);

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
    setEarnedPoints(0);
  };

  // Award Points
  const awardPoints = (bonusMultiplier = 1) => {
    sound.playCorrect();
    const nextStreak = streak + 1;
    setStreak(nextStreak);
    if (nextStreak > highestStreak) setHighestStreak(nextStreak);
    setCorrectCount((prev) => prev + 1);

    const speedBonus = Math.floor(timeRemaining * 35);
    const streakBonus = Math.min(nextStreak * 150, 600);
    const basePts = (currentQ.points || 1000) * bonusMultiplier;
    const pts = Math.round(basePts + speedBonus + streakBonus);
    setEarnedPoints(pts);
    setScore((prev) => prev + pts);
  };

  const punishIncorrect = () => {
    sound.playWrong();
    setStreak(0);
    setEarnedPoints(0);
  };

  // 1. Single Choice
  const handleSelectSingle = (option: string) => {
    if (isAnswered || !currentQ) return;

    const correct = option.trim().toLowerCase() === currentQ.correctAnswer.trim().toLowerCase();
    setSelectedOption(option);
    setIsAnswered(true);
    setIsCorrect(correct);

    if (correct) {
      awardPoints();
    } else {
      punishIncorrect();
    }
  };

  // 2. Multiple Choice Toggle
  const handleToggleMultiple = (option: string) => {
    if (isAnswered) return;
    sound.playClick();
    setSelectedMultiple((prev) =>
      prev.includes(option) ? prev.filter((o) => o !== option) : [...prev, option]
    );
  };

  // Submit Multiple Choice
  const handleConfirmMultiple = () => {
    if (isAnswered || selectedMultiple.length === 0) return;

    const targetList =
      currentQ.correctAnswers && currentQ.correctAnswers.length > 0
        ? currentQ.correctAnswers
        : currentQ.correctAnswer.split(",").map((s) => s.trim());

    const normTarget = targetList.map((s) => s.toLowerCase().trim()).sort();
    const normSelected = selectedMultiple.map((s) => s.toLowerCase().trim()).sort();

    const correct =
      normTarget.length === normSelected.length &&
      normTarget.every((val, idx) => val === normSelected[idx]);

    setIsAnswered(true);
    setIsCorrect(correct);

    if (correct) {
      awardPoints();
    } else {
      punishIncorrect();
    }
  };

  // 3. Reorder: Move Item Up/Down
  const handleMoveReorder = (idx: number, direction: "UP" | "DOWN") => {
    if (isAnswered) return;
    sound.playClick();
    const targetIdx = direction === "UP" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= reorderItems.length) return;

    const copy = [...reorderItems];
    const temp = copy[idx];
    copy[idx] = copy[targetIdx];
    copy[targetIdx] = temp;
    setReorderItems(copy);
  };

  // Submit Reorder
  const handleConfirmReorder = () => {
    if (isAnswered || reorderItems.length === 0) return;

    const targetOrder = currentQ.correctOrder || currentQ.options || [];
    const correct =
      targetOrder.length === reorderItems.length &&
      targetOrder.every((item, idx) => item.trim().toLowerCase() === reorderItems[idx].trim().toLowerCase());

    setIsAnswered(true);
    setIsCorrect(correct);

    if (correct) {
      awardPoints();
    } else {
      punishIncorrect();
    }
  };

  // 4. Range: Adjust Slider
  const handleAdjustRange = (delta: number) => {
    if (isAnswered) return;
    sound.playClick();
    const min = currentQ.rangeMin ?? 0;
    const max = currentQ.rangeMax ?? 100;
    const nextVal = Math.min(max, Math.max(min, sliderValue + delta));
    setSliderValue(nextVal);
  };

  // Submit Range Slider
  const handleConfirmRange = () => {
    if (isAnswered) return;

    const target = currentQ.rangeCorrect ?? (parseInt(currentQ.correctAnswer) || 0);
    const tolerance = currentQ.rangeTolerance ?? 0;
    const diff = Math.abs(sliderValue - target);
    const correct = diff <= tolerance;

    setIsAnswered(true);
    setIsCorrect(correct);

    if (correct) {
      // If exact hit without using tolerance, bonus points!
      awardPoints(diff === 0 ? 1.2 : 1.0);
    } else {
      punishIncorrect();
    }
  };

  // 5. Type Answer
  const handleConfirmTypeAnswer = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isAnswered || !typedAnswer.trim()) return;

    const inputNorm = typedAnswer.trim().toLowerCase();
    const primaryNorm = currentQ.correctAnswer.trim().toLowerCase();
    const acceptedNorm = (currentQ.acceptedAnswers || []).map((a) => a.trim().toLowerCase());

    const correct = inputNorm === primaryNorm || acceptedNorm.includes(inputNorm);

    setIsAnswered(true);
    setIsCorrect(correct);

    if (correct) {
      awardPoints();
    } else {
      punishIncorrect();
    }
  };

  // Save to PostgreSQL leaderboard on finish
  const saveLeaderboardScore = async (finalScore: number, accuracy: number, maxStreak: number) => {
    try {
      const res = await fetch("/api/leaderboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user?.id || null,
          username: playerName,
          roomId,
          roomTitle,
          format: "STANDARD",
          score: finalScore,
          accuracy,
          highestStreak: maxStreak,
        }),
      });
      const data = await res.json();
      setSavedStatus({
        saved: data.saved,
        message: data.message,
      });
    } catch {
      // ignore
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
      const finalScore = score + (isCorrect ? earnedPoints : 0);
      saveLeaderboardScore(finalScore, accuracy, highestStreak);
      onFinish?.(finalScore, accuracy);
    } else {
      const nextIdx = currentIndex + 1;
      setCurrentIndex(nextIdx);
      setSelectedOption(null);
      setSelectedMultiple([]);
      setTypedAnswer("");
      setIsAnswered(false);
      setIsCorrect(null);
      setTimeRemaining(questions[nextIdx]?.timeLimit || timePerQuestion);
    }
  };

  // Restart quiz
  const handleRestart = () => {
    sound.playClick();
    setCurrentIndex(0);
    setSelectedOption(null);
    setSelectedMultiple([]);
    setTypedAnswer("");
    setIsAnswered(false);
    setIsCorrect(null);
    setScore(0);
    setStreak(0);
    setHighestStreak(0);
    setCorrectCount(0);
    setIsFinished(false);
    setSavedStatus(null);
    setTimeRemaining(questions[0]?.timeLimit || timePerQuestion);
  };

  // Option theme palette
  const optionThemes = [
    { bg: "bg-[#FF8E8E] hover:bg-[#ff7a7a] text-black border-2 border-black shadow-[3px_4px_0px_#000]", shape: "▲" },
    { bg: "bg-[#70B4FF] hover:bg-[#5ca5f5] text-black border-2 border-black shadow-[3px_4px_0px_#000]", shape: "◆" },
    { bg: "bg-[#FFC069] hover:bg-[#ffb44d] text-black border-2 border-black shadow-[3px_4px_0px_#000]", shape: "●" },
    { bg: "bg-[#C7F284] hover:bg-[#bde672] text-black border-2 border-black shadow-[3px_4px_0px_#000]", shape: "■" },
    { bg: "bg-[#E0BBE4] hover:bg-[#d6a5dc] text-black border-2 border-black shadow-[3px_4px_0px_#000]", shape: "★" },
  ];

  // Dynamic Image Blur/Pixel reveal calculation linked to timer countdown
  const totalQTime = currentQ?.timeLimit || timePerQuestion;
  const timeProgress = Math.min(1, Math.max(0, timeRemaining / Math.max(totalQTime, 1))); // 1 -> 0
  const dynamicBlurPx = manualUnveilImage || isAnswered ? 0 : Math.round(timeProgress * 22);

  // --- GAME OVER VIEW ---
  if (isFinished) {
    const accuracy = Math.round((correctCount / totalQuestions) * 100);
    return (
      <div className="w-full max-w-2xl mx-auto py-8 px-4 flex flex-col items-center">
        <div className="w-full bg-[#FFFDF9] rounded-3xl p-8 border-[3px] border-black shadow-[6px_7px_0px_#000] flex flex-col items-center text-center animate-scaleUp">
          <div className="w-20 h-20 rounded-full bg-[#FFB74D] border-[2.5px] border-black flex items-center justify-center text-4xl shadow-[3px_3px_0px_#000] mb-4 animate-bounce">
            🏆
          </div>

          <span className="text-xs font-black uppercase tracking-widest text-black bg-[#C7F284] px-3.5 py-1 rounded-full border-2 border-black shadow-[1px_1px_0px_#000] mb-2">
            HOÀN THÀNH BÀI THI
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mb-1">{roomTitle}</h2>

          <div className="text-xs font-bold text-slate-600 mb-5">
            Thí sinh: <span className="text-black font-black underline">{playerName}</span>
            {!user && <span className="text-rose-600 ml-1.5">(Chưa đăng nhập)</span>}
          </div>

          {/* Big Score Card */}
          <div className="w-full grid grid-cols-3 gap-2 p-4 rounded-2xl bg-white border-2 border-black shadow-[3px_3px_0px_#000] mb-5">
            <div className="flex flex-col items-center">
              <span className="text-[10px] font-black text-slate-400 uppercase">Tổng điểm</span>
              <span className="text-2xl sm:text-3xl font-black text-[#B45309]">
                {score.toLocaleString()}
              </span>
            </div>
            <div className="flex flex-col items-center border-x-2 border-slate-200">
              <span className="text-[10px] font-black text-slate-400 uppercase">Chính xác</span>
              <span className="text-2xl sm:text-3xl font-black text-emerald-600">{accuracy}%</span>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-[10px] font-black text-slate-400 uppercase">Streak cao nhất</span>
              <span className="text-2xl sm:text-3xl font-black text-rose-500 flex items-center gap-1">
                🔥 {highestStreak}
              </span>
            </div>
          </div>

          {/* Saved Status Banner */}
          {savedStatus && (
            <div
              className={cn(
                "w-full p-4 rounded-2xl border-2 border-black shadow-[2px_2px_0px_#000] mb-6 text-left flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs",
                savedStatus.saved ? "bg-[#C7F284]/40 text-black" : "bg-[#FFA39E]/40 text-black"
              )}
            >
              <div className="flex items-start gap-2">
                {savedStatus.saved ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                ) : (
                  <ShieldAlert className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
                )}
                <span className="font-bold leading-relaxed">{savedStatus.message}</span>
              </div>

              {!user && (
                <button
                  onClick={() => openAuthModal("LOGIN")}
                  className="px-4 py-2 rounded-full bg-[#C7F284] text-black font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none shrink-0"
                >
                  Đăng nhập ngay
                </button>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 w-full">
            <button
              onClick={handleRestart}
              className="flex items-center gap-2 px-6 py-3 rounded-full bg-[#FFB74D] hover:bg-[#ffa726] text-black font-black text-xs border-2 border-black shadow-[2px_3px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
            >
              <RotateCcw className="w-4 h-4" /> Làm lại bài thi
            </button>
            <Link
              href="/leaderboard"
              className="flex items-center gap-1.5 px-6 py-3 rounded-full bg-[#C7F284] hover:bg-[#bde672] text-black font-black text-xs border-2 border-black shadow-[2px_3px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
            >
              <Trophy className="w-4 h-4" /> Bảng xếp hạng
            </Link>
            {onExit && (
              <button
                onClick={onExit}
                className="px-5 py-3 rounded-full bg-white text-slate-700 font-bold text-xs border-2 border-black shadow-[2px_2px_0px_#000] hover:bg-slate-50 transition-colors"
              >
                Rời phòng
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const timePercent = Math.round((timeRemaining / totalQTime) * 100);

  return (
    <div className="w-full max-w-4xl mx-auto py-4 px-4 flex flex-col gap-4">
      {/* Top Bar */}
      <div className="w-full bg-[#FFFDF9] rounded-3xl p-4 border-[2.5px] border-black shadow-[3px_4px_0px_#000] flex flex-wrap items-center justify-between gap-4">
        {/* Player Name */}
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-[#FFB74D] border-2 border-black shadow-[2px_2px_0px_#000] flex items-center justify-center font-black text-sm">
            {user ? user.avatar : "👤"}
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              {isEditingName && !user ? (
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    value={playerName}
                    onChange={(e) => {
                      setPlayerName(e.target.value);
                      setGuestName(e.target.value);
                    }}
                    onBlur={() => setIsEditingName(false)}
                    autoFocus
                    className="px-2 py-0.5 rounded-lg border-2 border-black text-xs font-black w-32"
                  />
                  <button
                    onClick={() => setIsEditingName(false)}
                    className="px-2 py-0.5 rounded bg-[#C7F284] text-black font-black text-[10px] border border-black"
                  >
                    Xong
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => !user && setIsEditingName(true)}
                  className="font-black text-xs text-slate-900 hover:underline flex items-center gap-1"
                  title={!user ? "Nhấn để đổi tên thí sinh" : "Tài khoản chính thức"}
                >
                  <span>{playerName}</span>
                  {!user && <span className="text-[10px] text-slate-400 font-normal">✎</span>}
                </button>
              )}
            </div>
            <span className="text-[10px] font-bold text-slate-400">
              {user ? "Đã đăng nhập (Sẽ lưu điểm)" : "Khách (Chưa lưu điểm)"}
            </span>
          </div>
        </div>

        {/* Counter, Score, Streak, Timer */}
        <div className="flex items-center gap-2.5">
          {streak > 1 && (
            <div className="flex items-center gap-1 px-3 py-1 rounded-full bg-[#FFA39E] border-2 border-black shadow-[2px_2px_0px_#000] text-black text-xs font-black animate-pulse">
              <Flame className="w-3.5 h-3.5 text-rose-600 fill-rose-600" />
              <span>x{streak} Streak!</span>
            </div>
          )}

          <div className="flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#FFC069] border-2 border-black shadow-[2px_2px_0px_#000]">
            <span className="text-xs font-black text-black">{score.toLocaleString()} đ</span>
          </div>

          <div className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border-2 border-black font-black text-xs">
            <span>
              {currentIndex + 1}/{totalQuestions}
            </span>
          </div>

          <div
            className={cn(
              "flex items-center gap-1 px-3 py-1.5 rounded-full border-2 border-black font-black text-xs transition-colors shadow-[2px_2px_0px_#000]",
              timeRemaining <= 4 ? "bg-[#FFA39E] text-rose-950 animate-pulse" : "bg-white text-black"
            )}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>{timeRemaining}s</span>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full h-2.5 bg-slate-200 rounded-full border-2 border-black overflow-hidden">
        <div
          className={cn(
            "h-full transition-all duration-1000 linear",
            timeRemaining <= 5 ? "bg-[#FFA39E]" : "bg-[#C7F284]"
          )}
          style={{ width: `${timePercent}%` }}
        />
      </div>

      {/* Main Question Card with Media */}
      <div className="w-full bg-white rounded-3xl p-6 sm:p-8 border-[2.5px] border-black shadow-[4px_5px_0px_#000] flex flex-col gap-4 text-center">
        {/* Top Badges */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <span className="text-xs font-black text-black bg-[#FFB74D] px-3 py-1 rounded-full border border-black shadow-[1px_1px_0px_#000]">
            {currentQ.category || "Tổng hợp"}
          </span>

          <span
            className={cn(
              "text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border border-black",
              qType === "MULTIPLE"
                ? "bg-[#70B4FF] text-black"
                : qType === "REORDER"
                ? "bg-[#FFB74D] text-black"
                : qType === "RANGE"
                ? "bg-[#E0BBE4] text-black"
                : qType === "TYPE_ANSWER"
                ? "bg-[#FFC069] text-black"
                : "bg-slate-100 text-slate-700"
            )}
          >
            {qType === "MULTIPLE"
              ? "Chọn nhiều đáp án"
              : qType === "REORDER"
              ? "Sắp xếp thứ tự"
              : qType === "RANGE"
              ? "Range số / Slider"
              : qType === "TYPE_ANSWER"
              ? "Gõ câu trả lời"
              : "Chọn 1 đáp án"}
          </span>

          <span className="text-xs font-black text-black bg-[#C7F284] px-2.5 py-1 rounded-full border border-black shadow-[1px_1px_0px_#000]">
            +{currentQ.points || 1000} đ
          </span>
        </div>

        {/* Media 1: Image with Blur / Pixel Progressive Reveal */}
        {currentQ.imageUrl && isValidImageUrl(currentQ.imageUrl) && (
          <div className="relative w-full max-h-72 rounded-2xl overflow-hidden border-2 border-black shadow-[3px_3px_0px_#000] mx-auto bg-slate-900 flex items-center justify-center p-1 group">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={currentQ.imageUrl}
              alt="Question Illustration"
              className={cn("max-h-72 w-full object-contain transition-all duration-700 ease-out")}
              style={{
                filter:
                  imageEffect === "BLUR"
                    ? `blur(${dynamicBlurPx}px)`
                    : imageEffect === "PIXEL"
                    ? `blur(${Math.ceil(timeProgress * 3) * 3}px) contrast(${manualUnveilImage || isAnswered ? 100 : 150}%)`
                    : undefined,
              }}
            />

            {/* Hint & Manual Unveil Button for blur/pixel effects */}
            {imageEffect !== "NONE" && !isAnswered && (
              <div className="absolute top-2 right-2 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setManualUnveilImage(!manualUnveilImage)}
                  className="px-2.5 py-1 rounded-full bg-white/90 hover:bg-white text-black text-[10px] font-black border border-black shadow flex items-center gap-1"
                >
                  <Eye className="w-3 h-3" />
                  {manualUnveilImage ? "Làm mờ lại" : "Mở rõ ảnh"}
                </button>
              </div>
            )}
            {imageEffect !== "NONE" && !manualUnveilImage && !isAnswered && (
              <span className="absolute bottom-2 left-2 bg-black/75 text-white text-[10px] font-mono px-2 py-0.5 rounded">
                Ảnh đang tự động mở rõ dần theo thời gian ({Math.round(timeRemaining)}s)
              </span>
            )}
          </div>
        )}

        {/* Media 2: YouTube Video Player (Max 30s playback & Autoplay with Controls Hidden) */}
        {youtubeEmbed && (
          <div className="flex flex-col gap-1 w-full max-w-2xl mx-auto">
            <div className="relative w-full aspect-video rounded-2xl overflow-hidden border-2 border-black shadow-[3px_3px_0px_#000] bg-black group">
              <iframe
                src={youtubeEmbed}
                title="YouTube Video"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                className="w-full h-full pointer-events-none"
              />
              {/* Invisible blocker layer prevents clicking/hovering on YouTube UI to show controls */}
              <div className="absolute inset-0 z-10 pointer-events-auto bg-transparent select-none" />

              {/* Custom Clean Audio Toggle */}
              <button
                type="button"
                onClick={() => setIsMuted(!isMuted)}
                className="absolute top-3 right-3 z-20 px-3 py-1.5 rounded-xl bg-black/80 hover:bg-black text-white text-xs font-black border border-white/20 backdrop-blur-md flex items-center gap-1.5 shadow-md transition-all active:scale-95"
              >
                {isMuted ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5 text-rose-400" />
                    <span>Bật âm thanh</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-[#C7F284]" />
                    <span>Đang phát tiếng</span>
                  </>
                )}
              </button>
            </div>
            <div className="text-[11px] font-bold text-slate-500 text-center">
              Clip phát từ {currentQ.youtubeStart || 0}s đến {currentQ.youtubeEnd || (currentQ.youtubeStart || 0) + 30}s (Tối đa 30s)
            </div>
          </div>
        )}

        {/* Question Text */}
        <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 leading-snug py-2">
          {currentQ.prompt}
        </h2>
      </div>

      {/* --- 5 INTERACTIVE GAMEPLAY VIEWS --- */}

      {/* 1. SINGLE CHOICE */}
      {qType === "SINGLE" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {currentQ.options?.map((option, idx) => {
            const theme = optionThemes[idx % optionThemes.length];
            const isSelected = selectedOption === option;
            const isCorrectAnswer =
              option.trim().toLowerCase() === currentQ.correctAnswer.trim().toLowerCase();

            let cardStyle = theme.bg;

            if (isAnswered) {
              if (isCorrectAnswer) {
                cardStyle =
                  "bg-[#C7F284] text-black border-[2.5px] border-black ring-4 ring-emerald-300 shadow-[4px_5px_0px_#000] scale-[1.01]";
              } else if (isSelected && !isCorrect) {
                cardStyle = "bg-[#FF8E8E] text-black border-[2.5px] border-black opacity-90";
              } else {
                cardStyle =
                  "bg-slate-100 text-slate-400 border-2 border-slate-300 opacity-40 cursor-not-allowed";
              }
            }

            return (
              <button
                key={idx}
                disabled={isAnswered}
                onClick={() => handleSelectSingle(option)}
                className={cn(
                  "p-5 rounded-2xl flex items-center gap-4 text-left font-black text-base transition-all duration-150 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none group",
                  cardStyle
                )}
              >
                <div className="w-10 h-10 rounded-xl bg-black/10 border border-black/20 flex items-center justify-center text-lg font-black shrink-0">
                  {theme.shape}
                </div>
                <span className="flex-1 leading-snug">{option}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* 2. MULTIPLE CHOICE */}
      {qType === "MULTIPLE" && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {currentQ.options?.map((option, idx) => {
              const isChecked = selectedMultiple.includes(option);
              const targetList =
                currentQ.correctAnswers && currentQ.correctAnswers.length > 0
                  ? currentQ.correctAnswers
                  : currentQ.correctAnswer.split(",").map((s) => s.trim());
              const isTargetAnswer = targetList.some(
                (t) => t.trim().toLowerCase() === option.trim().toLowerCase()
              );

              let cardStyle = isChecked
                ? "bg-[#70B4FF] text-black border-[2.5px] border-black ring-2 ring-black shadow-[3px_4px_0px_#000]"
                : "bg-white hover:bg-slate-50 text-black border-2 border-black shadow-[2px_3px_0px_#000]";

              if (isAnswered) {
                if (isTargetAnswer) {
                  cardStyle =
                    "bg-[#C7F284] text-black border-[2.5px] border-black ring-4 ring-emerald-300 shadow-[4px_5px_0px_#000]";
                } else if (isChecked && !isTargetAnswer) {
                  cardStyle = "bg-[#FF8E8E] text-black border-[2.5px] border-black";
                } else {
                  cardStyle = "bg-slate-100 text-slate-400 border-2 border-slate-300 opacity-40";
                }
              }

              return (
                <button
                  key={idx}
                  disabled={isAnswered}
                  onClick={() => handleToggleMultiple(option)}
                  className={cn(
                    "p-5 rounded-2xl flex items-center gap-4 text-left font-black text-base transition-all duration-150 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none",
                    cardStyle
                  )}
                >
                  <div className="w-8 h-8 rounded-lg bg-black/10 border border-black flex items-center justify-center text-sm font-black shrink-0">
                    {isChecked ? "✓" : String.fromCharCode(65 + idx)}
                  </div>
                  <span className="flex-1 leading-snug">{option}</span>
                </button>
              );
            })}
          </div>

          {!isAnswered && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                disabled={selectedMultiple.length === 0}
                onClick={handleConfirmMultiple}
                className="px-8 py-3.5 rounded-full bg-[#70B4FF] hover:bg-[#5ca5f5] text-black font-black text-sm border-2 border-black shadow-[3px_4px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all disabled:opacity-50 flex items-center gap-2"
              >
                <CheckSquare className="w-4 h-4" /> Xác nhận gửi đáp án ({selectedMultiple.length} đã chọn)
              </button>
            </div>
          )}
        </div>
      )}

      {/* 3. REORDER VIEW (Sắp Xếp Thứ Tự Chuẩn Quiz.com) */}
      {qType === "REORDER" && (
        <div className="w-full flex flex-col gap-3">
          <div className="text-xs font-black text-slate-700 text-center uppercase tracking-wider">
            Bấm các nút ▲ ▼ để hoán đổi vị trí sao cho đúng thứ tự:
          </div>

          <div className="flex flex-col gap-2.5">
            {reorderItems.map((item, idx) => (
              <div
                key={idx}
                className={cn(
                  "p-4 rounded-2xl border-2 border-black flex items-center justify-between gap-3 shadow-[2px_3px_0px_#000] transition-all",
                  isAnswered
                    ? isCorrect
                      ? "bg-[#C7F284]"
                      : "bg-[#FF8E8E]"
                    : "bg-white"
                )}
              >
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-xl bg-black text-white font-black text-sm flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <span className="font-black text-sm text-slate-900 leading-snug">{item}</span>
                </div>

                {!isAnswered && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveReorder(idx, "UP")}
                      className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-[#FFB74D] border-2 border-black font-black text-sm flex items-center justify-center disabled:opacity-30 active:scale-95 transition-all"
                      title="Lên trên"
                    >
                      ▲
                    </button>
                    <button
                      type="button"
                      disabled={idx === reorderItems.length - 1}
                      onClick={() => handleMoveReorder(idx, "DOWN")}
                      className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-[#FFB74D] border-2 border-black font-black text-sm flex items-center justify-center disabled:opacity-30 active:scale-95 transition-all"
                      title="Xuống dưới"
                    >
                      ▼
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {!isAnswered && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={handleConfirmReorder}
                className="px-8 py-3.5 rounded-full bg-[#FFB74D] hover:bg-[#ffa726] text-black font-black text-sm border-2 border-black shadow-[3px_4px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all flex items-center gap-2"
              >
                <ArrowUpDown className="w-4 h-4" /> Xác nhận thứ tự đã sắp xếp
              </button>
            </div>
          )}
        </div>
      )}

      {/* 4. RANGE VIEW (Thanh Trượt / Range Số Chuẩn Quiz.com) */}
      {qType === "RANGE" && (
        <div className="w-full bg-white rounded-3xl p-6 sm:p-8 border-[2.5px] border-black shadow-[4px_5px_0px_#000] flex flex-col gap-6">
          <div className="flex flex-col items-center gap-2">
            <span className="text-xs font-black text-slate-500 uppercase">
              Con số bạn đang chọn:
            </span>
            <div className="px-8 py-3 rounded-2xl bg-[#E0BBE4] border-[2.5px] border-black shadow-[3px_4px_0px_#000] text-4xl sm:text-5xl font-black text-slate-900 font-mono tracking-wider">
              {sliderValue}
            </div>
          </div>

          {/* Stepper Buttons (-10, -1, +1, +10) */}
          {!isAnswered && (
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => handleAdjustRange(-10)}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 border-2 border-black font-black text-xs shadow-[1px_2px_0px_#000]"
              >
                -10
              </button>
              <button
                type="button"
                onClick={() => handleAdjustRange(-1)}
                className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 border-2 border-black font-black text-xs shadow-[1px_2px_0px_#000] flex items-center justify-center"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleAdjustRange(1)}
                className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 border-2 border-black font-black text-xs shadow-[1px_2px_0px_#000] flex items-center justify-center"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleAdjustRange(10)}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 border-2 border-black font-black text-xs shadow-[1px_2px_0px_#000]"
              >
                +10
              </button>
            </div>
          )}

          {/* Range Slider */}
          <div className="flex flex-col gap-2">
            <input
              type="range"
              disabled={isAnswered}
              min={currentQ.rangeMin ?? 0}
              max={currentQ.rangeMax ?? 100}
              value={sliderValue}
              onChange={(e) => setSliderValue(parseInt(e.target.value) || 0)}
              className="w-full h-3 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-black border border-black"
            />
            <div className="flex justify-between text-xs font-black text-slate-500">
              <span>Min: {currentQ.rangeMin ?? 0}</span>
              <span>Max: {currentQ.rangeMax ?? 100}</span>
            </div>
          </div>

          {!isAnswered && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={handleConfirmRange}
                className="px-8 py-3.5 rounded-full bg-[#E0BBE4] hover:bg-[#d6a5dc] text-black font-black text-sm border-2 border-black shadow-[3px_4px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all flex items-center gap-2"
              >
                <Sliders className="w-4 h-4" /> Xác nhận con số {sliderValue}
              </button>
            </div>
          )}
        </div>
      )}

      {/* 5. TYPE ANSWER */}
      {qType === "TYPE_ANSWER" && (
        <div className="w-full bg-white rounded-3xl p-6 border-[2.5px] border-black shadow-[4px_5px_0px_#000] flex flex-col gap-3">
          <form onSubmit={handleConfirmTypeAnswer} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <input
                type="text"
                disabled={isAnswered}
                value={typedAnswer}
                onChange={(e) => setTypedAnswer(e.target.value)}
                autoFocus
                placeholder="Gõ câu trả lời của bạn..."
                className="w-full px-5 py-3.5 rounded-2xl bg-[#FFFDF9] border-2 border-black text-black font-black text-base focus:outline-none shadow-inner"
              />
            </div>
            {!isAnswered && (
              <button
                type="submit"
                disabled={!typedAnswer.trim()}
                className="px-7 py-3.5 rounded-2xl bg-[#C7F284] hover:bg-[#bde672] text-black font-black text-sm border-2 border-black shadow-[3px_4px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" /> Gửi câu trả lời
              </button>
            )}
          </form>

          {isAnswered && (
            <div className="text-xs font-bold text-slate-700 text-left pt-1">
              Câu trả lời của bạn: <span className="font-black text-black underline">{typedAnswer}</span>
            </div>
          )}
        </div>
      )}

      {/* Post-Answer Feedback Banner */}
      {isAnswered && (
        <div
          className={cn(
            "p-5 rounded-2xl border-[2.5px] border-black shadow-[4px_5px_0px_#000] flex flex-col sm:flex-row items-center justify-between gap-4 animate-scaleUp",
            isCorrect ? "bg-[#C7F284] text-black" : "bg-[#FF8E8E] text-black"
          )}
        >
          <div className="flex items-start gap-3">
            {isCorrect ? (
              <CheckCircle2 className="w-6 h-6 text-black shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-6 h-6 text-black shrink-0 mt-0.5" />
            )}
            <div>
              <div className="text-sm font-black flex items-center gap-2">
                <span>{isCorrect ? "CHÍNH XÁC!" : "CHƯA CHÍNH XÁC!"}</span>
                {isCorrect && (
                  <span className="text-xs bg-white text-black px-2 py-0.5 rounded-full border border-black font-black">
                    +{earnedPoints} điểm
                  </span>
                )}
              </div>
              <p className="text-xs font-semibold text-slate-800 mt-1 leading-relaxed">
                {isCorrect
                  ? currentQ.explanation || "Xuất sắc! Bạn đã trả lời hoàn toàn chính xác."
                  : qType === "RANGE"
                  ? `Đáp án đúng là ${currentQ.rangeCorrect ?? currentQ.correctAnswer} (Chấp nhận sai số ±${currentQ.rangeTolerance ?? 0}). ${currentQ.explanation || ""}`
                  : qType === "REORDER"
                  ? `Thứ tự đúng là: ${(currentQ.correctOrder || currentQ.options || []).join(" ➔ ")}. ${currentQ.explanation || ""}`
                  : `Đáp án đúng là: ${
                      currentQ.correctAnswers && currentQ.correctAnswers.length > 0
                        ? currentQ.correctAnswers.join(", ")
                        : currentQ.correctAnswer
                    }. ${currentQ.explanation || ""}`}
              </p>
            </div>
          </div>

          <button
            onClick={handleNext}
            className="flex items-center gap-2 px-6 py-3 rounded-full bg-white text-black font-black text-sm border-2 border-black shadow-[2px_3px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none shrink-0 transition-transform"
          >
            {currentIndex + 1 >= totalQuestions ? "Xem kết quả" : "Câu tiếp theo"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
