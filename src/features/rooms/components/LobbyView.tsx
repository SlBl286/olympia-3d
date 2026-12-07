"use client";

import React, { useState } from "react";
import { sound } from "@/lib/sound";
import {
  Users,
  Play,
  Copy,
  Check,
  Eye,
  EyeOff,
  Sparkles,
  Maximize2,
  Minimize2,
  LogOut,
  X,
  Crown,
  Volume2,
  Sliders,
  CheckSquare,
  Square,
  Radio,
  Share2,
  Shield,
  Palette,
  Flame,
} from "lucide-react";
import { cn, copyTextToClipboard } from "@/lib/utils";
import { AvatarDisplay } from "./AvatarDisplay";
import { CharacterCustomizerModal } from "./CharacterCustomizerModal";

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
    questions?: any[];
  };
  isHost: boolean;
  currentPlayerId: string;
  currentPlayerName: string;
  currentPlayerAvatar: string;
  countdown: number | null;
  onStartGame: () => void;
  onUpdatePlayer: (name: string, avatar: string) => void;
  onLeaveRoom: () => void;
  onKickPlayer?: (playerId: string) => void;
}

export const LobbyView: React.FC<LobbyViewProps> = ({
  room,
  isHost,
  currentPlayerId,
  currentPlayerName,
  currentPlayerAvatar,
  countdown,
  onStartGame,
  onUpdatePlayer,
  onLeaveRoom,
  onKickPlayer,
}) => {
  const [copied, setCopied] = useState(false);
  const [hidePin, setHidePin] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showCustomizer, setShowCustomizer] = useState(false);

  // Audio settings state
  const [musicVol, setMusicVol] = useState(70);
  const [youtubeVol, setYoutubeVol] = useState(85);
  const [voiceVol, setVoiceVol] = useState(90);
  const [effectsVol, setEffectsVol] = useState(80);

  // Gameplay toggles
  const [toggles, setToggles] = useState({
    teamMode: false,
    hideLeaderboard: false,
    hideCountryFlags: true,
    noYoutubeMedia: false,
    muteOnDevices: false,
    optimizePerformance: false,
    safeNamesOnly: true,
  });

  const toggleSetting = (key: keyof typeof toggles) => {
    sound.playClick();
    setToggles((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const joinUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/room/${room.id}`
      : `http://localhost:3000/room/${room.id}`;

  const handleCopyLink = async () => {
    sound.playClick();
    if (typeof window !== "undefined") {
      const ok = await copyTextToClipboard(joinUrl);
      if (ok) {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    }
  };

  const toggleFullscreen = () => {
    sound.playClick();
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
        setIsFullscreen(false);
      }
    }
  };

  const formattedPin = room.code
    ? `${room.code.slice(0, 3)} ${room.code.slice(3)}`
    : "------";

  return (
    <div className="w-full min-h-screen bg-[#F4F3F8] text-slate-900 flex flex-col font-sans selection:bg-[#FFB74D] selection:text-black relative">
      {/* --- TOP BAR (OLYMPIA BRANDED LIGHT) --- */}
      <header className="relative z-20 w-full px-5 sm:px-8 py-3.5 flex items-center justify-between border-b-2 border-black bg-white/95 backdrop-blur-md shadow-sm">
        <div className="flex items-center gap-3 sm:gap-6">
          {/* OLYMPIA Emblem & Brand */}
          <div className="flex items-center gap-2.5 select-none">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#F59E0B] to-[#FFD166] border-2 border-black shadow-[2px_2px_0px_#000] flex items-center justify-center text-lg">
              👑
            </div>
            <div className="flex flex-col">
              <span className="text-xl sm:text-2xl font-black tracking-wider text-slate-950 leading-none">
                OLYMPIA<span className="text-[#D97706]">.ARENA</span>
              </span>
              <span className="text-[10px] font-black uppercase text-amber-700 tracking-widest hidden sm:block">
                Đấu trường trực tuyến
              </span>
            </div>
          </div>

          {/* PIN Badge */}
          <div className="flex items-center gap-2 text-xs font-mono font-black text-slate-900 bg-[#FFFDF9] px-3.5 py-1 rounded-full border-2 border-black shadow-[1.5px_1.5px_0px_#000]">
            <span className="text-slate-500 font-sans text-[11px]">PIN:</span>
            <span className="text-[#D97706] tracking-widest">{hidePin ? "••••••" : formattedPin}</span>
          </div>

          {/* Player Count */}
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 bg-[#ECE9F5] px-3 py-1 rounded-full border border-black/20">
            <Users className="w-3.5 h-3.5 text-blue-600" />
            <span className="font-mono font-black text-slate-900">{room.players?.length || 0}</span>
          </div>
        </div>

        {/* Right Actions: Fullscreen & Exit */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? "Thu nhỏ" : "Toàn màn hình"}
            className="p-2 rounded-xl bg-white hover:bg-slate-100 text-slate-800 transition-all border-2 border-black shadow-[2px_2px_0px_#000] active:scale-95"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              if (confirm(isHost ? "Bạn có chắc muốn đóng phòng này?" : "Bạn có chắc muốn rời phòng thi?")) {
                onLeaveRoom();
              }
            }}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EF4444] hover:bg-[#dc2626] text-white font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isHost ? "Đóng phòng" : "Rời phòng"}</span>
          </button>
        </div>
      </header>

      {/* --- COUNTDOWN OVERLAY (SYNCED ACROSS ALL PLAYERS) --- */}
      {countdown !== null && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex flex-col items-center justify-center animate-scaleUp">
          <span className="text-xl sm:text-2xl font-black text-[#FFB74D] uppercase tracking-widest mb-3 flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-[#FFD166] animate-spin" />
            Chuẩn bị bắt đầu!
          </span>
          <div className="text-8xl sm:text-9xl font-black text-[#FFB74D] drop-shadow-[0_8px_0_#000] animate-bounce font-mono">
            {countdown}
          </div>
          <span className="text-sm font-bold text-slate-300 mt-4">
            Tất cả thí sinh đang đồng loạt tiến vào bài thi...
          </span>
        </div>
      )}

      {/* --- MAIN BODY: 2-COLUMN LAYOUT --- */}
      <main className="relative z-10 flex-1 w-full max-w-[1440px] mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: MAIN ARENA & BOARD (8 cols) */}
        <div className="lg:col-span-8 bg-white rounded-3xl border-[3px] border-black shadow-[5px_6px_0px_#000] p-6 sm:p-8 flex flex-col justify-between gap-6 min-h-[580px]">
          {/* 1. TOP HEADER (JOIN AT, PIN CODE, QR CODE) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 items-center border-b-2 border-black/20 pb-6 text-center sm:text-left bg-[#F8F7FC] p-5 rounded-2xl border border-black/10">
            {/* Col 1: Join at logo */}
            <div className="flex flex-col items-center sm:items-start">
              <span className="text-xs font-black text-amber-700 uppercase tracking-wider mb-1 flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-amber-600" /> Tham gia tại:
              </span>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#FFB74D] border-2 border-black flex items-center justify-center text-sm font-black shadow-[1px_1px_0px_#000]">
                  ⚡
                </div>
                <div className="text-2xl sm:text-3xl font-black tracking-tight text-slate-950">
                  OLYMPIA<span className="text-[#D97706]">.LIVE</span>
                </div>
              </div>
              <span className="text-[11px] font-mono text-slate-600 mt-1">
                Quét mã QR hoặc nhập PIN
              </span>
            </div>

            {/* Col 2: PIN Code Enormous Display */}
            <div className="flex flex-col items-center justify-center">
              <span className="text-xs font-black text-slate-500 uppercase tracking-widest mb-0.5">
                Mã Game PIN:
              </span>
              <span className="text-4xl sm:text-5xl font-black font-mono tracking-widest text-[#D97706] drop-shadow-[2px_2px_0px_#FFD166] select-all py-1">
                {hidePin ? "••••••" : formattedPin}
              </span>
              <div className="flex items-center gap-3 mt-1.5 text-xs text-slate-600">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="flex items-center gap-1 font-bold text-slate-600 hover:text-black hover:underline transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? "Đã chép link!" : "Sao chép link"}</span>
                </button>
                <span>•</span>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setHidePin(!hidePin);
                  }}
                  className="flex items-center gap-1 font-bold text-slate-600 hover:text-black hover:underline transition-colors"
                >
                  {hidePin ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>{hidePin ? "Hiện PIN" : "Ẩn PIN"}</span>
                </button>
              </div>
            </div>

            {/* Col 3: QR Code Box */}
            <div className="flex flex-col items-center sm:items-end justify-center">
              <div className="p-2 rounded-2xl bg-white border-2 border-black shadow-[3px_3px_0px_#000] shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(joinUrl)}`}
                  alt="Mã QR tham gia phòng"
                  className="w-20 h-20 sm:w-24 sm:h-24 rounded-lg object-contain"
                />
              </div>
            </div>
          </div>

          {/* 2. PLAYERS ARENA (MIDDLE SECTION) */}
          <div className="flex-1 flex flex-col gap-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs sm:text-sm font-black text-slate-800 tracking-wide flex items-center gap-1.5">
                <Users className="w-4 h-4 text-blue-600" />
                <span>{room.players?.length || 1} thí sinh trong phòng:</span>
              </span>

              {/* Edit character button */}
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setShowCustomizer(true);
                }}
                className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FFB74D] hover:bg-[#ffa726] text-black text-xs font-black border-2 border-black shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
              >
                <Palette className="w-4 h-4 text-black" />
                <span>Tùy biến nhân vật</span>
              </button>
            </div>

            {/* Stage / Interactive Field */}
            <div className="w-full min-h-[280px] bg-[#ECE9F5] rounded-2xl border-2 border-black/30 p-6 flex flex-wrap items-center justify-center gap-6 sm:gap-8 relative overflow-hidden shadow-inner">
              {room.players?.map((p: any, idx: number) => {
                const isMe = p.id === currentPlayerId || p.name === currentPlayerName;
                return (
                  <div
                    key={p.id || idx}
                    onClick={() => {
                      if (isMe) {
                        sound.playClick();
                        setShowCustomizer(true);
                      }
                    }}
                    className={cn(
                      "group relative flex flex-col items-center gap-2 p-2 rounded-2xl transition-all select-none cursor-pointer",
                      isMe ? "hover:scale-110" : "hover:scale-105"
                    )}
                  >
                    {/* Host Kick Button */}
                    {isHost && !p.isHost && onKickPlayer && (
                      <button
                        type="button"
                        title="Xóa người chơi này"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm(`Bạn có muốn xóa thí sinh "${p.name}" khỏi phòng?`)) {
                            onKickPlayer(p.id);
                          }
                        }}
                        className="absolute -top-1.5 -right-1.5 z-20 w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity border-2 border-black shadow"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {/* Modular Avatar Display */}
                    <div className="relative">
                      <AvatarDisplay avatar={p.avatar} size="md" />

                      {/* Badge HOST or YOU */}
                      {p.isHost ? (
                        <div className="absolute -bottom-2.5 inset-x-0 mx-auto w-max px-2.5 py-0.5 rounded-full bg-[#FFB74D] border-2 border-black text-black text-[9px] font-black uppercase tracking-wider shadow flex items-center gap-1">
                          <Crown className="w-3 h-3 fill-black" />
                          <span>HOST</span>
                        </div>
                      ) : isMe ? (
                        <div className="absolute -bottom-2.5 inset-x-0 mx-auto w-max px-2.5 py-0.5 rounded-full bg-[#C7F284] border-2 border-black text-black text-[9px] font-black uppercase tracking-wider shadow">
                          BẠN ⭐
                        </div>
                      ) : null}
                    </div>

                    {/* Name */}
                    <span className="text-xs font-black text-slate-950 max-w-[120px] truncate text-center mt-1">
                      {p.name}
                    </span>
                  </div>
                );
              })}

              {/* Waiting Hint */}
              {(!room.players || room.players.length <= 1) && (
                <div className="w-full text-center text-xs text-slate-500 font-semibold flex items-center justify-center gap-2 py-4">
                  <Share2 className="w-4 h-4 text-[#D97706] animate-pulse" />
                  <span>Đang đợi thêm thí sinh vào phòng... Gửi mã PIN hoặc quét QR để bạn bè cùng tham gia!</span>
                </div>
              )}
            </div>
          </div>

          {/* 3. BOTTOM ACTION BAR (START BUTTON OR WAITING PULSE) */}
          <div className="w-full flex items-center justify-center pt-2">
            {isHost ? (
              <button
                type="button"
                onClick={onStartGame}
                className="w-full max-w-md py-4 rounded-2xl bg-[#C7F284] hover:bg-[#b5e070] text-black font-black text-lg border-[3px] border-black shadow-[0_5px_0_#000] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2 uppercase tracking-wider"
              >
                <Play className="w-5 h-5 fill-black" /> BẮT ĐẦU TRẬN ĐẤU
              </button>
            ) : (
              <div className="w-full max-w-md py-4 px-6 rounded-2xl bg-[#FFFDF9] border-2 border-black text-slate-900 font-black text-sm flex items-center justify-center gap-2.5 animate-pulse shadow-[2px_2px_0px_#000]">
                <Radio className="w-4 h-4 text-emerald-600 animate-ping" />
                <span>Đang chờ chủ phòng bắt đầu trận đấu...</span>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: QUIZ SETTINGS & AUDIO CONTROLS (4 cols) */}
        <div className="lg:col-span-4 bg-white rounded-3xl border-[3px] border-black shadow-[5px_6px_0px_#000] p-5 flex flex-col gap-5 text-slate-900">
          {/* 1. QUIZ INFO CARD */}
          <div className="p-3.5 rounded-2xl bg-[#F8F7FC] border-2 border-black/15 flex items-center gap-3">
            <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-[#F59E0B] to-[#FF6B6B] border-2 border-black flex items-center justify-center text-2xl shadow shrink-0">
              👑
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-black text-slate-950 truncate">{room.title}</h3>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate font-semibold">
                {room.questions?.length || 10} câu • {room.format === "STANDARD" ? "Trắc nghiệm" : "Olympia"} • Tiếng Việt
              </p>
            </div>
          </div>

          {/* 2. SOUND SECTION (4 SLIDERS) */}
          <div className="flex flex-col gap-3 border-b border-black/10 pb-5">
            <span className="text-xs font-black text-slate-950 uppercase tracking-wider flex items-center gap-1.5">
              <Volume2 className="w-4 h-4 text-[#D97706]" /> Sound Controls
            </span>

            {/* Music Slider */}
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="w-16 font-bold text-slate-700">Music</span>
              <input
                type="range"
                min="0"
                max="100"
                value={musicVol}
                onChange={(e) => setMusicVol(Number(e.target.value))}
                className="flex-1 accent-black h-1.5 bg-slate-200 rounded-lg cursor-pointer"
              />
            </div>

            {/* YouTube Slider */}
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="w-16 font-bold text-slate-700">YouTube</span>
              <input
                type="range"
                min="0"
                max="100"
                value={youtubeVol}
                onChange={(e) => setYoutubeVol(Number(e.target.value))}
                className="flex-1 accent-black h-1.5 bg-slate-200 rounded-lg cursor-pointer"
              />
            </div>

            {/* Voice Slider */}
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="w-16 font-bold text-slate-700">Voice</span>
              <input
                type="range"
                min="0"
                max="100"
                value={voiceVol}
                onChange={(e) => setVoiceVol(Number(e.target.value))}
                className="flex-1 accent-black h-1.5 bg-slate-200 rounded-lg cursor-pointer"
              />
            </div>

            {/* Effects Slider */}
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="w-16 font-bold text-slate-700">Effects</span>
              <input
                type="range"
                min="0"
                max="100"
                value={effectsVol}
                onChange={(e) => setEffectsVol(Number(e.target.value))}
                className="flex-1 accent-black h-1.5 bg-slate-200 rounded-lg cursor-pointer"
              />
            </div>
          </div>

          {/* 3. GAMEPLAY TOGGLES */}
          <div className="flex flex-col gap-3 border-b border-black/10 pb-5">
            <span className="text-xs font-black text-slate-950 uppercase tracking-wider flex items-center gap-1.5">
              <Sliders className="w-4 h-4 text-blue-600" /> Gameplay Options
            </span>

            {/* Team mode */}
            <div
              onClick={() => toggleSetting("teamMode")}
              className="flex items-start gap-2.5 cursor-pointer select-none group"
            >
              <div className="mt-0.5">
                {toggles.teamMode ? (
                  <CheckSquare className="w-4 h-4 text-[#D97706]" />
                ) : (
                  <Square className="w-4 h-4 text-slate-400 group-hover:text-slate-600" />
                )}
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  Team mode{" "}
                  <span className="text-[9px] font-black uppercase bg-rose-500 text-white px-1.5 py-0.2 rounded">
                    NEW!
                  </span>
                </span>
                <span className="text-[10px] text-slate-500">Thi đấu theo nhóm / đội</span>
              </div>
            </div>

            {/* Hide leaderboard */}
            <div
              onClick={() => toggleSetting("hideLeaderboard")}
              className="flex items-start gap-2.5 cursor-pointer select-none group"
            >
              <div className="mt-0.5">
                {toggles.hideLeaderboard ? (
                  <CheckSquare className="w-4 h-4 text-[#D97706]" />
                ) : (
                  <Square className="w-4 h-4 text-slate-400 group-hover:text-slate-600" />
                )}
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-bold text-slate-900">Hide leaderboard</span>
                <span className="text-[10px] text-slate-500">Ẩn bảng xếp hạng khi đang thi đấu</span>
              </div>
            </div>

            {/* Hide country flags */}
            <div
              onClick={() => toggleSetting("hideCountryFlags")}
              className="flex items-start gap-2.5 cursor-pointer select-none group"
            >
              <div className="mt-0.5">
                {toggles.hideCountryFlags ? (
                  <CheckSquare className="w-4 h-4 text-[#D97706]" />
                ) : (
                  <Square className="w-4 h-4 text-slate-400 group-hover:text-slate-600" />
                )}
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-bold text-slate-900">Hide country flags</span>
                <span className="text-[10px] text-slate-500">Ẩn cờ quốc gia cạnh tên thí sinh</span>
              </div>
            </div>

            {/* No Youtube media */}
            <div
              onClick={() => toggleSetting("noYoutubeMedia")}
              className="flex items-start gap-2.5 cursor-pointer select-none group"
            >
              <div className="mt-0.5">
                {toggles.noYoutubeMedia ? (
                  <CheckSquare className="w-4 h-4 text-[#D97706]" />
                ) : (
                  <Square className="w-4 h-4 text-slate-400 group-hover:text-slate-600" />
                )}
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-bold text-slate-900">No Youtube media</span>
                <span className="text-[10px] text-slate-500">Không hiển thị video Youtube</span>
              </div>
            </div>

            {/* Mute sound on players devices */}
            <div
              onClick={() => toggleSetting("muteOnDevices")}
              className="flex items-start gap-2.5 cursor-pointer select-none group"
            >
              <div className="mt-0.5">
                {toggles.muteOnDevices ? (
                  <CheckSquare className="w-4 h-4 text-[#D97706]" />
                ) : (
                  <Square className="w-4 h-4 text-slate-400 group-hover:text-slate-600" />
                )}
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-bold text-slate-900">Mute sound on devices</span>
                <span className="text-[10px] text-slate-500">Tắt tiếng trên thiết bị thí sinh</span>
              </div>
            </div>

            {/* Optimize performance */}
            <div
              onClick={() => toggleSetting("optimizePerformance")}
              className="flex items-start gap-2.5 cursor-pointer select-none group"
            >
              <div className="mt-0.5">
                {toggles.optimizePerformance ? (
                  <CheckSquare className="w-4 h-4 text-[#D97706]" />
                ) : (
                  <Square className="w-4 h-4 text-slate-400 group-hover:text-slate-600" />
                )}
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-bold text-slate-900">Optimize performance</span>
                <span className="text-[10px] text-slate-500">Giảm hiệu ứng nặng cho máy yếu</span>
              </div>
            </div>
          </div>

          {/* 4. SAFETY */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-black text-slate-950 uppercase tracking-wider flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-emerald-600" /> Safety
            </span>
            <div
              onClick={() => toggleSetting("safeNamesOnly")}
              className="flex items-start gap-2.5 cursor-pointer select-none group"
            >
              <div className="mt-0.5">
                {toggles.safeNamesOnly ? (
                  <CheckSquare className="w-4 h-4 text-[#D97706]" />
                ) : (
                  <Square className="w-4 h-4 text-slate-400" />
                )}
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-bold text-slate-900">Only safe player names</span>
                <span className="text-[10px] text-slate-500">Kiểm duyệt từ ngữ nhạy cảm</span>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* --- CHARACTER CUSTOMIZER MODAL (QUIZ.COM MODULAR BUILDER) --- */}
      {showCustomizer && (
        <CharacterCustomizerModal
          initialName={currentPlayerName}
          initialAvatar={currentPlayerAvatar}
          pinCode={room.code}
          onSave={onUpdatePlayer}
          onClose={() => setShowCustomizer(false)}
        />
      )}
    </div>
  );
};
