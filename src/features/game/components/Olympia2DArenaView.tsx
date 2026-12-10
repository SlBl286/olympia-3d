"use client";

import React, { useState } from "react";
import { useGameStore } from "@/features/game/stores/useGameStore";
import { useAuthStore } from "@/features/auth/stores/useAuthStore";
import { PlayerCardsBar } from "@/features/game/components/PlayerCardsBar";
import { KhoiDongRoundView } from "@/features/game/components/KhoiDongRoundView";
import { VuotCNVRoundView } from "@/features/game/components/VuotCNVRoundView";
import { TangTocRoundView } from "@/features/game/components/TangTocRoundView";
import { VeDichRoundView } from "@/features/game/components/VeDichRoundView";
import { Trophy, RotateCcw, CheckCircle2, ShieldAlert, Pause, Play, Crown, X, ArrowLeft, Trash2 } from "lucide-react";
import Link from "next/link";
import { sound } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { AvatarDisplay } from "@/features/rooms/components/AvatarDisplay";

interface Olympia2DArenaViewProps {
  roomTitle: string;
  pinCode?: string;
  onExit?: () => void;
  isHost?: boolean;
  currentPlayerId?: string;
  gameState?: any;
  serverOffset?: number;
  onTogglePause?: () => void;
  onCancelRoom?: () => void;
  onOlympiaAction?: (subAction: string, extra?: Record<string, any>) => Promise<any>;
}

