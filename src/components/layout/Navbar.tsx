"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Trophy,
  Volume2,
  VolumeX,
  Music,
  Plus,
  Flame,
  Award,
  HelpCircle,
  Bot,
  Layers,
} from "lucide-react";
import { sound } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { AIGeneratorModal } from "@/features/ai/components/AIGeneratorModal";

export const Navbar: React.FC = () => {
  const pathname = usePathname();
  const [isMuted, setIsMuted] = useState(sound.getMuted());
  const [isBgmOn, setIsBgmOn] = useState(sound.getBgmPlaying());
  const [showAIModal, setShowAIModal] = useState(false);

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
    { href: "/rooms", label: "Phòng Thi & Tạo Đề", icon: Flame },
    { href: "/game", label: "Đấu Trường Olympia", icon: Award },
    { href: "/questions", label: "Ngân Hàng Câu Hỏi", icon: HelpCircle },
  ];

  return (
    <>
      <header className="sticky top-0 z-50 w-full border-b border-sky-100 bg-white/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-sky-500 via-indigo-500 to-amber-400 flex items-center justify-center text-xl shadow-md group-hover:scale-105 transition-transform duration-200">
              ⚡
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-black text-lg tracking-wider text-slate-900">QUIZ</span>
                <span className="px-1.5 py-0.5 text-[10px] font-black bg-gradient-to-r from-sky-500 to-indigo-600 text-white rounded-md">
                  OLYMPIA
                </span>
              </div>
              <p className="text-[10px] text-slate-500 font-medium">2D Quizizz & DeepSeek AI</p>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1.5">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => sound.playClick()}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all duration-150",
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

          {/* Right Action Widgets */}
          <div className="flex items-center gap-2">
            {/* DeepSeek AI Generator Button */}
            <button
              onClick={() => {
                sound.playClick();
                setShowAIModal(true);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 text-white font-black text-xs shadow-md shadow-sky-500/20 hover:scale-105 transition-all"
            >
              <Bot className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">DeepSeek AI</span>
            </button>

            {/* BGM Toggle */}
            <button
              onClick={toggleBgm}
              title={isBgmOn ? "Tắt nhạc nền (BGM)" : "Bật nhạc nền sôi động"}
              className={cn(
                "p-2 rounded-xl transition-colors border text-xs",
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
              title={isMuted ? "Bật âm thanh hiệu ứng" : "Tắt âm thanh"}
              className={cn(
                "p-2 rounded-xl transition-colors border text-xs",
                isMuted
                  ? "bg-rose-50 text-rose-500 border-rose-200"
                  : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
              )}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* AI Generator Modal Trigger */}
      <AIGeneratorModal isOpen={showAIModal} onClose={() => setShowAIModal(false)} />
    </>
  );
};
