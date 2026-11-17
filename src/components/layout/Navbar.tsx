"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Trophy,
  Volume2,
  VolumeX,
  Music,
  Eye,
  SlidersHorizontal,
  PlayCircle,
  HelpCircle,
  Award,
  Flame,
} from "lucide-react";
import { sound } from "@/lib/sound";
import { useGameStore } from "@/features/game/stores/useGameStore";
import { cn } from "@/lib/utils";

export const Navbar: React.FC = () => {
  const pathname = usePathname();
  const [isMuted, setIsMuted] = useState(sound.getMuted());
  const [isBgmOn, setIsBgmOn] = useState(sound.getBgmPlaying());
  const is2DFallback = useGameStore((s) => s.is2DFallback);
  const set2DFallback = useGameStore((s) => s.set2DFallback);

  const toggleMute = () => {
    const next = !isMuted;
    sound.setMuted(next);
    setIsMuted(next);
    if (!next) sound.playClick();
  };

  const toggleBgm = () => {
    sound.toggleBGM();
    setIsBgmOn(sound.getBgmPlaying());
  };

  const navLinks = [
    { href: "/", label: "Trang Chủ", icon: Trophy },
    { href: "/game", label: "Đấu Trường 3D", icon: Flame },
    { href: "/game/setup", label: "Thiết Lập", icon: SlidersHorizontal },
    { href: "/questions", label: "Ngân Hàng Câu Hỏi", icon: HelpCircle },
    { href: "/game/result/match-2026-chungket", label: "Bục Vinh Danh", icon: Award },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-sky-100 bg-white/85 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 via-amber-400 to-yellow-300 flex items-center justify-center shadow-md group-hover:scale-105 transition-transform duration-200 border border-amber-200">
            <Trophy className="w-5 h-5 text-amber-950" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-black text-lg tracking-wider text-sky-950">OLYMPIA</span>
              <span className="px-1.5 py-0.5 text-[10px] font-black bg-gradient-to-r from-sky-500 to-indigo-500 text-white rounded">
                3D
              </span>
            </div>
            <p className="text-[10px] text-slate-500 font-medium">Hệ Sinh Thái Next.js & Three.js</p>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => sound.playClick()}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150",
                  isActive
                    ? "bg-sky-500 text-white shadow-sm shadow-sky-500/20"
                    : "text-slate-600 hover:text-sky-600 hover:bg-sky-50"
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Audio & Settings Widgets */}
        <div className="flex items-center gap-2">
          {/* 3D / 2D Toggle */}
          <button
            onClick={() => {
              sound.playClick();
              set2DFallback(!is2DFallback);
            }}
            title={is2DFallback ? "Đang bật chế độ 2D. Bấm để đổi sang 3D" : "Đang bật chế độ 3D. Bấm để đổi sang 2D"}
            className={cn(
              "flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all border",
              is2DFallback
                ? "bg-slate-100 text-slate-700 border-slate-300"
                : "bg-sky-50 text-sky-700 border-sky-200"
            )}
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{is2DFallback ? "Chế độ 2D" : "Chế độ 3D"}</span>
          </button>

          {/* BGM Toggle */}
          <button
            onClick={toggleBgm}
            title={isBgmOn ? "Tắt nhạc nền (BGM)" : "Bật nhạc nền không gian (BGM)"}
            className={cn(
              "p-2 rounded-lg transition-colors border text-xs",
              isBgmOn
                ? "bg-amber-100 text-amber-800 border-amber-300"
                : "bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100"
            )}
          >
            <Music className={cn("w-4 h-4", isBgmOn && "animate-pulse text-amber-600")} />
          </button>

          {/* SFX Mute Toggle */}
          <button
            onClick={toggleMute}
            title={isMuted ? "Bật âm thanh" : "Tắt âm thanh"}
            className={cn(
              "p-2 rounded-lg transition-colors border text-xs",
              isMuted
                ? "bg-red-50 text-red-500 border-red-200"
                : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
            )}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </header>
  );
};

