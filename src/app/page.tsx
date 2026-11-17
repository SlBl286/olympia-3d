"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRoomStore } from "@/features/rooms/stores/useRoomStore";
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
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function HomePage() {
  const router = useRouter();
  const getRoomByCode = useRoomStore((s) => s.getRoomByCode);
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
      alert("Mã PIN không đúng. Vui lòng thử lại với mã 202688 hoặc 892145!");
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-slate-50">
      {/* --- HERO SECTION: QUIZIZZ / KAHOOT 2D STYLE --- */}
      <section className="relative w-full py-16 sm:py-24 px-4 overflow-hidden bg-gradient-to-b from-sky-100/60 via-white to-slate-50">
        <div className="max-w-6xl mx-auto flex flex-col items-center text-center gap-8 relative z-10">
          {/* Top AI Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-sky-100 text-sky-900 text-xs font-black tracking-wide border border-sky-300 shadow-sm animate-pulse-subtle">
            <Bot className="w-4 h-4 text-sky-600" />
            <span>Tích hợp DeepSeek AI Generator • Giao diện 2D Quizizz Siêu Nhanh</span>
          </div>

          {/* Main Headline */}
          <div className="max-w-3xl flex flex-col gap-3">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 tracking-tight leading-[1.15]">
              ĐẤU TRƯỜNG TRÍ TUỆ 2D{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-600 via-indigo-600 to-amber-500">
                QUIZ & OLYMPIA
              </span>
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
              Nền tảng thi đấu trắc nghiệm phong cách Quiz.com. Hỗ trợ tạo đề linh hoạt theo{" "}
              <strong className="text-slate-900">Kiểu Bình Thường</strong> hoặc{" "}
              <strong className="text-slate-900">Format 4 Vòng Olympia</strong>, tự động sinh câu hỏi bằng{" "}
              <strong className="text-sky-600">DeepSeek AI</strong>.
            </p>
          </div>

          {/* Enter Game PIN Code Box (Quizizz Hero Centerpiece) */}
          <div className="w-full max-w-xl bg-white rounded-3xl p-6 sm:p-8 border-2 border-sky-200 shadow-2xl flex flex-col items-center gap-4">
            <div className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
              <Key className="w-4 h-4 text-amber-500" /> Tham gia trận đấu ngay bằng mã PIN
            </div>

            <form onSubmit={handleJoinPin} className="w-full flex flex-col sm:flex-row items-center gap-3">
              <input
                type="text"
                maxLength={6}
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value)}
                placeholder="Nhập mã PIN (VD: 892145)"
                className="w-full sm:flex-1 px-5 py-3.5 rounded-2xl bg-slate-50 border-2 border-slate-200 text-slate-900 font-black text-lg text-center tracking-widest uppercase focus:outline-none focus:border-sky-500 focus:bg-white transition-all shadow-inner"
              />
              <button
                type="submit"
                className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-600 hover:to-indigo-700 text-white font-black text-base shadow-lg shadow-sky-500/25 transition-transform hover:scale-105 active:scale-95 shrink-0"
              >
                Vào Thi Ngay
              </button>
            </form>

            <div className="text-[11px] text-slate-400 flex items-center gap-2">
              <span>Mã mẫu sẵn có:</span>
              <button
                onClick={() => setPinCode("892145")}
                className="font-mono font-bold text-sky-600 underline"
              >
                892145 (Quiz 2D)
              </button>
              <span>•</span>
              <button
                onClick={() => setPinCode("202688")}
                className="font-mono font-bold text-amber-600 underline"
              >
                202688 (Olympia)
              </button>
            </div>
          </div>

          {/* Quick Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
            <button
              onClick={() => {
                sound.playClick();
                setShowAIModal(true);
              }}
              className="flex items-center gap-2.5 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-700 hover:to-sky-700 text-white font-black text-sm shadow-xl shadow-indigo-500/25 transition-all hover:scale-105"
            >
              <Bot className="w-5 h-5 text-amber-300" />
              Sinh Đề Tự Động Bằng DeepSeek AI
            </button>

            <Link
              href="/rooms"
              onClick={() => sound.playClick()}
              className="flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-sm border border-slate-200 shadow-sm hover:border-sky-300 transition-all"
            >
              <Flame className="w-4 h-4 text-rose-500" />
              Khám Phá Danh Sách Phòng Thi
            </Link>
          </div>
        </div>
      </section>

      {/* --- 2 ROOM FORMATS SHOWCASE --- */}
      <section className="w-full py-16 bg-white border-y border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center max-w-xl mx-auto mb-12">
            <span className="text-xs font-black uppercase tracking-widest text-sky-600">
              Linh Hoạt Cho Mọi Nhu Cầu
            </span>
            <h2 className="text-3xl font-black text-slate-900 tracking-tight mt-1">
              2 Định Dạng Phòng Thi Tùy Biến
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Format 1: Standard Quizizz */}
            <div className="p-8 rounded-3xl bg-gradient-to-b from-rose-50/60 to-white border-2 border-rose-200/80 shadow-md flex flex-col justify-between gap-6 group hover:border-rose-400 transition-all">
              <div>
                <div className="w-14 h-14 rounded-2xl bg-rose-500 text-white flex items-center justify-center text-2xl shadow-lg shadow-rose-500/30 mb-5 group-hover:scale-110 transition-transform">
                  ⚡
                </div>
                <span className="text-xs font-black uppercase text-rose-600 tracking-wider">
                  Định Dạng 1
                </span>
                <h3 className="text-2xl font-black text-slate-900 mt-1 mb-3">
                  Kiểu Bình Thường (2D Quizizz)
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed mb-4">
                  Trắc nghiệm 4 lựa chọn tốc độ cao với các thẻ màu nổi bật. Tích hợp tính điểm thông minh:
                  Điểm cơ bản + Thưởng thời gian phản xạ + Chuỗi Combo Streak 🔥 x2, x3!
                </p>

                <ul className="flex flex-col gap-2 text-xs font-semibold text-slate-700">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-rose-500 shrink-0" /> Giao diện thẻ 4 màu rực rỡ A, B, C, D
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-rose-500 shrink-0" /> Chuỗi combo streak tăng điểm đột phá
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-rose-500 shrink-0" /> Bảng vinh danh tổng kết điểm và độ chính xác %
                  </li>
                </ul>
              </div>

              <Link
                href="/room/room-ai-tech-standard"
                onClick={() => sound.playClick()}
                className="flex items-center justify-center gap-2 w-full py-3.5 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-black text-sm shadow-md transition-all hover:scale-[1.02]"
              >
                <Play className="w-4 h-4" /> Thử Ngay Phòng Mẫu 2D Quizizz
              </Link>
            </div>

            {/* Format 2: Olympia */}
            <div className="p-8 rounded-3xl bg-gradient-to-b from-amber-50/60 to-white border-2 border-amber-200/80 shadow-md flex flex-col justify-between gap-6 group hover:border-amber-400 transition-all">
              <div>
                <div className="w-14 h-14 rounded-2xl bg-amber-500 text-white flex items-center justify-center text-2xl shadow-lg shadow-amber-500/30 mb-5 group-hover:scale-110 transition-transform">
                  👑
                </div>
                <span className="text-xs font-black uppercase text-amber-600 tracking-wider">
                  Định Dạng 2
                </span>
                <h3 className="text-2xl font-black text-slate-900 mt-1 mb-3">
                  Format Đường Lên Đỉnh Olympia
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed mb-4">
                  Tái hiện chuẩn xác 4 vòng thi gameshow truyền thống: Khởi Động (10s), Vượt Chướng
                  Ngại Vật (lật mở mảnh ghép ảnh +60đ), Tăng Tốc (40-30-20-10đ), và Về Đích (Ngôi Sao Hy Vọng x2, Cướp điểm).
                </p>

                <ul className="flex flex-col gap-2 text-xs font-semibold text-slate-700">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-amber-500 shrink-0" /> Chuẩn thể thức 4 vòng thi của VTV
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-amber-500 shrink-0" /> 4 Bục thí sinh tính điểm và chuông bấm trực tiếp
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-amber-500 shrink-0" /> Bục vinh danh và trao Vòng Nguyệt Quế
                  </li>
                </ul>
              </div>

              <Link
                href="/game"
                onClick={() => sound.playClick()}
                className="flex items-center justify-center gap-2 w-full py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-black text-sm shadow-md transition-all hover:scale-[1.02]"
              >
                <Play className="w-4 h-4" /> Vào Đấu Trường Olympia
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* --- DEEPSEEK AI INTEGRATION BANNER --- */}
      <section className="w-full py-16 bg-slate-50">
        <div className="max-w-6xl mx-auto px-4">
          <div className="p-8 sm:p-12 rounded-3xl bg-gradient-to-r from-sky-900 via-indigo-950 to-slate-900 text-white shadow-2xl flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="flex flex-col gap-3 max-w-xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-sky-300 text-xs font-bold w-fit">
                <Bot className="w-4 h-4 text-amber-400" /> Sẵn Sàng Tích Hợp DeepSeek API
              </div>
              <h3 className="text-2xl sm:text-3xl font-black">
                Tự Động Sinh Đề Thi Mọi Chủ Đề Trong Vài Giây
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Chỉ cần nhập chủ đề và độ khó, DeepSeek AI sẽ biên soạn toàn bộ câu hỏi kèm 4 phương án,
                đáp án chính xác và lời giải chi tiết theo đúng format bạn yêu cầu.
              </p>
            </div>

            <button
              onClick={() => {
                sound.playClick();
                setShowAIModal(true);
              }}
              className="px-8 py-4 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 text-amber-950 font-black text-sm shadow-xl hover:scale-105 transition-all shrink-0"
            >
              🚀 Mở Trình Sinh Đề DeepSeek AI
            </button>
          </div>
        </div>
      </section>

      {/* Modal */}
      <AIGeneratorModal isOpen={showAIModal} onClose={() => setShowAIModal(false)} />
    </div>
  );
}
