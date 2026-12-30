"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRoomStore } from "@/features/rooms/stores/useRoomStore";
import { AIGeneratorModal } from "@/features/ai/components/AIGeneratorModal";
import { sound } from "@/lib/sound";
import { Bot, Flame, Trophy, Play, CheckCircle2 } from "lucide-react";

export default function HomePage() {
  const router = useRouter();
  const getRoomByCode = useRoomStore((s) => s.getRoomByCode);
  const [pinCode, setPinCode] = useState("");
  const [showAIModal, setShowAIModal] = useState(false);

  const handleJoinPin = async (e: React.FormEvent) => {
    e.preventDefault();
    const pin = pinCode.trim();
    if (!pin) return;

    sound.playClick();

    try {
      const res = await fetch(`/api/rooms?code=${pin}`);
      const data = await res.json();
      if (data.success && data.data) {
        sound.playCorrect();
        router.push(`/room/${data.data.id}`);
        return;
      }
    } catch {}

    const found = getRoomByCode(pin);
    if (found) {
      sound.playCorrect();
      router.push(`/room/${found.id}`);
    } else {
      sound.playWrong();
      alert("Mã PIN không tồn tại hoặc phòng đã kết thúc!");
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-[#FDFBF7]">
      {/* --- TOP BANNER (THEO ĐÚNG ẢNH ĐÍNH KÈM) --- */}
      <section className="w-full max-w-5xl mx-auto px-4 pt-6">
        <div className="w-full bg-[#183A37] rounded-3xl p-6 sm:p-7 border-[3px] border-black shadow-[4px_5px_0px_#000] flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div className="flex flex-col">
            <h2 className="text-2xl sm:text-3xl font-black text-[#FFFDF9] tracking-tight">
              Can&apos;t decide? Let players vote
            </h2>
          </div>

          <Link
            href="/rooms"
            onClick={() => sound.playClick()}
            className="px-7 py-3 rounded-full bg-[#FFB74D] hover:bg-[#ffa726] text-black font-black text-sm border-2 border-black shadow-[2px_3px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all shrink-0"
          >
            Start vote mode
          </Link>
        </div>
      </section>

      {/* --- HERO SECTION --- */}
      <section className="w-full py-10 px-4">
        <div className="max-w-4xl mx-auto flex flex-col items-center text-center gap-6">
          {/* Main Title */}
          <div className="flex flex-col gap-2">
            <h1 className="text-4xl sm:text-6xl font-black text-slate-900 tracking-tight">
              ĐẤU TRƯỜNG QUIZ
            </h1>
            <p className="text-sm sm:text-base text-slate-600 font-medium max-w-xl mx-auto">
              Trắc nghiệm tương tác & tự động tạo đề bằng AI.
            </p>
          </div>

          {/* Enter Game PIN Box */}
          <div className="w-full max-w-md bg-[#FFA39E]/30 rounded-3xl p-5 border-[2.5px] border-black shadow-[4px_5px_0px_#000] flex flex-col items-center gap-3">
            <form onSubmit={handleJoinPin} className="w-full flex items-center gap-2">
              <input
                type="text"
                maxLength={6}
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value)}
                placeholder="123 456"
                className="flex-1 min-w-0 px-4 py-2.5 rounded-full bg-white border-2 border-black text-black font-black text-base text-center tracking-widest uppercase focus:outline-none"
              />
              <button
                type="submit"
                className="px-6 py-2.5 rounded-full bg-[#C7F284] hover:bg-[#bde672] text-black font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all shrink-0"
              >
                Vào thi
              </button>
            </form>

            <div className="text-[11px] text-slate-500 font-bold flex items-center gap-2">
              <span>Mã mẫu:</span>
              <button onClick={() => setPinCode("892145")} className="underline font-mono">
                892145
              </button>
              <span>•</span>
              <button onClick={() => setPinCode("202688")} className="underline font-mono">
                202688
              </button>
            </div>
          </div>

          {/* Quick Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => {
                sound.playClick();
                setShowAIModal(true);
              }}
              className="flex items-center gap-2 px-6 py-3 rounded-full bg-[#183A37] text-white font-black text-xs border-2 border-black shadow-[3px_3px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
            >
              <Bot className="w-4 h-4 text-[#FFB74D]" />
              Tạo đề bằng AI
            </button>

            <Link
              href="/rooms"
              onClick={() => sound.playClick()}
              className="flex items-center gap-2 px-6 py-3 rounded-full bg-white hover:bg-slate-50 text-black font-black text-xs border-2 border-black shadow-[3px_3px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
            >
              <Flame className="w-4 h-4 text-rose-500" />
              Bộ câu hỏi
            </Link>

            <Link
              href="/leaderboard"
              onClick={() => sound.playClick()}
              className="flex items-center gap-2 px-5 py-3 rounded-full bg-[#FFB74D] hover:bg-[#ffa726] text-black font-black text-xs border-2 border-black shadow-[3px_3px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
            >
              <Trophy className="w-4 h-4" />
              Xếp hạng
            </Link>
          </div>
        </div>
      </section>

      {/* --- 2 FORMATS --- */}
      <section className="w-full py-10 px-4 border-t-2 border-black bg-white">
        <div className="max-w-4xl mx-auto flex flex-col gap-6">
          <div className="text-center">
            <h2 className="text-xl sm:text-2xl font-black text-slate-900">
              Chọn Thể Thức Thi Đấu
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Format 1: Trắc nghiệm */}
            <div className="p-6 rounded-3xl bg-[#FFFDF9] border-[2.5px] border-black shadow-[4px_5px_0px_#000] flex flex-col justify-between gap-4">
              <div>
                <div className="w-10 h-10 rounded-2xl bg-[#FF8E8E] border-2 border-black flex items-center justify-center text-lg mb-3">
                  ⚡
                </div>
                <h3 className="text-lg font-black text-slate-900 mb-1">Trắc Nghiệm</h3>
                <p className="text-xs text-slate-600 mb-3 font-medium">
                  Tốc độ, chuỗi streak, tính điểm phản xạ.
                </p>

                <div className="flex flex-col gap-1.5 text-xs font-bold text-slate-700">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Thẻ 4 màu trực quan
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Tự đặt tên, đăng nhập để lưu điểm
                  </div>
                </div>
              </div>

              <Link
                href="/room/room-ai-tech-standard"
                onClick={() => sound.playClick()}
                className="w-full py-2.5 rounded-full bg-[#FF8E8E] hover:bg-[#ff7a7a] text-black font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all text-center flex items-center justify-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5" /> Chơi ngay
              </Link>
            </div>

            {/* Format 2: Olympia */}
            <div className="p-6 rounded-3xl bg-[#FFFDF9] border-[2.5px] border-black shadow-[4px_5px_0px_#000] flex flex-col justify-between gap-4">
              <div>
                <div className="w-10 h-10 rounded-2xl bg-[#FFB74D] border-2 border-black flex items-center justify-center text-lg mb-3">
                  👑
                </div>
                <h3 className="text-lg font-black text-slate-900 mb-1">Olympia</h3>
                <p className="text-xs text-slate-600 mb-3 font-medium">
                  4 vòng: Khởi Động, Vượt CNV, Tăng Tốc, Về Đích.
                </p>

                <div className="flex flex-col gap-1.5 text-xs font-bold text-slate-700">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-amber-600" /> Mảnh ghép ảnh & Ngôi sao hy vọng
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-amber-600" /> Bục vinh danh & bảng xếp hạng
                  </div>
                </div>
              </div>

              <Link
                href="/game"
                onClick={() => sound.playClick()}
                className="w-full py-2.5 rounded-full bg-[#FFB74D] hover:bg-[#ffa726] text-black font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all text-center flex items-center justify-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5" /> Chơi ngay
              </Link>
            </div>
          </div>
        </div>
      </section>

      <AIGeneratorModal isOpen={showAIModal} onClose={() => setShowAIModal(false)} />
    </div>
  );
}
