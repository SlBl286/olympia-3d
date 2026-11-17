import React from "react";
import Link from "next/link";
import {
  Trophy,
  Flame,
  Zap,
  HelpCircle,
  Gauge,
  Flag,
  Award,
  Layers,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Headphones,
  SlidersHorizontal,
} from "lucide-react";
import { DynamicHomepageScene } from "@/components/scenes/DynamicHomepageScene";

export default function HomePage() {
  return (
    <div className="flex-1 flex flex-col">
      {/* --- HERO SECTION WITH 3D TROPHY & PARTICLES --- */}
      <section className="relative w-full min-h-[calc(100vh-4rem)] flex items-center justify-center overflow-hidden bg-gradient-to-b from-sky-50/60 via-white to-sky-100/30">
        {/* Subtle Ambient Background Gradients */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-gradient-to-tr from-sky-300/20 via-indigo-300/20 to-amber-200/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute inset-0 olympia-stage-grid opacity-60 pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full py-12 relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Column: Hero Content */}
          <div className="lg:col-span-6 flex flex-col items-start gap-6 text-left">
            {/* Top Highlight Badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-sky-100/90 border border-sky-300 text-sky-900 text-xs font-bold tracking-wide shadow-sm">
              <Sparkles className="w-4 h-4 text-amber-500 fill-amber-400" />
              <span>Hệ Sinh Thái Next.js 16+ & Three.js 3D</span>
            </div>

            {/* Main Headline */}
            <div className="flex flex-col gap-2">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 tracking-tight leading-[1.15]">
                ĐƯỜNG LÊN ĐỈNH{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-600 via-indigo-600 to-amber-500">
                  OLYMPIA 3D
                </span>
              </h1>
              <p className="text-base sm:text-lg text-slate-600 font-normal leading-relaxed max-w-xl">
                Trải nghiệm đấu trường trí tuệ đỉnh cao trong không gian 3D tương tác chân thực.
                Chinh phục trọn vẹn 4 vòng thi nghẹt thở: Khởi Động, Vượt Chướng Ngại Vật, Tăng Tốc
                và Về Đích!
              </p>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                href="/game"
                className="flex items-center gap-2.5 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-sky-500 via-sky-600 to-indigo-600 hover:from-sky-600 hover:to-indigo-700 text-white font-black text-sm shadow-xl shadow-sky-500/25 hover:shadow-sky-500/40 hover:scale-[1.02] transition-all"
              >
                <Flame className="w-4 h-4" />
                Vào Đấu Trường 3D
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                href="/game/setup"
                className="flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-sm border border-slate-200/90 shadow-sm hover:border-sky-300 transition-all"
              >
                <SlidersHorizontal className="w-4 h-4 text-slate-500" />
                Thiết Lập Trận Đấu
              </Link>

              <Link
                href="/game/result/match-2026-chungket"
                className="flex items-center gap-2 px-4 py-3.5 rounded-2xl bg-amber-50 hover:bg-amber-100/80 text-amber-900 font-bold text-sm border border-amber-200 transition-all"
              >
                <Award className="w-4 h-4 text-amber-600" />
                Bục Vinh Danh 3D
              </Link>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-200/80 w-full max-w-lg">
              <div>
                <div className="text-2xl font-black text-slate-900">4 Vòng</div>
                <div className="text-xs text-slate-500 font-medium">Chuẩn thể thức VTV</div>
              </div>
              <div>
                <div className="text-2xl font-black text-sky-600">60 FPS</div>
                <div className="text-xs text-slate-500 font-medium">Three.js & R3F</div>
              </div>
              <div>
                <div className="text-2xl font-black text-amber-500">3D Real</div>
                <div className="text-xs text-slate-500 font-medium">Bục & Vòng Nguyệt Quế</div>
              </div>
            </div>
          </div>

          {/* Right Column: Interactive 3D Trophy Hero Scene */}
          <div className="lg:col-span-6 h-[480px] sm:h-[540px] lg:h-[620px] w-full relative rounded-3xl overflow-hidden olympia-glass-card border border-sky-200/70 shadow-2xl flex flex-col">
            {/* Top Interactive Indicator */}
            <div className="absolute top-4 left-4 z-20 flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/80 backdrop-blur border border-sky-200/80 text-sky-900 text-[11px] font-bold shadow-sm">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Không gian 3D tương tác (Kéo & di chuột)</span>
            </div>

            {/* Real 3D WebGL Canvas */}
            <div className="w-full h-full flex-1">
              <DynamicHomepageScene />
            </div>

            {/* Bottom Caption */}
            <div className="absolute bottom-4 inset-x-4 z-20 p-3 rounded-2xl bg-white/85 backdrop-blur border border-slate-200/80 flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">
                Cúp Vàng Vô Địch & Vòng Nguyệt Quế 3D
              </span>
              <span className="font-bold text-sky-600">WebGL Powered</span>
            </div>
          </div>
        </div>
      </section>

      {/* --- 4 ROUNDS SHOWCASE SECTION --- */}
      <section className="w-full py-20 bg-white border-y border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <h2 className="text-xs font-black uppercase tracking-widest text-sky-600 mb-2">
              Thể Thức Thi Đấu Đỉnh Cao
            </h2>
            <h3 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
              4 Vòng Thi Truyền Thống Đầy Thách Thức
            </h3>
            <p className="text-slate-600 text-sm mt-3">
              Mỗi vòng thi sở hữu quy tắc tính điểm, áp lực thời gian và không gian hiển thị 3D riêng biệt.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Round 1 */}
            <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200/80 hover:border-sky-300 hover:shadow-lg transition-all group flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-sky-100 text-sky-600 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                  <Zap className="w-6 h-6" />
                </div>
                <div className="text-xs font-bold text-sky-600 uppercase mb-1">Vòng 1</div>
                <h4 className="text-lg font-black text-slate-900 mb-2">Khởi Động</h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Tốc độ phản xạ tối đa với 10 giây mỗi câu hỏi. Mỗi câu trả lời đúng mang về 10 điểm
                  quý giá để tạo đà bứt phá.
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-200 text-xs font-bold text-slate-500">
                10 điểm / câu • 10s đếm ngược
              </div>
            </div>

            {/* Round 2 */}
            <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200/80 hover:border-amber-300 hover:shadow-lg transition-all group flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                  <HelpCircle className="w-6 h-6" />
                </div>
                <div className="text-xs font-bold text-amber-600 uppercase mb-1">Vòng 2</div>
                <h4 className="text-lg font-black text-slate-900 mb-2">Vượt Chướng Ngại Vật</h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Giải mã 4 hàng ngang hé lộ từng mảnh ghép của bức ảnh bí ẩn. Bấm chuông giải từ
                  khóa chính nhận ngay 60 điểm!
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-200 text-xs font-bold text-slate-500">
                60 điểm từ khóa • 4 gợi ý
              </div>
            </div>

            {/* Round 3 */}
            <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200/80 hover:border-indigo-300 hover:shadow-lg transition-all group flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                  <Gauge className="w-6 h-6" />
                </div>
                <div className="text-xs font-bold text-indigo-600 uppercase mb-1">Vòng 3</div>
                <h4 className="text-lg font-black text-slate-900 mb-2">Tăng Tốc</h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  4 câu hỏi tư duy hình ảnh và logic trong 30 giây. Phân chia điểm số 40 - 30 - 20 - 10
                  dựa trên tốc độ bấm máy cực nhanh.
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-200 text-xs font-bold text-slate-500">
                Tối đa 40 điểm • Phân loại tốc độ
              </div>
            </div>

            {/* Round 4 */}
            <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200/80 hover:border-emerald-300 hover:shadow-lg transition-all group flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                  <Flag className="w-6 h-6" />
                </div>
                <div className="text-xs font-bold text-emerald-600 uppercase mb-1">Vòng 4</div>
                <h4 className="text-lg font-black text-slate-900 mb-2">Về Đích</h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Lựa chọn các gói câu hỏi 20 hoặc 30 điểm. Quyết định bật Ngôi Sao Hy Vọng nhân đôi
                  điểm số và đối mặt cơ hội cướp điểm từ đối thủ!
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-200 text-xs font-bold text-slate-500">
                Gói 20/30đ • Ngôi Sao Hy Vọng x2
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* --- 3D TECH STACK HIGHLIGHTS --- */}
      <section className="w-full py-16 bg-gradient-to-b from-sky-50/50 to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="p-8 sm:p-12 rounded-3xl bg-gradient-to-r from-sky-900 via-indigo-950 to-slate-900 text-white shadow-2xl relative overflow-hidden flex flex-col lg:flex-row items-center justify-between gap-8">
            <div className="relative z-10 max-w-xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-amber-300 text-xs font-bold mb-4">
                <Layers className="w-4 h-4" /> Next.js 16 + R3F v9 + Three.js 0.174
              </div>
              <h3 className="text-2xl sm:text-3xl font-black mb-3">
                Sân Khấu 3D Gameshow Thực Sự
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Không chỉ dùng gradient tĩnh. Olympia 3D kết hợp Three.js, React Three Fiber, Drei,
                Zustand Game State Engine và hệ thống âm thanh Web Audio API nhằm tái hiện trung thực
                từng khoảnh khắc thăng hoa trên trường quay!
              </p>
            </div>

            <div className="relative z-10 flex flex-wrap items-center gap-3">
              <Link
                href="/game"
                className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 text-amber-950 font-black text-sm shadow-lg hover:scale-105 transition-all"
              >
                Khám Phá Sân Khấu 3D Ngay
              </Link>
              <Link
                href="/questions"
                className="px-5 py-3.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-sm border border-white/20 transition-all"
              >
                Xem Ngân Hàng Câu Hỏi
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

