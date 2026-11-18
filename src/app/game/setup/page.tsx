"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useGameStore } from "@/features/game/stores/useGameStore";
import { Player } from "@/features/players/types";
import { SlidersHorizontal, ArrowRight, ArrowLeft, UserPlus, Trophy, Check, RotateCcw } from "lucide-react";
import { sound } from "@/lib/sound";

export default function GameSetupPage() {
  const router = useRouter();
  const currentPlayers = useGameStore((s) => s.players);
  const currentGameTitle = useGameStore((s) => s.gameTitle);
  const setPlayers = useGameStore((s) => s.setPlayers);
  const resetGame = useGameStore((s) => s.resetGame);

  const [title, setTitle] = useState(currentGameTitle);
  const [playersList, setPlayersList] = useState<Player[]>(currentPlayers);
  const [isSaved, setIsSaved] = useState(false);

  const handlePlayerChange = (idx: number, field: keyof Player, value: string | number) => {
    setPlayersList((prev) => {
      const copy = [...prev];
      copy[idx] = { ...copy[idx], [field]: value };
      return copy;
    });
  };

  const handleSaveAndStart = (e: React.FormEvent) => {
    e.preventDefault();
    sound.playCorrect();
    useGameStore.setState({ gameTitle: title });
    setPlayers(playersList);
    setIsSaved(true);
    setTimeout(() => {
      router.push("/game");
    }, 400);
  };

  return (
    <div className="flex-1 bg-slate-50 py-10 px-4">
      <div className="max-w-4xl mx-auto flex flex-col gap-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-100 text-sky-800 text-xs font-bold mb-2">
              <SlidersHorizontal className="w-3.5 h-3.5" /> Thiết lập trận đấu
            </div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">
              CẤU HÌNH ĐẤU TRƯỜNG 3D
            </h1>
            <p className="text-sm text-slate-500">
              Tùy chỉnh thông tin 4 nhà leo núi, trường THPT đại diện và điểm số xuất phát.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/rooms"
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Quay lại
            </Link>
            <button
              type="button"
              onClick={() => {
                resetGame();
                setPlayersList(useGameStore.getState().players);
              }}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Đặt lại mặc định
            </button>
          </div>
        </div>

        {/* Setup Form */}
        <form onSubmit={handleSaveAndStart} className="flex flex-col gap-6">
          {/* Match Title */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col gap-3">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Tên trận đấu / Cuộc thi:
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: CHUNG KẾT NĂM - ĐƯỜNG LÊN ĐỈNH OLYMPIA 3D"
              className="px-4 py-3 rounded-2xl border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {/* 4 Contestants Configuration */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {playersList.map((player, idx) => (
              <div
                key={player.id}
                className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm flex flex-col gap-4"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-sky-500 text-white font-black text-xs flex items-center justify-center">
                      Vị trí {idx + 1}
                    </span>
                    <span className="text-xs font-bold text-slate-600">Thí sinh {idx + 1}</span>
                  </div>
                  <span className="text-2xl">{player.avatar}</span>
                </div>

                <div className="flex flex-col gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
                      Họ và tên thí sinh:
                    </label>
                    <input
                      type="text"
                      value={player.name}
                      onChange={(e) => handlePlayerChange(idx, "name", e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
                      Trường THPT:
                    </label>
                    <input
                      type="text"
                      value={player.school}
                      onChange={(e) => handlePlayerChange(idx, "school", e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
                        Điểm khởi đầu:
                      </label>
                      <input
                        type="number"
                        value={player.score}
                        onChange={(e) =>
                          handlePlayerChange(idx, "score", parseInt(e.target.value) || 0)
                        }
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-amber-600 focus:outline-none focus:ring-2 focus:ring-sky-500"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
                        Avatar biểu tượng:
                      </label>
                      <input
                        type="text"
                        value={player.avatar}
                        onChange={(e) => handlePlayerChange(idx, "avatar", e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-center focus:outline-none focus:ring-2 focus:ring-sky-500"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Submit Button */}
          <div className="flex items-center justify-end gap-3 pt-4">
            <Link
              href="/game"
              className="px-6 py-3 rounded-2xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-100 transition-colors"
            >
              Hủy bỏ
            </Link>
            <button
              type="submit"
              className="flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-600 text-white font-black text-sm shadow-xl shadow-sky-500/25 hover:scale-105 transition-all"
            >
              <Check className="w-4 h-4" /> Lưu cấu hình & Bước vào Đấu Trường 3D
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

