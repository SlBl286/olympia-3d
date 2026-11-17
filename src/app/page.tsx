"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRoomStore } from "@/features/rooms/stores/useRoomStore";
import { useAuthStore } from "@/features/auth/stores/useAuthStore";
import { AIGeneratorModal } from "@/features/ai/components/AIGeneratorModal";
import { sound } from "@/lib/sound";
import {
  Sparkles,
  Bot,
  Flame,
  Award,
  Zap,
  CheckCircle2,
  ArrowRight,
  HelpCircle,
  Play,
  Key,
  Shield,
  Layers,
  Trophy,
  LogIn,
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function HomePage() {
  const router = useRouter();
  const getRoomByCode = useRoomStore((s) => s.getRoomByCode);
  const user = useAuthStore((s) => s.user);
  const openAuthModal = useAuthStore((s) => s.openAuthModal);

  const [pinCode, setPinCode] = useState("");
  const [showAIModal, setShowAIModal] = useState(false);

  const handleJoinPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinCode.trim()) return;

    sound.playClick();
    const found = getRoomByCode(pinCode.trim());
    if (found) {
      sound.playCorrect();
      router.push(`/room/${found.id}`);
    } else {
      sound.playWrong();
      alert("Mã PIN không đúng. Vui lòng thử lại với mã 892145 hoặc 202688!");
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-[#FDFBF7]">
      {/* --- BANNER FROM UPLOADED IMAGE: Dark Teal Neo-Brutalist Banner --- */}
      <section className="w-full max-w-6xl mx-auto px-4 pt-6">
        <div className="w-full bg-[#183A37] rounded-3xl p-6 sm:p-8 border-[3px] border-black shadow-[4px_5px_0px_#000] flex flex-col sm:flex-row items-center justify-between gap-5 text-center sm:text-left">
          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-black uppercase tracking-widest text-[#C7F284]">
              Đấu Trí Trực Tuyến 2D
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-[#FFFDF9] tracking-tight">
              Can&apos;t decide? Let players vote
            </h2>
            <p className="text-xs text-slate-300 font-medium">
              Chế độ bình chọn câu hỏi & khảo thí tương tác thời gian thực cho lớp học và nhóm bạn!
            </p>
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
      <section className="relative w-full py-12 px-4">
        <div className="max-w-5xl mx-auto flex flex-col items-center text-center gap-7">
          {/* Top Tag */}
          <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-[#C7F284] border-2 border-black shadow-[2px_2px_0px_#000] text-black text-xs font-black">
            <Bot className="w-4 h-4" />
            <span>Tích hợp DeepSeek AI • Lưu Bảng Xếp Hạng PostgreSQL</span>
          </div>

          {/* Main Title */}
          <div className="max-w-3xl flex flex-col gap-3">
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-slate-900 tracking-tight leading-[1.15]">
              ĐẤU TRƯỜNG QUIZ 2D &{" "}
              <span className="text-[#B45309] underline decoration-[#FFB74D] decoration-wavy">
                FORMAT OLYMPIA
              </span>
            </h1>
            <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto font-medium">
              Tạo phòng thi theo <strong className="text-black font-black">Kiểu Bình Thường</strong> (Quizizz 2D) hoặc{" "}
              <strong className="text-black font-black">Format 4 Vòng Olympia</strong>. Đăng nhập để tự động lưu điểm lên Bảng Xếp Hạng!
            </p>
          </div>

          {/* Enter Game PIN Box (Styled with Coral Pink & Black Borders from Image) */}
          <div className="w-full max-w-lg bg-[#FFA39E]/30 rounded-3xl p-6 sm:p-7 border-[2.5px] border-black shadow-[5px_6px_0px_#000] flex flex-col items-center gap-4">
            <div className="flex items-center gap-2 text-xs font-black uppercase text-black">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FF8E8E] border border-black" />
              <span>Vào nhanh bằng Game PIN</span>
            </div>

            <form onSubmit={handleJoinPin} className="w-full flex flex-col sm:flex-row items-center gap-2.5">
              <input
                type="text"
                maxLength={6}
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value)}
                placeholder="123 456"
                className="w-full sm:flex-1 px-5 py-3 rounded-full bg-white border-2 border-black text-black font-black text-lg text-center tracking-widest uppercase shadow-inner focus:outline-none focus:ring-4 focus:ring-[#C7F284]"
              />
              <button
                type="submit"
                className="w-full sm:w-auto px-7 py-3 rounded-full bg-[#C7F284] hover:bg-[#bde672] text-black font-black text-sm border-2 border-black shadow-[2px_3px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all shrink-0"
              >
                Vào Thi Ngay
              </button>
            </form>

            <div className="text-[11px] text-slate-600 font-bold flex items-center gap-2">
              <span>Mã có sẵn:</span>
              <button
                onClick={() => setPinCode("892145")}
                className="font-mono underline text-sky-700"
              >
                892145 (Quiz 2D)
              </button>
              <span>•</span>
              <button
                onClick={() => setPinCode("202688")}
                className="font-mono underline text-amber-700"
              >
                202688 (Olympia)
              </button>
            </div>
          </div>

          {/* Quick Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              onClick={() => {
                sound.playClick();
                setShowAIModal(true);
              }}
              className="flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#183A37] text-white font-black text-xs border-2 border-black shadow-[3px_4px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all hover:bg-[#122e2b]"
            >
              <Bot className="w-4 h-4 text-[#FFB74D]" />
              Sinh Đề DeepSeek AI
            </button>

            <Link
              href="/rooms"
              onClick={() => sound.playClick()}
              className="flex items-center gap-2 px-6 py-3.5 rounded-full bg-white hover:bg-slate-50 text-black font-black text-xs border-2 border-black shadow-[3px_4px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
            >
              <Flame className="w-4 h-4 text-rose-500" />
              Xem Các Phòng Thi
            </Link>

            <Link
              href="/leaderboard"
              onClick={() => sound.playClick()}
              className="flex items-center gap-2 px-5 py-3.5 rounded-full bg-[#FFB74D] hover:bg-[#ffa726] text-black font-black text-xs border-2 border-black shadow-[3px_4px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
            >
              <Trophy className="w-4 h-4" />
              Bảng Xếp Hạng
            </Link>
          </div>
        </div>
      </section>

      {/* --- 2 FORMATS CARDS (NEO-BRUTALIST STYLE) --- */}
      <section className="w-full py-12 px-4 border-t-2 border-black bg-white">
        <div className="max-w-5xl mx-auto flex flex-col gap-8">
          <div className="text-center max-w-xl mx-auto">
            <span className="text-xs font-black uppercase tracking-wider text-black bg-[#C7F284] px-3 py-1 rounded-full border-2 border-black shadow-[1px_1px_0px_#000]">
              Chọn Kiểu Chơi
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-2">
              2 Định Dạng Tạo Phòng Tùy Chọn
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Format 1: Standard 2D */}
            <div className="p-7 rounded-3xl bg-[#FFFDF9] border-[2.5px] border-black shadow-[5px_6px_0px_#000] flex flex-col justify-between gap-5">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-[#FF8E8E] border-2 border-black shadow-[2px_2px_0px_#000] flex items-center justify-center text-xl mb-4">
                  ⚡
                </div>
                <span className="text-xs font-black uppercase text-rose-700 tracking-wider">
                  Định Dạng 1
                </span>
                <h3 className="text-xl font-black text-slate-900 mt-0.5 mb-2">
                  Kiểu Bình Thường (2D Quizizz)
                </h3>
                <p className="text-xs font-medium text-slate-600 leading-relaxed mb-4">
                  Trắc nghiệm 4 màu sắc trực quan, tính điểm theo tốc độ và chuỗi Streak 🔥 combo. Phù hợp kiểm tra nhanh 5-10 phút.
                </p>

                <div className="flex flex-col gap-2 text-xs font-bold text-slate-800">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Thẻ 4 phương án nổi bật (▲, ◆, ●, ■)
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Tự đặt tên thoải mái, đăng nhập để lưu rank
                  </div>
                </div>
              </div>

              <Link
                href="/room/room-ai-tech-standard"
                onClick={() => sound.playClick()}
                className="w-full py-3 rounded-full bg-[#FF8E8E] hover:bg-[#ff7a7a] text-black font-black text-xs border-2 border-black shadow-[2px_3px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all text-center flex items-center justify-center gap-2"
              >
                <Play className="w-3.5 h-3.5" /> Chơi thử Phòng Quiz 2D
              </Link>
            </div>

            {/* Format 2: Olympia */}
            <div className="p-7 rounded-3xl bg-[#FFFDF9] border-[2.5px] border-black shadow-[5px_6px_0px_#000] flex flex-col justify-between gap-5">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-[#FFB74D] border-2 border-black shadow-[2px_2px_0px_#000] flex items-center justify-center text-xl mb-4">
                  👑
                </div>
                <span className="text-xs font-black uppercase text-amber-700 tracking-wider">
                  Định Dạng 2
                </span>
                <h3 className="text-xl font-black text-slate-900 mt-0.5 mb-2">
                  Format Đường Lên Đỉnh Olympia
                </h3>
                <p className="text-xs font-medium text-slate-600 leading-relaxed mb-4">
                  Đầy đủ 4 vòng thi: Khởi Động (10s), Vượt CNV (mảnh ghép ảnh +60đ), Tăng Tốc (40-30-20-10đ), và Về Đích (Ngôi sao hy vọng x2, cướp điểm).
                </p>

                <div className="flex flex-col gap-2 text-xs font-bold text-slate-800">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-amber-600" /> Chuẩn luật thi đấu và tính điểm gameshow
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-amber-600" /> Bục vinh danh và lưu kỷ lục vào cơ sở dữ liệu
                  </div>
                </div>
              </div>

              <Link
                href="/game"
                onClick={() => sound.playClick()}
                className="w-full py-3 rounded-full bg-[#FFB74D] hover:bg-[#ffa726] text-black font-black text-xs border-2 border-black shadow-[2px_3px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all text-center flex items-center justify-center gap-2"
              >
                <Play className="w-3.5 h-3.5" /> Vào Đấu Trường Olympia
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* AI Modal */}
      <AIGeneratorModal isOpen={showAIModal} onClose={() => setShowAIModal(false)} />
    </div>
  );
}
