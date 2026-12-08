"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/features/auth/stores/useAuthStore";
import { useRoomStore } from "@/features/rooms/stores/useRoomStore";
import { AIGeneratorModal } from "@/features/ai/components/AIGeneratorModal";
import { MCPConnectModal } from "@/features/ai/components/MCPConnectModal";
import { AvatarDisplay } from "@/features/rooms/components/AvatarDisplay";
import { sound } from "@/lib/sound";
import { Search, LogIn, LogOut, Bot, Trophy, Plug } from "lucide-react";

export const Navbar: React.FC = () => {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const openAuthModal = useAuthStore((s) => s.openAuthModal);
  const getRoomByCode = useRoomStore((s) => s.getRoomByCode);

  const [navPin, setNavPin] = useState("");
  const [showAIModal, setShowAIModal] = useState(false);
  const [showMCPModal, setShowMCPModal] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const handleJoinPin = async (e: React.FormEvent) => {
    e.preventDefault();
    const pin = navPin.trim();
    if (!pin) return;

    sound.playClick();

    try {
      const res = await fetch(`/api/rooms?code=${pin}`);
      const data = await res.json();
      if (data.success && data.data) {
        sound.playCorrect();
        router.push(`/room/${data.data.id}`);
        setNavPin("");
        return;
      }
    } catch {}

    const found = getRoomByCode(pin);
    if (found) {
      sound.playCorrect();
      router.push(`/room/${found.id}`);
      setNavPin("");
    } else {
      sound.playWrong();
      alert("Mã PIN không tồn tại hoặc phòng đã kết thúc!");
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-[#FFFDF9] border-b-2 border-black px-4 py-2.5">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Left: Brand + Nav links */}
          <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-start">
            <Link href="/" className="flex items-center gap-2 group">
              <div className="w-9 h-9 rounded-xl bg-[#FFB74D] border-2 border-black shadow-[2px_2px_0px_#000] flex items-center justify-center text-lg font-black group-hover:scale-105 transition-transform">
                ⚡
              </div>
              <span className="font-black text-lg tracking-tight text-black">QUIZ</span>
            </Link>

            <nav className="flex items-center gap-1.5">
              <Link
                href="/rooms"
                onClick={() => sound.playClick()}
                className="text-xs font-black text-slate-800 hover:text-black px-3 py-1.5 rounded-full border border-transparent hover:border-black hover:bg-slate-100 transition-all"
              >
                Bộ câu hỏi
              </Link>
              <Link
                href="/leaderboard"
                onClick={() => sound.playClick()}
                className="text-xs font-black text-slate-800 hover:text-black px-3 py-1.5 rounded-full border border-transparent hover:border-black hover:bg-slate-100 transition-all flex items-center gap-1"
              >
                <Trophy className="w-3.5 h-3.5 text-amber-500" /> Xếp hạng
              </Link>
              <button
                onClick={() => {
                  if (!user) {
                    sound.playWrong();
                    alert("Bạn cần đăng nhập tài khoản để sử dụng tính năng tạo đề AI!");
                    openAuthModal("LOGIN");
                    return;
                  }
                  sound.playClick();
                  setShowAIModal(true);
                }}
                className="text-xs font-black text-slate-800 hover:text-black px-3 py-1.5 rounded-full border border-transparent hover:border-black hover:bg-[#C7F284]/60 transition-all flex items-center gap-1"
              >
                <Bot className="w-3.5 h-3.5 text-indigo-600" /> Tạo bằng AI
              </button>
            </nav>
          </div>

          {/* Right: Pink Coral Pill + Sign In */}
          <div className="flex items-center gap-2 w-full md:w-auto justify-end">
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
                  className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-[#C7F284] text-black font-black text-xs border-2 border-black shadow-[2px_2px_0px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
                >
                  <AvatarDisplay
                    avatar={user.avatar}
                    size="sm"
                    className="w-6 h-6 text-xs border-[1.5px] shadow-none"
                  />
                  <span className="max-w-[100px] truncate">{user.username}</span>
                </button>

                {showUserMenu && (
                  <div className="absolute right-0 mt-2 w-44 bg-white rounded-2xl border-2 border-black shadow-[4px_4px_0px_#000] p-2 flex flex-col gap-1 z-50">
                    <div className="px-3 py-1.5 border-b border-slate-200">
                      <div className="text-xs font-black text-slate-900 truncate">{user.username}</div>
                    </div>
                    <Link
                      href="/leaderboard"
                      onClick={() => setShowUserMenu(false)}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 flex items-center gap-2"
                    >
                      <Trophy className="w-3.5 h-3.5 text-amber-500" /> Bảng xếp hạng
                    </Link>
                    <button
                      onClick={() => {
                        sound.playClick();
                        setShowUserMenu(false);
                        setShowMCPModal(true);
                      }}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold text-indigo-700 hover:bg-indigo-50 flex items-center gap-2 text-left"
                    >
                      <Plug className="w-3.5 h-3.5 text-indigo-600" /> Kết nối MCP
                    </button>
                    <button
                      onClick={() => {
                        sound.playClick();
                        logout();
                        setShowUserMenu(false);
                      }}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 flex items-center gap-2 text-left"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Đăng xuất
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      <AIGeneratorModal isOpen={showAIModal} onClose={() => setShowAIModal(false)} />
      <MCPConnectModal isOpen={showMCPModal} onClose={() => setShowMCPModal(false)} />
    </>
  );
};
