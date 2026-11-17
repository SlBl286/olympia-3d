"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/features/auth/stores/useAuthStore";
import { useRoomStore } from "@/features/rooms/stores/useRoomStore";
import { AuthModal } from "@/features/auth/components/AuthModal";
import { AIGeneratorModal } from "@/features/ai/components/AIGeneratorModal";
import { sound } from "@/lib/sound";
import {
  Search,
  LogIn,
  LogOut,
  User,
  Bot,
  Trophy,
  Flame,
  Award,
  Sparkles,
} from "lucide-react";

export const Navbar: React.FC = () => {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const openAuthModal = useAuthStore((s) => s.openAuthModal);
  const getRoomByCode = useRoomStore((s) => s.getRoomByCode);

  const [navPin, setNavPin] = useState("");
  const [showAIModal, setShowAIModal] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const handleJoinPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!navPin.trim()) return;

    sound.playClick();
    const found = getRoomByCode(navPin.trim());
    if (found) {
      sound.playCorrect();
      router.push(`/room/${found.id}`);
      setNavPin("");
    } else {
      sound.playWrong();
      alert("Không tìm thấy phòng thi với mã PIN này!");
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-[#FFFDF9] border-b-2 border-black px-4 py-2.5">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Left: Brand + Nav links */}
          <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-start">
            <Link href="/" className="flex items-center gap-2 group">
              <div className="w-9 h-9 rounded-xl bg-[#FFB74D] border-2 border-black shadow-[2px_2px_0px_#000] flex items-center justify-center text-lg font-black group-hover:scale-105 transition-transform">
                ⚡
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-1">
                  <span className="font-black text-base tracking-tight text-black">QUIZ</span>
                  <span className="text-[10px] font-black bg-[#C7F284] text-black px-1.5 py-0.5 rounded border border-black">
                    OLYMPIA
                  </span>
                </div>
              </div>
            </Link>

            {/* Quick Navigation Links */}
            <nav className="flex items-center gap-2">
              <Link
                href="/rooms"
                onClick={() => sound.playClick()}
                className="text-xs font-black text-slate-800 hover:text-black px-2.5 py-1 rounded-full border border-transparent hover:border-black hover:bg-slate-100 transition-all"
              >
                Phòng Thi
              </Link>
              <Link
                href="/leaderboard"
                onClick={() => sound.playClick()}
                className="text-xs font-black text-slate-800 hover:text-black px-2.5 py-1 rounded-full border border-transparent hover:border-black hover:bg-slate-100 transition-all flex items-center gap-1"
              >
                <Trophy className="w-3.5 h-3.5 text-amber-500" /> Bảng Xếp Hạng
              </Link>
              <button
                onClick={() => {
                  sound.playClick();
                  setShowAIModal(true);
                }}
                className="text-xs font-black text-slate-800 hover:text-black px-2.5 py-1 rounded-full border border-transparent hover:border-black hover:bg-[#C7F284]/60 transition-all flex items-center gap-1"
              >
                <Bot className="w-3.5 h-3.5 text-indigo-600" /> DeepSeek AI
              </button>
            </nav>
          </div>

          {/* Right: The Exact Image Style Top Bar (Pink Coral Pill Container + Search + Sign in) */}
          <div className="flex items-center gap-2 w-full md:w-auto justify-end">
            {/* Coral Pink Pill: "Join Game? Enter PIN: [ 123 456 ]" */}
            <form
              onSubmit={handleJoinPin}
              className="flex items-center gap-2 bg-[#FFA39E] px-3.5 py-1.5 rounded-full border-2 border-black shadow-[2px_2px_0px_#000]"
            >
              <span className="font-black text-xs text-black whitespace-nowrap hidden sm:inline">
                Join Game? Enter PIN:
              </span>
              <input
                type="text"
                maxLength={6}
                value={navPin}
                onChange={(e) => setNavPin(e.target.value)}
                placeholder="123 456"
                className="w-24 sm:w-28 px-2.5 py-0.5 rounded-full bg-white border-2 border-black text-center font-black text-xs text-slate-700 tracking-wider shadow-inner focus:outline-none"
              />
              <button
                type="submit"
                title="Vào phòng"
                className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 border-2 border-black flex items-center justify-center text-black active:scale-95 transition-transform"
              >
                <Search className="w-3.5 h-3.5" />
              </button>
            </form>

            {/* Auth Button: Sign In / User Profile */}
            {!user ? (
              <button
                onClick={() => {
                  sound.playClick();
                  openAuthModal("LOGIN");
                }}
                className="px-5 py-1.5 rounded-full bg-[#C7F284] hover:bg-[#bde672] text-black font-black text-xs border-2 border-black shadow-[2px_3px_0px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all flex items-center gap-1.5"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign in</span>
              </button>
            ) : (
              <div className="relative">
                <button
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#C7F284] text-black font-black text-xs border-2 border-black shadow-[2px_2px_0px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
                >
                  <span className="text-sm">{user.avatar}</span>
                  <span className="max-w-[100px] truncate">{user.username}</span>
                </button>

                {showUserMenu && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl border-2 border-black shadow-[4px_4px_0px_#000] p-2 flex flex-col gap-1 z-50">
                    <div className="px-3 py-2 border-b border-slate-200">
                      <div className="text-[10px] font-bold text-slate-400 uppercase">Tài khoản</div>
                      <div className="text-xs font-black text-slate-900 truncate">{user.username}</div>
                      <div className="text-[10px] text-slate-500 truncate">{user.email}</div>
                    </div>
                    <Link
                      href="/leaderboard"
                      onClick={() => setShowUserMenu(false)}
                      className="px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 flex items-center gap-2"
                    >
                      <Trophy className="w-4 h-4 text-amber-500" /> Bảng Xếp Hạng
                    </Link>
                    <button
                      onClick={() => {
                        sound.playClick();
                        logout();
                        setShowUserMenu(false);
                      }}
                      className="px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 flex items-center gap-2 text-left"
                    >
                      <LogOut className="w-4 h-4" /> Đăng xuất
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Global Auth Modal & AI Modal */}
      <AuthModal />
      <AIGeneratorModal isOpen={showAIModal} onClose={() => setShowAIModal(false)} />
    </>
  );
};
