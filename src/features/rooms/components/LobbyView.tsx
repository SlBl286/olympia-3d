"use client";

import React, { useState } from "react";
import { useAuthStore } from "@/features/auth/stores/useAuthStore";
import { sound } from "@/lib/sound";
import {
  Users,
  Play,
  Copy,
  Check,
  UserPlus,
  Share2,
  Clock,
  Sparkles,
  Bot,
  Crown,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface LobbyViewProps {
  room: {
    id: string;
    code: string;
    title: string;
    topic: string;
    format: "STANDARD" | "OLYMPIA";
    hostId?: string;
    hostName: string;
    isPublic: boolean;
    players: any[];
  };
  isHost: boolean;
  onStartGame: () => void;
  onAddBot?: () => void;
}

export const LobbyView: React.FC<LobbyViewProps> = ({
  room,
  isHost,
  onStartGame,
  onAddBot,
}) => {
  const [copied, setCopied] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);

  const handleCopyLink = () => {
    sound.playClick();
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(`${window.location.origin}/room/${room.id}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleStart = () => {
    sound.playCorrect();
    // 3.. 2.. 1 countdown
    setCountdown(3);
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev === null || prev <= 1) {
          clearInterval(interval);
          onStartGame();
          return null;
        }
        sound.playTick(true);
        return prev - 1;
      });
    }, 1000);
  };

  return (
    <div className="w-full max-w-3xl mx-auto py-8 px-4 flex flex-col gap-6 relative">
      {/* Countdown Overlay when starting */}
      {countdown !== null && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center animate-scaleUp">
          <span className="text-xl font-black text-[#C7F284] uppercase tracking-widest mb-2">
            Chuẩn bị bắt đầu!
          </span>
          <div className="text-8xl sm:text-9xl font-black text-[#FFB74D] animate-bounce">
            {countdown}
          </div>
        </div>
      )}

      {/* --- TOP LOBBY CARD (QUIZ.COM / QUIZIZZ STYLE) --- */}
      <div className="w-full bg-[#183A37] rounded-3xl p-6 sm:p-8 border-[3px] border-black shadow-[5px_6px_0px_#000] text-white flex flex-col sm:flex-row items-center justify-between gap-6 text-center sm:text-left">
        <div>
          <div className="flex items-center justify-center sm:justify-start gap-2 mb-2">
            <span
              className={cn(
                "text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border border-black",
                room.format === "STANDARD"
                  ? "bg-[#FF8E8E] text-black"
                  : "bg-[#FFB74D] text-black"
              )}
            >
              {room.format === "STANDARD" ? "Trắc nghiệm" : "Olympia"}
            </span>
            <span className="text-xs text-slate-300">
              Chủ phòng: <strong className="text-white">{room.hostName}</strong>
            </span>
          </div>

          <h2 className="text-xl sm:text-2xl font-black tracking-tight">{room.title}</h2>
          <p className="text-xs text-slate-300 mt-1">{room.topic}</p>
        </div>

        {/* PIN Code Box */}
        <div className="flex flex-col items-center bg-[#FFFDF9] text-black p-4 rounded-2xl border-2 border-black shadow-[3px_3px_0px_#000] shrink-0">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
            Mã Game PIN
          </span>
          <span className="text-2xl sm:text-3xl font-black tracking-widest font-mono text-[#B45309]">
            {room.code}
          </span>
          <button
            onClick={handleCopyLink}
            className="mt-1 flex items-center gap-1 text-[11px] font-bold text-sky-700 hover:underline"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
            {copied ? "Đã chép link!" : "Sao chép link"}
          </button>
        </div>
      </div>

      {/* --- PLAYER ROSTER (LOBBY PARTICIPANTS) --- */}
      <div className="w-full bg-[#FFFDF9] rounded-3xl p-6 border-[2.5px] border-black shadow-[4px_5px_0px_#000] flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-black" />
            <h3 className="text-sm font-black text-slate-900">
              Thí sinh đã vào phòng ({room.players?.length || 0})
            </h3>
          </div>

          {isHost && onAddBot && (
            <button
              onClick={() => {
                sound.playClick();
                onAddBot();
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-black font-bold text-xs border border-black shadow-[1px_1px_0px_#000] transition-all"
            >
              <UserPlus className="w-3.5 h-3.5" /> Thêm người chơi mẫu
            </button>
          )}
        </div>

        {/* Players Avatars Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {room.players?.map((p: any, idx: number) => (
            <div
              key={p.id || idx}
              className="p-3.5 rounded-2xl bg-white border-2 border-black shadow-[2px_2px_0px_#000] flex items-center gap-3"
            >
              <div className="w-9 h-9 rounded-xl bg-slate-100 border border-black flex items-center justify-center text-lg shrink-0">
                {p.avatar || "⚡"}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-black text-slate-900 truncate flex items-center gap-1">
                  <span>{p.name}</span>
                  {p.isHost && <Crown className="w-3 h-3 text-amber-500 fill-amber-500 shrink-0" />}
                </div>
                <span className="text-[10px] text-slate-400 block truncate">
                  {p.isHost ? "Chủ phòng" : "Sẵn sàng"}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* --- START / WAIT ACTION BAR --- */}
      <div className="w-full flex items-center justify-center pt-2">
        {isHost ? (
          <button
            onClick={handleStart}
            className="w-full sm:w-auto px-10 py-4 rounded-full bg-[#C7F284] hover:bg-[#bde672] text-black font-black text-base border-[2.5px] border-black shadow-[3px_4px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center gap-2"
          >
            <Play className="w-5 h-5 fill-black" /> BẮT ĐẦU TRẬN ĐẤU
          </button>
        ) : (
          <div className="p-4 rounded-2xl bg-[#FFC069]/40 border-2 border-black flex items-center gap-2 text-xs font-black text-black animate-pulse">
            <Clock className="w-4 h-4" /> Đang chờ chủ phòng bắt đầu trận đấu...
          </div>
        )}
      </div>
    </div>
  );
};

