"use client";

import React, { useEffect } from "react";
import { Question } from "@/features/questions/types";
import { CheckCircle2, XCircle, ArrowRight, Lightbulb, Clock, FastForward } from "lucide-react";
import { cn } from "@/lib/utils";
import { AvatarDisplay } from "@/features/rooms/components/AvatarDisplay";
import { sound } from "@/lib/sound";
import { playConfetti } from "@/lib/utils";

interface AnswerRevealViewProps {
  questionIndex: number;
  totalQuestions: number;
  question: Question;
  players: any[];
  currentPlayerId: string;
  currentPlayerName: string;
  answers: Record<
    string,
    {
      answer: any;
      isCorrect: boolean;
      points: number;
      timeTaken: number;
    }
  >;
  secondsLeft: number;
  isHost: boolean;
  pinCode?: string;
  roomTitle?: string;
  onNext: () => void;
}

export const AnswerRevealView: React.FC<AnswerRevealViewProps> = ({
  questionIndex,
  totalQuestions,
  question,
  players,
  currentPlayerId,
  currentPlayerName,
  answers,
  secondsLeft,
  isHost,
  pinCode,
  roomTitle,
  onNext,
}) => {
  const myAnswerKey = currentPlayerId || currentPlayerName || "";
  const myRecord = answers[myAnswerKey];
  const isMeCorrect = Boolean(myRecord?.isCorrect);
  const myPoints = myRecord?.points || 0;

  // Play sound and confetti once when reveal mounts
  useEffect(() => {
    if (myRecord) {
      if (myRecord.isCorrect) {
        sound.playCorrect();
        playConfetti();
      } else {
        sound.playWrong();
      }
    }
  }, []);

  // Classify contestants into Correct (🟢) and Wrong (🔴)
  const correctPlayers: { player: any; points: number }[] = [];
  const wrongPlayers: { player: any; answerText?: string }[] = [];

  players.forEach((p) => {
    const pAns = answers[p.id] || answers[p.name];
    if (pAns && pAns.isCorrect) {
      correctPlayers.push({ player: p, points: pAns.points });
    } else {
      wrongPlayers.push({
        player: p,
        answerText: pAns?.answer ? String(pAns.answer) : undefined,
      });
    }
  });

  const qType = question.type || "SINGLE";

  return (
    <div className="w-full min-h-[600px] bg-[#FFFDF9] rounded-3xl border-[3px] border-black shadow-[5px_6px_0px_#000] p-4 sm:p-6 flex flex-col justify-between relative overflow-hidden select-none animate-fadeIn">
      {/* Top Header */}
      <div className="w-full flex items-center justify-between border-b-2 border-black/10 pb-3 gap-3 flex-wrap">
        <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
          <span className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
            QUIZ<span className="text-[#10B981]">.com</span>
          </span>
          {pinCode && (
            <span className="text-xs sm:text-sm font-mono font-black text-slate-700 bg-white px-2.5 py-0.5 rounded-lg border border-black shadow-[1px_1px_0px_#000]">
              PIN {pinCode}
            </span>
          )}
          {roomTitle && (
            <span className="text-xs sm:text-sm font-black text-slate-800 truncate max-w-[200px] sm:max-w-xs">
              {roomTitle}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <span className="text-xs sm:text-sm font-black text-slate-800 bg-white px-3 py-1 rounded-full border border-black shadow-[1px_1px_0px_#000]">
            Câu {questionIndex + 1}/{totalQuestions}
          </span>

          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 border border-black font-mono font-black text-xs text-amber-950">
            <Clock className="w-3.5 h-3.5" />
            <span>{secondsLeft}s</span>
          </div>

          {isHost && (
            <button
              type="button"
              onClick={onNext}
              className="flex items-center gap-1 px-3 py-1 rounded-full bg-[#C7F284] hover:bg-[#bde672] text-black font-black text-xs border border-black shadow-[1.5px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] transition-all"
              title="Xem bảng xếp hạng ngay"
            >
              <span>Bảng điểm</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Main Center Content */}
      <div className="flex-1 flex flex-col gap-4 py-4 max-w-3xl mx-auto w-full">
        {/* Personal Result Callout */}
        <div
          className={cn(
            "p-4 rounded-2xl border-2 border-black shadow-[3px_4px_0px_#000] flex items-center justify-between gap-3 animate-scaleUp",
            isMeCorrect ? "bg-[#C7F284] text-black" : "bg-[#FFA39E] text-black"
          )}
        >
          <div className="flex items-center gap-3">
            {isMeCorrect ? (
              <CheckCircle2 className="w-7 h-7 text-black shrink-0" />
            ) : (
              <XCircle className="w-7 h-7 text-black shrink-0" />
            )}
            <div>
              <div className="font-black text-base">
                {isMeCorrect ? "BẠN ĐÃ TRẢ LỜI CHÍNH XÁC!" : "BẠN CHƯA CHÍNH XÁC VÒNG NÀY!"}
              </div>
              <div className="text-xs font-semibold text-slate-800">
                {isMeCorrect
                  ? `Xuất sắc! Bạn nhận được +${myPoints} điểm vào tổng điểm.`
                  : "Đừng nản lòng, hãy cố gắng ở câu hỏi tiếp theo nhé!"}
              </div>
            </div>
          </div>
          {isMeCorrect && (
            <span className="font-mono font-black text-sm bg-black text-[#C7F284] px-3 py-1 rounded-xl shrink-0">
              +{myPoints} đ
            </span>
          )}
        </div>

        {/* Question Prompt */}
        <div className="text-center py-1">
          <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 bg-slate-100 px-3 py-1 rounded-full border border-black">
            Đáp án câu hỏi
          </span>
          <h3 className="text-lg sm:text-xl font-black text-slate-900 mt-2 leading-snug">
            {question.prompt}
          </h3>
        </div>

        {/* Question Correct Answer Display */}
        <div className="w-full">
          {qType === "SINGLE" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {question.options?.map((option, idx) => {
                const isCorrect =
                  option.trim().toLowerCase() === question.correctAnswer.trim().toLowerCase();
                const isMyChoice =
                  myRecord?.answer &&
                  String(myRecord.answer).trim().toLowerCase() === option.trim().toLowerCase();

                return (
                  <div
                    key={idx}
                    className={cn(
                      "p-3.5 rounded-2xl border-2 border-black flex items-center justify-between gap-3 shadow-[2px_3px_0px_#000] font-black text-sm transition-all",
                      isCorrect
                        ? "bg-[#C7F284] text-black ring-4 ring-emerald-300 scale-[1.01]"
                        : isMyChoice
                        ? "bg-[#FFA39E] text-black"
                        : "bg-slate-50 text-slate-400 opacity-50 border-slate-300"
                    )}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <span className="w-7 h-7 rounded-lg bg-black/10 border border-black/20 flex items-center justify-center text-xs shrink-0">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="truncate">{option}</span>
                    </div>
                    {isCorrect && (
                      <span className="text-[10px] font-black uppercase bg-black text-white px-2 py-0.5 rounded-full shrink-0">
                        Đáp án đúng ✓
                      </span>
                    )}
                    {!isCorrect && isMyChoice && (
                      <span className="text-[10px] font-black uppercase bg-rose-700 text-white px-2 py-0.5 rounded-full shrink-0">
                        Bạn đã chọn ✗
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {qType === "MULTIPLE" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {question.options?.map((option, idx) => {
                const targetList =
                  question.correctAnswers && question.correctAnswers.length > 0
                    ? question.correctAnswers
                    : question.correctAnswer.split(",").map((s) => s.trim());
                const isTarget = targetList.some(
                  (t) => t.trim().toLowerCase() === option.trim().toLowerCase()
                );
                const isMyPick =
                  Array.isArray(myRecord?.answer) &&
                  myRecord.answer.some(
                    (a: any) => String(a).trim().toLowerCase() === option.trim().toLowerCase()
                  );

                return (
                  <div
                    key={idx}
                    className={cn(
                      "p-3.5 rounded-2xl border-2 border-black flex items-center justify-between gap-3 shadow-[2px_3px_0px_#000] font-black text-sm",
                      isTarget
                        ? "bg-[#C7F284] text-black ring-4 ring-emerald-300"
                        : isMyPick
                        ? "bg-[#FFA39E] text-black"
                        : "bg-slate-50 text-slate-400 opacity-50 border-slate-300"
                    )}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <span className="w-7 h-7 rounded-lg bg-black/10 border border-black/20 flex items-center justify-center text-xs shrink-0">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="truncate">{option}</span>
                    </div>
                    {isTarget && (
                      <span className="text-[10px] font-black uppercase bg-black text-white px-2 py-0.5 rounded-full shrink-0">
                        Đúng ✓
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {qType === "REORDER" && (
            <div className="p-4 rounded-2xl bg-[#E8FBD9] border-2 border-black shadow-[2px_3px_0px_#000] flex flex-col gap-2">
              <span className="text-xs font-black uppercase text-emerald-950">
                Thứ tự chính xác:
              </span>
              <div className="flex flex-wrap items-center gap-2 font-black text-sm text-slate-900">
                {(question.correctOrder || question.options || []).map((item, idx, arr) => (
                  <React.Fragment key={idx}>
                    <span className="px-3 py-1 rounded-xl bg-white border-2 border-black shadow-[1px_1px_0px_#000]">
                      {idx + 1}. {item}
                    </span>
                    {idx < arr.length - 1 && <span className="text-base font-black">➔</span>}
                  </React.Fragment>
                ))}
              </div>
            </div>
          )}

          {qType === "RANGE" && (
            <div className="p-4 rounded-2xl bg-[#E8FBD9] border-2 border-black shadow-[2px_3px_0px_#000] flex items-center justify-between">
              <div>
                <span className="text-xs font-black uppercase text-emerald-950 block">
                  Đáp án chuẩn xác:
                </span>
                <span className="text-3xl font-black font-mono text-slate-900">
                  {question.rangeCorrect ?? question.correctAnswer}
                </span>
                <span className="text-xs font-bold text-slate-600 ml-2">
                  (Dung sai cho phép: ±{question.rangeTolerance ?? 0})
                </span>
              </div>
              {myRecord && (
                <div className="text-right">
                  <span className="text-xs font-bold text-slate-500 block">Bạn đã chọn:</span>
                  <span className="text-2xl font-black font-mono text-slate-900">
                    {myRecord.answer}
                  </span>
                </div>
              )}
            </div>
          )}

          {qType === "TYPE_ANSWER" && (
            <div className="p-4 rounded-2xl bg-[#E8FBD9] border-2 border-black shadow-[2px_3px_0px_#000] flex flex-col gap-1.5">
              <span className="text-xs font-black uppercase text-emerald-950">Đáp án đúng:</span>
              <div className="text-xl font-black text-slate-900">
                {question.correctAnswer}
                {question.acceptedAnswers && question.acceptedAnswers.length > 0 && (
                  <span className="text-xs font-normal text-slate-600 ml-2">
                    (Chấp nhận thêm: {question.acceptedAnswers.join(", ")})
                  </span>
                )}
              </div>
              {myRecord?.answer && (
                <div className="text-xs font-bold text-slate-600 pt-1">
                  Bạn đã nhập: <strong className="text-black underline">{myRecord.answer}</strong>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Explanation Card */}
        {question.explanation && (
          <div className="p-3.5 rounded-2xl bg-amber-50 border-2 border-black shadow-[2px_2px_0px_#000] flex items-start gap-2.5 text-xs text-amber-950 font-bold">
            <Lightbulb className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <strong className="font-black text-black">Giải thích: </strong>
              {question.explanation}
            </div>
          </div>
        )}

        {/* --- DANH SÁCH AI TRẢ LỜI ĐÚNG / AI TRẢ LỜI SAI --- */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
          {/* 🟢 Column: Trả lời đúng */}
          <div className="rounded-2xl bg-[#E8FBD9] border-2 border-black p-3.5 shadow-[2px_3px_0px_#000] flex flex-col gap-2">
            <div className="flex items-center justify-between border-b border-black/10 pb-1.5">
              <span className="text-xs font-black text-emerald-950 flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
                Trả lời đúng ({correctPlayers.length})
              </span>
            </div>

            {correctPlayers.length === 0 ? (
              <div className="text-xs font-bold text-slate-500 py-3 text-center italic">
                Chưa có ai trả lời đúng
              </div>
            ) : (
              <div className="flex flex-col gap-1.5 max-h-40 overflow-y-auto pr-1">
                {correctPlayers.map(({ player, points }) => {
                  const isMe =
                    player.id === currentPlayerId || player.name === currentPlayerName;
                  return (
                    <div
                      key={player.id}
                      className="px-3 py-1.5 rounded-xl bg-white border border-black flex items-center justify-between text-xs font-black shadow-[1px_1px_0px_#000]"
                    >
                      <div className="flex items-center gap-2 truncate">
                        <AvatarDisplay avatar={player.avatar} size="sm" />
                        <span className="truncate">{player.name}</span>
                        {isMe && (
                          <span className="text-[9px] bg-black text-white px-1.5 py-0.2 rounded">
                            Bạn
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-emerald-700 shrink-0">+{points} đ</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 🔴 Column: Trả lời sai / Hết giờ */}
          <div className="rounded-2xl bg-[#FFEAEA] border-2 border-black p-3.5 shadow-[2px_3px_0px_#000] flex flex-col gap-2">
            <div className="flex items-center justify-between border-b border-black/10 pb-1.5">
              <span className="text-xs font-black text-rose-950 flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-600 inline-block" />
                Trả lời sai / Hết giờ ({wrongPlayers.length})
              </span>
            </div>

            {wrongPlayers.length === 0 ? (
              <div className="text-xs font-bold text-emerald-700 py-3 text-center italic">
                Tất cả thí sinh đều trả lời đúng! 🎉
              </div>
            ) : (
              <div className="flex flex-col gap-1.5 max-h-40 overflow-y-auto pr-1">
                {wrongPlayers.map(({ player, answerText }) => {
                  const isMe =
                    player.id === currentPlayerId || player.name === currentPlayerName;
                  return (
                    <div
                      key={player.id}
                      className="px-3 py-1.5 rounded-xl bg-white border border-black flex items-center justify-between text-xs font-black shadow-[1px_1px_0px_#000]"
                    >
                      <div className="flex items-center gap-2 truncate">
                        <AvatarDisplay avatar={player.avatar} size="sm" />
                        <span className="truncate">{player.name}</span>
                        {isMe && (
                          <span className="text-[9px] bg-black text-white px-1.5 py-0.2 rounded">
                            Bạn
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-slate-400 shrink-0">0 đ</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Progress Bar to Leaderboard */}
      <div className="w-full flex flex-col gap-1.5 max-w-xl mx-auto pt-2">
        <div className="flex items-center justify-between text-[11px] font-black text-slate-600">
          <span>Chuẩn bị chuyển sang bảng xếp hạng...</span>
          <span className="font-mono text-black">{secondsLeft}s</span>
        </div>
        <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden border border-black">
          <div
            className="h-full bg-[#10B981] transition-all duration-1000 ease-linear"
            style={{ width: `${Math.max(0, Math.min(100, (secondsLeft / 5) * 100))}%` }}
          />
        </div>
      </div>
    </div>
  );
};