export const Olympia2DArenaView: React.FC<Olympia2DArenaViewProps> = ({
  roomTitle,
  pinCode,
  onExit,
  isHost = false,
  currentPlayerId,
  gameState,
  serverOffset = 0,
  onTogglePause,
  onCancelRoom,
  onOlympiaAction,
}) => {
  const currentRound = useGameStore((s) => s.currentRound);
  const resetGame = useGameStore((s) => s.resetGame);
  const players = useGameStore((s) => s.players);
  const gameId = useGameStore((s) => s.gameId);

  const user = useAuthStore((s) => s.user);
  const openAuthModal = useAuthStore((s) => s.openAuthModal);

  const [savedStatus, setSavedStatus] = useState<{ saved: boolean; message: string } | null>(null);
  const [showLeaderboardModal, setShowLeaderboardModal] = useState(false);

  const ranked = [...players].sort((a, b) => b.score - a.score);
  const champion = ranked[0] || players[0];

  const handleSaveToLeaderboard = async () => {
    sound.playClick();
    try {
      const res = await fetch("/api/leaderboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user?.id || null,
          username: user ? user.username : champion.name,
          roomId: gameId,
          roomTitle,
          format: "OLYMPIA",
          score: champion.score,
          accuracy: 85,
          highestStreak: 4,
        }),
      });
      const data = await res.json();
      setSavedStatus({
        saved: data.saved,
        message: data.message,
      });
      if (data.saved) sound.playCorrect();
    } catch {
      // ignore
    }
  };

  const roundLabelMap: Record<string, string> = {
    KHOI_DONG: "V1: Khởi Động",
    VUOT_CNV: "V2: Vượt CNV",
    TANG_TOC: "V3: Tăng Tốc",
    VE_DICH: "V4: Về Đích",
    FINISHED: "Tổng Kết",
  };

  return (
    <div className="w-full min-h-[calc(100vh-14px)] flex flex-col gap-2.5 px-2 sm:px-4 pb-4 relative">
      {/* --- MERGED COMPACT TOP HEADER BAR (Exit + PIN + Title + Round + Controls) --- */}
      <div className="bg-[#FFFDF9] rounded-2xl border-2 border-black px-3 py-1.5 shadow-[2px_2px_0px_#000] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-wrap">
          {onExit && (
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onExit();
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white hover:bg-slate-100 border-2 border-black text-[11px] font-black text-slate-800 shadow-[1px_1px_0px_#000] shrink-0"
              title="Rời về danh sách phòng"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Danh sách</span>
            </button>
          )}
          {pinCode && (
            <span className="text-[11px] font-mono font-black text-slate-900 bg-[#FFE58F] px-2.5 py-1 rounded-xl border-2 border-black shadow-[1px_1px_0px_#000] shrink-0">
              PIN: {pinCode}
            </span>
          )}
          <span className="text-[10px] font-black uppercase text-black bg-[#C7F284] px-2 py-0.5 rounded-full border border-black shrink-0">
            {roundLabelMap[currentRound] || "Olympia"}
          </span>
          <h1 className="text-xs sm:text-sm font-black text-slate-900 tracking-tight truncate max-w-[220px] sm:max-w-md">
            {roomTitle}
          </h1>
        </div>

        <div className="flex items-center gap-1.5">
          {isHost && onTogglePause && (
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onTogglePause();
              }}
              className={cn(
                "flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-black border-2 border-black shadow-[1.5px_1.5px_0px_#000] active:translate-y-[1px] transition-all",
                gameState?.isPaused || gameState?.olympia?.isPaused
                  ? "bg-[#C7F284] text-black"
                  : "bg-[#FFE58F] text-amber-950"
              )}
            >
              {gameState?.isPaused || gameState?.olympia?.isPaused ? (
                <>
                  <Play className="w-3 h-3 fill-black" />
                  <span>Tiếp tục</span>
                </>
              ) : (
                <>
                  <Pause className="w-3 h-3 fill-amber-950" />
                  <span>Tạm dừng</span>
                </>
              )}
            </button>
          )}

          {isHost && onCancelRoom ? (
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                if (confirm("Huỷ phòng hiện tại? Phòng sẽ bị xoá và mọi người không thể vào lại!")) {
                  onCancelRoom();
                }
              }}
              className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-rose-500 hover:bg-rose-600 text-white border-2 border-black text-[11px] font-black transition-colors shadow-[1.5px_1.5px_0px_#000] active:translate-y-[1px]"
            >
              <Trash2 className="w-3 h-3" /> <span className="hidden sm:inline">Huỷ phòng</span>
            </button>
          ) : !gameState ? (
            <button
              onClick={() => {
                if (confirm("Đặt lại điểm số trận đấu?")) {
                  resetGame();
                  setSavedStatus(null);
                }
              }}
              className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white border-2 border-black text-[11px] font-black hover:bg-slate-50 transition-colors shadow-[1.5px_1.5px_0px_#000]"
            >
              <RotateCcw className="w-3 h-3" /> <span className="hidden sm:inline">Làm mới</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setShowLeaderboardModal(true);
            }}
            className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#FFB74D] hover:bg-[#ffa726] text-black text-[11px] font-black border-2 border-black shadow-[1.5px_1.5px_0px_#000] active:translate-y-[1px] transition-all"
          >
            <Trophy className="w-3 h-3" /> <span>Xếp hạng</span>
          </button>
        </div>
      </div>

      {/* --- HOST PAUSED BANNER --- */}
      {(gameState?.isPaused || gameState?.olympia?.isPaused) && (
        <div className="w-full bg-[#FFE58F] text-amber-950 px-3 py-2 rounded-xl border-2 border-black shadow-[2px_2px_0px_#000] flex items-center justify-between text-xs font-black animate-pulse">
          <span>
            ⏸ Trận đấu Olympia đang tạm dừng {isHost ? "(Bấm 'Tiếp tục' ở góc trên để tiếp tục)" : "(Chờ chủ phòng)"}
          </span>
        </div>
      )}

      {/* --- ACTIVE ROUND VIEW (Centered 80% width on desktop) --- */}
      <div className="w-full lg:w-[80%] mx-auto flex-1 flex flex-col justify-start pt-1">
        {currentRound === "KHOI_DONG" && (
          <KhoiDongRoundView
            isHost={isHost}
            currentPlayerId={currentPlayerId}
            gameState={gameState}
            serverOffset={serverOffset}
            onOlympiaAction={onOlympiaAction}
          />
        )}
        {currentRound === "VUOT_CNV" && (
          <VuotCNVRoundView
            isHost={isHost}
            currentPlayerId={currentPlayerId}
            gameState={gameState}
            serverOffset={serverOffset}
            onOlympiaAction={onOlympiaAction}
          />
        )}
        {currentRound === "TANG_TOC" && (
          <TangTocRoundView
            isHost={isHost}
            currentPlayerId={currentPlayerId}
            gameState={gameState}
            serverOffset={serverOffset}
            onOlympiaAction={onOlympiaAction}
          />
        )}
        {currentRound === "VE_DICH" && (
          <VeDichRoundView
            isHost={isHost}
            currentPlayerId={currentPlayerId}
            gameState={gameState}
            serverOffset={serverOffset}
            onOlympiaAction={onOlympiaAction}
          />
        )}
        {currentRound === "FINISHED" && (
          <div className="p-6 sm:p-8 text-center bg-[#FFFDF9] rounded-3xl border-[3px] border-black shadow-[6px_7px_0px_#000] flex flex-col items-center animate-scaleUp gap-5">
            {/* Champion Spotlight Card */}
            <div className="w-full max-w-xl p-6 rounded-3xl bg-gradient-to-br from-[#FFF8DB] via-[#FFE58F] to-[#FFB74D] border-[3px] border-black shadow-[4px_5px_0px_#000] flex flex-col items-center relative overflow-hidden">
              <div className="px-3.5 py-1 rounded-full bg-black text-[#FFE58F] text-[11px] font-black uppercase tracking-widest flex items-center gap-1.5 mb-3 shadow">
                <Crown className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                <span>NHÀ VÔ ĐỊCH OLYMPIA — VÒNG NGUYỆT QUẾ</span>
              </div>

              <div className="relative mb-3">
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 text-3xl animate-bounce z-10 select-none">
                  👑
                </div>
                <AvatarDisplay
                  avatar={champion?.avatar}
                  size="lg"
                  className="ring-4 ring-black shadow-[4px_4px_0px_#000]"
                />
              </div>

              <h2 className="text-2xl sm:text-3xl font-black text-slate-950 tracking-tight">
                {champion?.name || "Quán quân"}
              </h2>
              <div className="mt-2 px-5 py-1.5 rounded-full bg-[#C7F284] border-2 border-black shadow-[2px_2px_0px_#000] font-mono font-black text-base sm:text-lg text-black">
                🏆 {champion?.score ?? 0} ĐIỂM
              </div>
              <p className="text-xs font-bold text-amber-950/80 mt-2">
                Xuất sắc vượt qua 4 vòng thi Khởi Động • VCNV • Tăng Tốc • Về Đích!
              </p>
            </div>

            {/* Full Ranked Leaderboard with Avatars */}
            <div className="w-full max-w-xl bg-white rounded-2xl border-2 border-black shadow-[3px_4px_0px_#000] p-4 sm:p-5 text-left">
              <div className="flex items-center justify-between border-b-2 border-slate-100 pb-2.5 mb-3">
                <span className="text-xs font-black uppercase text-slate-800 flex items-center gap-1.5">
                  <Trophy className="w-4 h-4 text-amber-500" /> Bảng xếp hạng chung cuộc
                </span>
                <span className="text-[11px] font-bold text-slate-500">
                  {ranked.length} thí sinh
                </span>
              </div>

              <div className="flex flex-col gap-2">
                {ranked.map((p, idx) => {
                  const isChamp = idx === 0;
                  const isMe = Boolean(currentPlayerId && p.id === currentPlayerId);
                  const rankBadge =
                    idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `#${idx + 1}`;

                  return (
                    <div
                      key={p.id || idx}
                      className={cn(
                        "flex items-center justify-between p-3 rounded-2xl border-2 transition-all",
                        isChamp
                          ? "bg-[#FFF8DB] border-black shadow-[2px_2px_0px_#000]"
                          : isMe
                          ? "bg-sky-50 border-black"
                          : "bg-slate-50 border-slate-200"
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={cn(
                            "w-8 h-8 rounded-xl font-black text-sm flex items-center justify-center border border-black shrink-0",
                            isChamp
                              ? "bg-[#FFB74D] text-black"
                              : idx === 1
                              ? "bg-slate-200 text-slate-800"
                              : idx === 2
                              ? "bg-amber-700 text-white"
                              : "bg-white text-slate-700"
                          )}
                        >
                          {rankBadge}
                        </span>
                        <AvatarDisplay avatar={p.avatar} size="sm" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-sm font-black text-slate-900 truncate">
                              {p.name}
                            </span>
                            {isChamp && (
                              <span className="px-2 py-0.5 rounded-full bg-black text-[#FFE58F] text-[9px] font-black uppercase">
                                👑 Vô địch
                              </span>
                            )}
                            {isMe && (
                              <span className="px-2 py-0.5 rounded-full bg-[#C7F284] text-black border border-black text-[9px] font-black uppercase">
                                Bạn
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <span className="font-mono font-black text-sm sm:text-base text-slate-900 shrink-0 ml-2">
                        {p.score}đ
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Save to Leaderboard Action & Status */}
            <div className="w-full max-w-xl">
              {!savedStatus ? (
                <button
                  onClick={handleSaveToLeaderboard}
                  className="w-full py-3 rounded-full bg-[#C7F284] text-black font-black text-sm border-2 border-black shadow-[3px_4px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center gap-2"
                >
                  <Trophy className="w-4 h-4" /> Lưu điểm vào Bảng Xếp Hạng
                </button>
              ) : (
                <div
                  className={cn(
                    "p-4 rounded-2xl border-2 border-black text-xs font-bold text-left flex items-start gap-2 shadow-[2px_2px_0px_#000]",
                    savedStatus.saved ? "bg-[#C7F284]/40" : "bg-[#FFA39E]/40"
                  )}
                >
                  {savedStatus.saved ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                  ) : (
                    <ShieldAlert className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1">
                    <p className="leading-relaxed">{savedStatus.message}</p>
                    {!user && (
                      <button
                        onClick={() => openAuthModal("LOGIN")}
                        className="mt-2 px-4 py-1.5 rounded-full bg-[#C7F284] text-black font-black text-xs border-2 border-black shadow-[1px_1px_0px_#000]"
                      >
                        Đăng nhập ngay
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/leaderboard"
                className="px-6 py-2.5 rounded-full bg-[#C7F284] text-black font-black text-xs border-2 border-black shadow-[2px_3px_0px_#000] hover:scale-105 transition-all flex items-center gap-1.5"
              >
                <Trophy className="w-3.5 h-3.5" /> Xem bảng xếp hạng
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* --- CONTESTANT AVATARS BAR (Bottom circular strip) --- */}
      <div className="w-full pt-1">
        <PlayerCardsBar gameState={gameState} />
      </div>

      {/* --- LIVE ROOM LEADERBOARD POPUP MODAL --- */}
      {showLeaderboardModal && (
        <div
          onClick={() => setShowLeaderboardModal(false)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FFFDF9] rounded-3xl p-5 sm:p-6 max-w-md w-full border-[3px] border-black shadow-[6px_7px_0px_#000] flex flex-col gap-4 animate-scaleUp"
          >
            <div className="flex items-center justify-between border-b-2 border-black pb-3">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-500" />
                <h3 className="text-base font-black text-slate-900">
                  Bảng xếp hạng phòng hiện tại
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowLeaderboardModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 border-2 border-black flex items-center justify-center text-black"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-2 max-h-80 overflow-y-auto pr-1">
              {ranked.map((p, idx) => {
                const isMe = Boolean(currentPlayerId && p.id === currentPlayerId);
                const rankBadge =
                  idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `#${idx + 1}`;
                return (
                  <div
                    key={p.id || idx}
                    className={cn(
                      "flex items-center justify-between p-2.5 rounded-2xl border-2",
                      idx === 0
                        ? "bg-[#FFF8DB] border-black shadow-[2px_2px_0px_#000]"
                        : isMe
                        ? "bg-sky-50 border-black"
                        : "bg-white border-slate-200"
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-7 h-7 rounded-xl bg-[#FFB74D] text-black font-black text-xs flex items-center justify-center border border-black shrink-0">
                        {rankBadge}
                      </span>
                      <AvatarDisplay
                        avatar={p.avatar}
                        size="sm"
                        className="w-8 h-8 text-xs border-[1.5px] shadow-none"
                      />
                      <span className="text-xs sm:text-sm font-black text-slate-900 truncate">
                        {p.name}
                      </span>
                      {isMe && (
                        <span className="px-2 py-0.5 rounded-full bg-[#C7F284] text-black border border-black text-[9px] font-black uppercase shrink-0">
                          Bạn
                        </span>
                      )}
                    </div>
                    <span className="font-mono font-black text-sm text-amber-700 shrink-0 ml-2">
                      {p.score}đ
                    </span>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowLeaderboardModal(false)}
              className="w-full py-2.5 rounded-xl bg-black text-[#C7F284] font-black text-xs uppercase tracking-wider"
            >
              Đóng
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
