"use client";

import React, { useState, useEffect } from "react";
import { useGameStore } from "@/features/game/stores/useGameStore";
import { Flag, Star, Bell, Clock, Play, ArrowRight, Award, AlertTriangle, CheckCircle2, XCircle, Sparkles } from "lucide-react";
import { sound } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { QuizMediaDisplay } from "@/components/common/QuizMediaDisplay";
import { AvatarDisplay } from "@/features/rooms/components/AvatarDisplay";

export const VeDichRoundView: React.FC = () => {
  const currentRound = useGameStore((s) => s.currentRound);
  const questions = useGameStore((s) => s.questions);
  const currentQuestionIndex = useGameStore((s) => s.currentQuestionIndex);
  const timeRemaining = useGameStore((s) => s.timeRemaining);
  const isTimerRunning = useGameStore((s) => s.isTimerRunning);
  const players = useGameStore((s) => s.players);
  const isStarOfHopeActive = useGameStore((s) => s.isStarOfHopeActive);

  const startTimer = useGameStore((s) => s.startTimer);
  const tickTimer = useGameStore((s) => s.tickTimer);
  const nextQuestion = useGameStore((s) => s.nextQuestion);
  const toggleStarOfHope = useGameStore((s) => s.toggleStarOfHope);
  const updatePlayerScore = useGameStore((s) => s.updatePlayerScore);
  const resolveBuzzerSteal = useGameStore((s) => s.resolveBuzzerSteal);
  const setRound = useGameStore((s) => s.setRound);

  const roundQuestions = questions.filter((q) => q.round === currentRound);
  const currentQ = roundQuestions[currentQuestionIndex];

  // Prioritized contestant: 1 player gets prioritized per question in round 4
  const prioritizedPlayerIndex = currentQuestionIndex % Math.max(1, players.length);
  const prioritizedPlayer = players[prioritizedPlayerIndex];

  // Turn state
  const [phase, setPhase] = useState<"PRIORITIZED_TURN" | "BUZZER_WINDOW" | "STEALER_ANSWERING" | "FINISHED">("PRIORITIZED_TURN");
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [stealerPlayerId, setStealerPlayerId] = useState<string | null>(null);
  const [stealerOption, setStealerOption] = useState<string | null>(null);
  const [resultMessage, setResultMessage] = useState<string | null>(null);

  // Reset when question changes
  useEffect(() => {
    setPhase("PRIORITIZED_TURN");
    setSelectedOption(null);
    setStealerPlayerId(null);
    setStealerOption(null);
    setResultMessage(null);
  }, [currentQuestionIndex]);

  // General Timer interval hook
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isTimerRunning && phase !== "FINISHED") {
      interval = setInterval(() => {
        tickTimer();
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTimerRunning, phase, tickTimer]);

  // Handle Prioritized Contestant choosing an answer
  const handlePrioritizedAnswer = (option: string) => {
    if (phase !== "PRIORITIZED_TURN" || !currentQ || !prioritizedPlayer) return;
    sound.playClick();
    setSelectedOption(option);

    const isCorrect = option.trim().toLowerCase() === currentQ.correctAnswer.trim().toLowerCase();
    const basePts = currentQ.points || 20;

    if (isCorrect) {
      sound.playCorrect();
      const earned = isStarOfHopeActive ? basePts * 2 : basePts;
      updatePlayerScore(prioritizedPlayer.id, earned);
      setPhase("FINISHED");
      setResultMessage(
        `🎉 ${prioritizedPlayer.name} trả lời CHÍNH XÁC! Nhận +${earned} điểm${isStarOfHopeActive ? " (Ngôi Sao Hy Vọng x2)" : ""}!`
      );
    } else {
      sound.playWrong();
      if (isStarOfHopeActive) {
        updatePlayerScore(prioritizedPlayer.id, -basePts);
      }
      // Open buzzer window for other 3 contestants
      setPhase("BUZZER_WINDOW");
      setResultMessage(
        `❌ ${prioritizedPlayer.name} trả lời chưa chính xác${isStarOfHopeActive ? ` (bị trừ -${basePts}đ vì Ngôi Sao Hy Vọng)` : ""}. Chuông giành quyền cướp điểm mở cho 3 thí sinh còn lại!`
      );
    }
  };

  // Prioritized player times out or passes
  const handlePrioritizedTimeout = () => {
    if (phase !== "PRIORITIZED_TURN" || !currentQ || !prioritizedPlayer) return;
    sound.playWrong();
    const basePts = currentQ.points || 20;
    if (isStarOfHopeActive) {
      updatePlayerScore(prioritizedPlayer.id, -basePts);
    }
    setPhase("BUZZER_WINDOW");
    setResultMessage(
      `⏱️ ${prioritizedPlayer.name} hết thời gian trả lời. Chuông cướp điểm đã mở cho 3 thí sinh còn lại!`
    );
  };

  // Another contestant buzzes in to steal
  const handleStealerBuzzer = (stealerId: string) => {
    if (phase !== "BUZZER_WINDOW") return;
    sound.playBuzzer();
    setStealerPlayerId(stealerId);
    setPhase("STEALER_ANSWERING");
    const stealer = players.find((p) => p.id === stealerId);
    setResultMessage(`🔔 ${stealer?.name} đã bấm chuông giành quyền cướp điểm! Chọn đáp án bên dưới:`);
  };

  // Stealer submits their answer
  const handleStealerAnswer = (option: string) => {
    if (phase !== "STEALER_ANSWERING" || !currentQ || !prioritizedPlayer || !stealerPlayerId) return;
    sound.playClick();
    setStealerOption(option);

    const isCorrect = option.trim().toLowerCase() === currentQ.correctAnswer.trim().toLowerCase();
    const basePts = currentQ.points || 20;
    const stealer = players.find((p) => p.id === stealerPlayerId);

    if (isCorrect) {
      // RULE: Points are taken directly from prioritized player and given to stealer!
      resolveBuzzerSteal(stealerPlayerId, prioritizedPlayer.id, true, basePts);
      setPhase("FINISHED");
      setResultMessage(
        `🎉 ${stealer?.name} CƯỚP ĐIỂM THÀNH CÔNG! Được cộng +${basePts}đ lấy trực tiếp từ ${prioritizedPlayer.name} (-${basePts}đ)!`
      );
    } else {
      // Stealer loses 50%
      const penalty = Math.round(basePts / 2);
      resolveBuzzerSteal(stealerPlayerId, prioritizedPlayer.id, false, basePts);
      setPhase("FINISHED");
      setResultMessage(
        `❌ ${stealer?.name} trả lời SAI! Bị trừ 50% số điểm (-${penalty}đ). ${prioritizedPlayer.name} không bị trừ thêm.`
      );
    }
  };

  // Host skips buzzer if no one buzzes
  const handleSkipBuzzer = () => {
    sound.playClick();
    setPhase("FINISHED");
    setResultMessage(`Không có thí sinh nào bấm chuông cướp điểm. Đáp án đúng là: ${currentQ?.correctAnswer}`);
  };

  if (!currentQ) {
    return (
      <div className="p-8 text-center bg-white rounded-3xl border border-sky-100 shadow-xl flex flex-col items-center">
        <Award className="w-16 h-16 text-amber-500 mb-3 animate-bounce" />
        <h3 className="text-xl font-black text-slate-900 mb-2">
          ĐÃ HOÀN THÀNH 4 VÒNG THI ĐƯỜNG LÊN ĐỈNH OLYMPIA!
        </h3>
        <p className="text-sm text-slate-600 max-w-md mb-6">
          Các nhà leo núi đã xuất sắc hoàn thành trọn vẹn 4 vòng thi đầy kịch tính. Hãy cùng bước vào Bục Vinh Danh và trao Vòng Nguyệt Quế 3D!
        </p>
        <button
          onClick={() => setRound("FINISHED")}
          className="px-6 py-3 rounded-2xl bg-black hover:bg-slate-800 text-[#C7F284] font-black text-sm shadow-[4px_4px_0px_#000] hover:scale-105 transition-all flex items-center gap-2"
        >
          🏆 Tiến vào Bục Vinh Danh 3D <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  const stealerContestant = players.find((p) => p.id === stealerPlayerId);

  return (
    <div className="w-full bg-white rounded-3xl p-6 border-2 border-black shadow-[4px_5px_0px_#000] flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-black pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-xl bg-black text-[#C7F284] font-black text-xs uppercase tracking-wider">
              Vòng 4: Về Đích
            </span>
            <span className="text-xs font-black text-slate-700">
              Gói câu hỏi: <strong className="text-amber-600 font-black">{currentQ.points || 20} điểm</strong> • Câu {currentQuestionIndex + 1}/{roundQuestions.length}
            </span>
          </div>
          <p className="text-[11px] font-bold text-slate-500 mt-1">
            ⚡ Luật chơi: Thí sinh ưu tiên trả lời trước. Nếu không trả lời được, 3 thí sinh còn lại bấm chuông cướp điểm. <strong>Nếu cướp đúng, điểm lấy trực tiếp từ người ưu tiên!</strong> Nếu cướp sai, người cướp bị trừ 50% điểm.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {/* Star of Hope Toggle Button */}
          <button
            type="button"
            onClick={toggleStarOfHope}
            disabled={phase !== "PRIORITIZED_TURN"}
            className={cn(
              "flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-black transition-all border-2 border-black shadow-[2px_2px_0px_#000]",
              isStarOfHopeActive
                ? "bg-[#FFD54F] text-black animate-pulse"
                : "bg-white text-slate-700 hover:bg-slate-100"
            )}
          >
            <Star className={cn("w-3.5 h-3.5", isStarOfHopeActive ? "fill-amber-600 text-amber-800" : "text-slate-400")} />
            <span>{isStarOfHopeActive ? "Đang bật Ngôi Sao Hy Vọng (x2)" : "Bật Ngôi Sao Hy Vọng"}</span>
          </button>

          {/* Timer Display */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border-2 border-black font-black text-xs shadow-[1px_1px_0px_#000]">
            <Clock className="w-3.5 h-3.5" />
            <span>{timeRemaining}s</span>
          </div>

          {!isTimerRunning && phase === "PRIORITIZED_TURN" && (
            <button
              onClick={() => {
                sound.playClick();
                startTimer(currentQ.timeLimit || 20);
              }}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#C7F284] hover:bg-[#b6e56e] text-black font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000]"
            >
              <Play className="w-3.5 h-3.5" /> Bắt đầu đếm giờ
            </button>
          )}

          {phase === "PRIORITIZED_TURN" && (
            <button
              onClick={handlePrioritizedTimeout}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs border border-slate-300"
            >
              Bỏ qua / Hết giờ
            </button>
          )}

          {phase === "BUZZER_WINDOW" && (
            <button
              onClick={handleSkipBuzzer}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs border border-slate-300"
            >
              Không ai bấm chuông
            </button>
          )}

          {phase === "FINISHED" && (
            <button
              onClick={nextQuestion}
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-black hover:bg-slate-800 text-[#C7F284] font-black text-xs shadow-[2px_2px_0px_#000]"
            >
              Lượt thi tiếp theo <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Prioritized Contestant Banner */}
      <div className="p-4 rounded-2xl bg-[#FFD54F]/40 border-2 border-black flex items-center justify-between shadow-[2px_2px_0px_#000]">
        <div className="flex items-center gap-2.5">
          <AvatarDisplay avatar={prioritizedPlayer?.avatar} size="sm" />
          <div>
            <div className="text-[10px] font-black uppercase text-slate-600">
              Thí sinh được ưu tiên trả lời (Lượt thi chính):
            </div>
            <div className="text-sm font-black text-slate-900">
              {prioritizedPlayer?.name} • Hiện có: <strong>{prioritizedPlayer?.score} điểm</strong>
            </div>
          </div>
        </div>

        {isStarOfHopeActive && (
          <div className="flex items-center gap-1 px-3 py-1 rounded-xl bg-[#FFD54F] border-2 border-black text-black font-black text-xs shadow-[1px_1px_0px_#000] animate-pulse">
            <Star className="w-4 h-4 fill-black text-black" />
            <span>NGÔI SAO HY VỌNG (+{currentQ.points * 2}đ / -{currentQ.points}đ)</span>
          </div>
        )}
      </div>

      {/* Main Question */}
      <div className="bg-slate-50 p-6 rounded-2xl border-2 border-black flex flex-col gap-3 shadow-inner">
        <div className="flex items-center justify-between text-xs font-black uppercase text-slate-500">
          <span>Câu hỏi:</span>
          <span>{currentQ.points || 20} Điểm</span>
        </div>
        <QuizMediaDisplay question={currentQ} />
        <h3 className="text-base sm:text-lg md:text-xl font-black text-slate-900 leading-snug">
          {currentQ.prompt}
        </h3>
      </div>

      {/* Status Feedback Banner */}
      {resultMessage && (
        <div
          className={cn(
            "p-4 rounded-2xl border-2 border-black text-xs font-black flex items-center gap-2.5 shadow-[2px_2px_0px_#000]",
            phase === "FINISHED" && resultMessage.includes("CHÍNH XÁC")
              ? "bg-[#C7F284] text-black"
              : phase === "FINISHED" && resultMessage.includes("CƯỚP ĐIỂM THÀNH CÔNG")
              ? "bg-[#C7F284] text-black"
              : phase === "BUZZER_WINDOW" || phase === "STEALER_ANSWERING"
              ? "bg-amber-100 text-amber-950"
              : "bg-rose-100 text-rose-950"
          )}
        >
          <Bell className="w-4 h-4 shrink-0 text-red-600 animate-bounce" />
          <span>{resultMessage}</span>
        </div>
      )}

      {/* PHASE 1: Prioritized Contestant Options Area */}
      {phase === "PRIORITIZED_TURN" && (
        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-black uppercase text-slate-500 tracking-wider">
            Thí sinh ưu tiên ({prioritizedPlayer?.name}) chọn đáp án:
          </span>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {currentQ.options?.map((option, idx) => {
              const letter = String.fromCharCode(65 + idx);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handlePrioritizedAnswer(option)}
                  className="flex items-center gap-3 p-3.5 rounded-2xl border-2 border-black bg-white hover:bg-slate-50 text-slate-900 transition-all font-black text-xs sm:text-sm text-left shadow-[2px_2px_0px_#000] active:translate-y-0.5"
                >
                  <div className="w-7 h-7 rounded-xl bg-black text-white flex items-center justify-center font-black text-xs shrink-0">
                    {letter}
                  </div>
                  <span className="flex-1 font-extrabold">{option}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* PHASE 2: Buzzer Window for other 3 Contestants */}
      {phase === "BUZZER_WINDOW" && (
        <div className="p-5 rounded-2xl bg-red-50 border-2 border-black flex flex-col gap-3 shadow-[3px_3px_0px_#000] animate-scaleUp">
          <div className="flex items-center gap-2 text-red-800 text-xs font-black uppercase">
            <AlertTriangle className="w-4 h-4 text-red-600" />
            Cơ hội bấm chuông cướp điểm cho 3 thí sinh còn lại (Điểm cướp được lấy trực tiếp từ người ưu tiên):
          </div>

          <div className="grid grid-cols-3 gap-3">
            {players
              .filter((p) => p.id !== prioritizedPlayer?.id)
              .map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleStealerBuzzer(p.id)}
                  className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl bg-white border-2 border-black hover:bg-red-500 hover:text-white text-slate-900 transition-all shadow-[2px_2px_0px_#000] active:translate-y-0.5 group"
                >
                  <AvatarDisplay avatar={p.avatar} size="sm" />
                  <span className="text-xs font-black truncate max-w-full">{p.name} ({p.score}đ)</span>
                  <div className="w-full py-1 rounded-xl bg-red-100 group-hover:bg-black group-hover:text-[#C7F284] text-red-700 font-black text-[10px] uppercase flex items-center justify-center gap-1 border border-red-300">
                    <Bell className="w-3 h-3" /> CƯỚP ĐIỂM
                  </div>
                </button>
              ))}
          </div>
        </div>
      )}

      {/* PHASE 3: Stealer Answering */}
      {phase === "STEALER_ANSWERING" && (
        <div className="p-5 rounded-2xl bg-amber-50 border-2 border-black flex flex-col gap-3 shadow-[3px_3px_0px_#000]">
          <span className="text-xs font-black uppercase text-slate-800 flex items-center gap-2">
            <Bell className="w-4 h-4 text-red-600 animate-bounce" />
            Thí sinh {stealerContestant?.name} đang trả lời cướp điểm:
          </span>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {currentQ.options?.map((option, idx) => {
              const letter = String.fromCharCode(65 + idx);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleStealerAnswer(option)}
                  className="flex items-center gap-3 p-3.5 rounded-2xl border-2 border-black bg-white hover:bg-slate-50 text-slate-900 transition-all font-black text-xs sm:text-sm text-left shadow-[2px_2px_0px_#000] active:translate-y-0.5"
                >
                  <div className="w-7 h-7 rounded-xl bg-black text-white flex items-center justify-center font-black text-xs shrink-0">
                    {letter}
                  </div>
                  <span className="flex-1 font-extrabold">{option}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* PHASE 4: Finished Question Explanation & Summary */}
      {phase === "FINISHED" && (
        <div className="flex flex-col gap-3">
          <div className="p-4 rounded-2xl bg-slate-100 border-2 border-black flex items-start gap-2.5 text-xs text-slate-800 shadow-[2px_2px_0px_#000]">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-black text-black">Đáp án chính xác: {currentQ.correctAnswer}.</span>{" "}
              {currentQ.explanation}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
