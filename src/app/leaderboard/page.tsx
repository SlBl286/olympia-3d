"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useAuthStore } from "@/features/auth/stores/useAuthStore";
import { sound } from "@/lib/sound";
import {
  Trophy,
  Flame,
  Award,
  Sparkles,
  User,
  LogIn,
  CheckCircle2,
  Clock,
  Medal,
  ArrowLeft,
  RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface LeaderboardItem {
  id: string;
  user_id: string;
  username: string;
  room_id: string;
  room_title: string;
  format: "STANDARD" | "OLYMPIA";
  score: number;
  accuracy: number;
  highest_streak: number;
  created_at: string;
}

export default function LeaderboardPage() {
  const user = useAuthStore((s) => s.user);
  const openAuthModal = useAuthStore((s) => s.openAuthModal);

  const [filterFormat, setFilterFormat] = useState<string>("ALL");
  const [items, setItems] = useState<LeaderboardItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchLeaderboard = async () => {
    setIsLoading(true);
    try {
      const url = filterFormat === "ALL" ? "/api/leaderboard" : `/api/leaderboard?format=${filterFormat}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setItems(data.data);
      }
    } catch {
      // ignore
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();
  }, [filterFormat]);

  return (
    <div className="flex-1 bg-[#FDFBF7] py-10 px-4">
      <div className="max-w-5xl mx-auto flex flex-col gap-8">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-black pb-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="w-10 h-10 rounded-2xl bg-white border-2 border-black shadow-[2px_2px_0px_#000] flex items-center justify-center text-black hover:bg-slate-50 transition-all active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-black bg-[#C7F284] px-2.5 py-0.5 rounded-full border-2 border-black shadow-[1px_1px_0px_#000]">
                  Bảng Xếp Hạng Máy Chủ
                </span>
              </div>
              <h1 className="text-3xl font-black text-slate-900 tracking-tight mt-1">
                ĐỈNH VINH QUANG QUIZ & OLYMPIA
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!user ? (
              <button
                onClick={() => {
                  sound.playClick();
                  openAuthModal("LOGIN");
                }}
                className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#C7F284] text-black font-black text-xs border-2 border-black shadow-[2px_3px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
              >
                <LogIn className="w-3.5 h-3.5" /> Đăng nhập để lưu điểm
              </button>
            ) : (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border-2 border-black shadow-[2px_2px_0px_#000]">
                <span className="text-base">{user.avatar}</span>
                <span className="text-xs font-black text-slate-900">{user.username}</span>
              </div>
            )}
          </div>
        </div>

        {/* Guest Warning / Logged In Confirmation Banner */}
        {!user ? (
          <div className="p-5 rounded-3xl bg-[#FFA39E]/30 border-[2.5px] border-black shadow-[3px_4px_0px_#000] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="text-2xl">⚠️</span>
              <div className="text-xs font-medium text-slate-900">
                <strong className="font-black text-sm block mb-0.5">
                  Bạn đang chơi dưới tư cách Khách:
                </strong>
                Hệ thống vẫn cho phép bạn tự đặt tên tự do trong mỗi phòng thi, nhưng{" "}
                <span className="font-black text-rose-700 underline">
                  thành tích điểm số sẽ KHÔNG được lưu lại
                </span>{" "}
                vào bảng xếp hạng máy chủ. Đăng nhập ngay để ghi danh!
              </div>
            </div>

            <button
              onClick={() => {
                sound.playClick();
                openAuthModal("REGISTER");
              }}
              className="px-5 py-2.5 rounded-full bg-[#C7F284] hover:bg-[#bde672] text-black font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none shrink-0"
            >
              Đăng ký tài khoản miễn phí
            </button>
          </div>
        ) : (
          <div className="p-4 rounded-3xl bg-[#C7F284]/30 border-[2.5px] border-black shadow-[3px_4px_0px_#000] flex items-center gap-3">
            <span className="text-xl">✅</span>
            <div className="text-xs font-bold text-slate-900">
              Bạn đang đăng nhập với tài khoản <span className="text-black font-black underline">{user.username}</span>.
              Mọi kết quả thi đấu của bạn sẽ được tự động đồng bộ và lưu vào máy chủ PostgreSQL!
            </div>
          </div>
        )}

        {/* Filter Format Tabs */}
        <div className="flex items-center gap-2">
          {[
            { id: "ALL", label: "Tất cả trận đấu" },
            { id: "STANDARD", label: "Kiểu Bình Thường (2D Quiz)" },
            { id: "OLYMPIA", label: "Format Olympia (4 Vòng)" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                sound.playClick();
                setFilterFormat(tab.id);
              }}
              className={cn(
                "px-4 py-2 rounded-full text-xs font-black border-2 border-black transition-all",
                filterFormat === tab.id
                  ? "bg-[#FFB74D] text-black shadow-[2px_3px_0px_#000]"
                  : "bg-white text-slate-700 hover:bg-slate-100"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Leaderboard Table / Cards */}
        <div className="bg-white rounded-3xl border-[2.5px] border-black shadow-[4px_5px_0px_#000] overflow-hidden flex flex-col">
          {/* Header Row */}
          <div className="grid grid-cols-12 gap-2 px-6 py-4 bg-[#183A37] text-white font-black text-xs uppercase tracking-wider border-b-2 border-black">
            <div className="col-span-1 text-center">Hạng</div>
            <div className="col-span-4 sm:col-span-5">Thí sinh & Bài thi</div>
            <div className="col-span-3 text-center">Độ chính xác / Streak</div>
            <div className="col-span-4 sm:col-span-3 text-right">Điểm số</div>
          </div>

          {/* Body Rows */}
          {isLoading ? (
            <div className="p-12 text-center text-xs font-bold text-slate-400">
              Đang tải bảng xếp hạng...
            </div>
          ) : items.length === 0 ? (
            <div className="p-12 text-center flex flex-col items-center gap-3">
              <span className="text-3xl">🏆</span>
              <p className="text-sm font-bold text-slate-700">Chưa có thành tích nào được ghi nhận.</p>
              <p className="text-xs text-slate-400">
                Hãy là người đầu tiên đăng nhập và hoàn thành bài thi để đứng đầu bảng vàng!
              </p>
              <Link
                href="/rooms"
                className="mt-2 px-5 py-2 rounded-full bg-[#C7F284] text-black font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000]"
              >
                Vào phòng thi ngay
              </Link>
            </div>
          ) : (
            items.map((row, idx) => {
              const rank = idx + 1;
              const isFirst = rank === 1;
              const isSecond = rank === 2;
              const isThird = rank === 3;

              return (
                <div
                  key={row.id}
                  className={cn(
                    "grid grid-cols-12 gap-2 px-6 py-4 items-center border-b border-slate-200 text-xs font-bold transition-colors",
                    isFirst
                      ? "bg-[#FFF9E6]"
                      : isSecond
                      ? "bg-slate-50"
                      : isThird
                      ? "bg-amber-50/40"
                      : "bg-white hover:bg-slate-50"
                  )}
                >
                  {/* Rank */}
                  <div className="col-span-1 flex justify-center">
                    <span
                      className={cn(
                        "w-7 h-7 rounded-full flex items-center justify-center font-black text-xs border-2 border-black",
                        isFirst
                          ? "bg-[#FFB74D] shadow-[1px_1px_0px_#000]"
                          : isSecond
                          ? "bg-slate-300"
                          : isThird
                          ? "bg-amber-700 text-white"
                          : "bg-slate-100 text-slate-600"
                      )}
                    >
                      {rank}
                    </span>
                  </div>

                  {/* Player & Room */}
                  <div className="col-span-4 sm:col-span-5 flex flex-col">
                    <div className="flex items-center gap-1.5 text-sm font-black text-slate-900">
                      <span>{row.username}</span>
                      {isFirst && <span>👑</span>}
                    </div>
                    <span className="text-[11px] text-slate-500 font-medium truncate">
                      {row.room_title} •{" "}
                      <span className="font-bold text-sky-700">
                        {row.format === "STANDARD" ? "Quiz 2D" : "Olympia"}
                      </span>
                    </span>
                  </div>

                  {/* Accuracy & Streak */}
                  <div className="col-span-3 text-center flex flex-col items-center">
                    <span className="text-emerald-600 font-black">{row.accuracy}% đúng</span>
                    {row.highest_streak > 0 && (
                      <span className="text-[10px] text-rose-500 font-bold">
                        🔥 Streak x{row.highest_streak}
                      </span>
                    )}
                  </div>

                  {/* Score */}
                  <div className="col-span-4 sm:col-span-3 text-right">
                    <span className="text-base sm:text-lg font-black text-[#B45309]">
                      {row.score.toLocaleString()} đ
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
