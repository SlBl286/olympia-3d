"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useAuthStore } from "@/features/auth/stores/useAuthStore";
import { AvatarDisplay } from "@/features/rooms/components/AvatarDisplay";
import { sound } from "@/lib/sound";
import { Trophy, LogIn, ArrowLeft } from "lucide-react";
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
  correct_count?: number;
  total_questions?: number;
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
    <div className="flex-1 bg-[#FDFBF7] py-8 px-4">
      <div className="max-w-4xl mx-auto flex flex-col gap-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-black pb-4">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="w-9 h-9 rounded-full bg-white border-2 border-black shadow-[2px_2px_0px_#000] flex items-center justify-center text-black active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              BẢNG XẾP HẠNG
            </h1>
          </div>

          {!user ? (
            <button
              onClick={() => {
                sound.playClick();
                openAuthModal("LOGIN");
              }}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#C7F284] text-black font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
            >
              <LogIn className="w-3.5 h-3.5" /> Đăng nhập để lưu điểm
            </button>
          ) : (
            <div className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-white border-2 border-black text-xs font-black">
              <AvatarDisplay
                avatar={user.avatar}
                size="sm"
                className="w-6 h-6 text-xs border-[1.5px] shadow-none"
              />
              <span>{user.username}</span>
            </div>
          )}
        </div>

        {/* Guest Warning */}
        {!user && (
          <div className="p-3.5 rounded-2xl bg-[#FFA39E]/30 border-2 border-black shadow-[2px_2px_0px_#000] flex items-center justify-between gap-3 text-xs">
            <span className="font-bold text-slate-900">
              Chơi dưới tư cách Khách: Bạn tự đặt tên được nhưng điểm số sẽ <strong>không lưu</strong>.
            </span>
            <button
              onClick={() => openAuthModal("REGISTER")}
              className="px-3.5 py-1 rounded-full bg-[#C7F284] text-black font-black text-xs border-2 border-black shadow-[1px_1px_0px_#000] shrink-0"
            >
              Đăng ký
            </button>
          </div>
        )}

        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5">
          {[
            { id: "ALL", label: "Tất cả" },
            { id: "STANDARD", label: "Trắc nghiệm" },
            { id: "OLYMPIA", label: "Olympia" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                sound.playClick();
                setFilterFormat(tab.id);
              }}
              className={cn(
                "px-3.5 py-1.5 rounded-full text-xs font-black border-2 border-black transition-all",
                filterFormat === tab.id
                  ? "bg-[#FFB74D] text-black shadow-[2px_2px_0px_#000]"
                  : "bg-white text-slate-700 hover:bg-slate-100"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Table */}
        <div className="bg-white rounded-3xl border-[2.5px] border-black shadow-[3px_4px_0px_#000] overflow-hidden flex flex-col">
          <div className="grid grid-cols-12 gap-2 px-5 py-3 bg-[#183A37] text-white font-black text-xs uppercase border-b-2 border-black">
            <div className="col-span-2 text-center">Hạng</div>
            <div className="col-span-5">Thí sinh / Bộ đề</div>
            <div className="col-span-2 text-center">Trả lời đúng</div>
            <div className="col-span-3 text-right">Điểm</div>
          </div>

          {isLoading ? (
            <div className="p-8 text-center text-xs font-bold text-slate-400">Đang tải...</div>
          ) : items.length === 0 ? (
            <div className="p-8 text-center text-xs font-bold text-slate-500">
              Chưa có thành tích nào. Hãy đăng nhập và chơi để ghi điểm!
            </div>
          ) : (
            items.map((row, idx) => (
              <div
                key={row.id}
                className="grid grid-cols-12 gap-2 px-5 py-3.5 items-center border-b border-slate-200 text-xs font-bold hover:bg-slate-50"
              >
                <div className="col-span-2 flex justify-center">
                  <span
                    className={cn(
                      "w-6 h-6 rounded-full flex items-center justify-center font-black text-xs border border-black",
                      idx === 0
                        ? "bg-[#FFB74D]"
                        : idx === 1
                        ? "bg-slate-300"
                        : idx === 2
                        ? "bg-amber-700 text-white"
                        : "bg-slate-100"
                    )}
                  >
                    {idx + 1}
                  </span>
                </div>

                <div className="col-span-5 flex flex-col min-w-0">
                  <span className="font-black text-slate-900 truncate">{row.username}</span>
                  <span className="text-[10px] text-slate-500 truncate">
                    {row.room_title} • {row.format === "STANDARD" ? "Trắc nghiệm" : "Olympia"}
                  </span>
                </div>

                <div className="col-span-2 text-center text-emerald-700 font-black">
                  <span>{row.correct_count ?? 0} câu</span>
                  <span className="block text-[10px] text-slate-400 font-bold">({row.accuracy}%)</span>
                </div>

                <div className="col-span-3 text-right font-black text-[#B45309] text-sm">
                  {row.score.toLocaleString()} đ
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
