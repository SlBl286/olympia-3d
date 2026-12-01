"use client";

import React from "react";
import { Trophy, Award, Sparkles, Monitor } from "lucide-react";
import { useGameStore } from "@/features/game/stores/useGameStore";
import { AvatarDisplay } from "@/features/rooms/components/AvatarDisplay";

export const Fallback2DView: React.FC<{ type: "hero" | "stage" | "podium" }> = ({ type }) => {
  const players = useGameStore((s) => s.players);
  const ranked = [...players].sort((a, b) => b.score - a.score);

  if (type === "hero") {
    return (
      <div className="w-full h-full min-h-[420px] flex flex-col items-center justify-center p-8 bg-gradient-to-br from-sky-100 via-white to-amber-50 rounded-3xl border border-sky-200/80 shadow-xl relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(#0284c7_1px,transparent_1px)] [background-size:24px_24px] opacity-15" />
        <div className="relative z-10 flex flex-col items-center text-center">
          <div className="relative mb-6">
            <div className="w-36 h-36 rounded-full bg-gradient-to-tr from-amber-400 via-amber-200 to-yellow-100 flex items-center justify-center shadow-2xl border-4 border-amber-300 animate-pulse-subtle">
              <Trophy className="w-20 h-20 text-amber-600 drop-shadow-md" />
            </div>
            <div className="absolute -top-3 -right-3 w-10 h-10 rounded-full bg-sky-500 text-white flex items-center justify-center text-lg font-bold shadow-lg">
              👑
            </div>
          </div>
          <h3 className="text-2xl font-black text-sky-950 tracking-tight mb-2">
            OLYMPIA 3D VIRTUAL ARENA
          </h3>
          <p className="text-sm text-slate-600 max-w-md">
            Chế độ đồ họa 2D nhẹ tối ưu hóa cho thiết bị di động & cấu hình tiết kiệm pin.
          </p>
        </div>
      </div>
    );
  }

  if (type === "podium") {
    return (
      <div className="w-full h-full min-h-[450px] flex flex-col items-center justify-center p-8 bg-gradient-to-b from-sky-50 via-slate-50 to-amber-50 rounded-3xl border border-sky-200 shadow-xl">
        <div className="flex items-center gap-2 mb-6 text-amber-600 font-bold uppercase tracking-widest text-sm">
          <Sparkles className="w-5 h-5 text-amber-500" />
          Bục Vinh Danh 2D
        </div>
        <div className="grid grid-cols-3 items-end gap-4 w-full max-w-lg mb-6">
          {/* Rank 2 */}
          <div className="flex flex-col items-center">
            <AvatarDisplay avatar={ranked[1]?.avatar || "🥈"} size="sm" className="mb-2" />
            <div className="text-sm font-bold text-slate-800 text-center truncate w-full">
              {ranked[1]?.name}
            </div>
            <div className="text-xs text-sky-600 font-bold mb-2">{ranked[1]?.score} điểm</div>
            <div className="w-full h-28 bg-gradient-to-t from-slate-400 to-slate-200 rounded-t-xl flex items-center justify-center font-black text-white text-3xl shadow-md">
              2
            </div>
          </div>
          {/* Rank 1 */}
          <div className="flex flex-col items-center">
            <AvatarDisplay avatar={ranked[0]?.avatar || "🥇"} size="md" className="w-12 h-12 mb-2 animate-bounce" />
            <div className="text-base font-black text-amber-950 text-center truncate w-full">
              {ranked[0]?.name}
            </div>
            <div className="text-sm text-amber-600 font-black mb-2">{ranked[0]?.score} điểm</div>
            <div className="w-full h-40 bg-gradient-to-t from-amber-500 via-amber-400 to-yellow-300 rounded-t-xl flex flex-col items-center justify-center font-black text-white text-4xl shadow-xl border-t-4 border-amber-200">
              <Trophy className="w-8 h-8 mb-1 text-amber-800" />
              1
            </div>
          </div>
          {/* Rank 3 */}
          <div className="flex flex-col items-center">
            <AvatarDisplay avatar={ranked[2]?.avatar || "🥉"} size="sm" className="mb-2" />
            <div className="text-sm font-bold text-slate-800 text-center truncate w-full">
              {ranked[2]?.name}
            </div>
            <div className="text-xs text-amber-700 font-bold mb-2">{ranked[2]?.score} điểm</div>
            <div className="w-full h-20 bg-gradient-to-t from-amber-700 to-amber-600 rounded-t-xl flex items-center justify-center font-black text-white text-3xl shadow-md">
              3
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Stage 2D
  return (
    <div className="w-full h-full min-h-[400px] flex flex-col items-center justify-center p-6 bg-slate-900 text-white rounded-3xl relative overflow-hidden border border-sky-400/30">
      <div className="w-full max-w-xl bg-slate-800/90 rounded-2xl p-6 border border-sky-400/50 shadow-2xl text-center mb-6">
        <div className="flex items-center justify-center gap-2 text-sky-400 text-xs font-bold uppercase tracking-wider mb-2">
          <Monitor className="w-4 h-4" /> Màn hình LED Gameshow
        </div>
        <p className="text-lg font-bold text-amber-300">ĐƯỜNG LÊN ĐỈNH OLYMPIA</p>
      </div>
      <div className="grid grid-cols-4 gap-3 w-full max-w-2xl">
        {players.map((p, idx) => (
          <div key={p.id} className="bg-slate-800/80 p-3 rounded-xl border border-slate-700 text-center">
            <div className="text-xs text-sky-400 font-semibold">Bục {idx + 1}</div>
            <div className="text-sm font-bold truncate text-white">{p.name}</div>
            <div className="text-lg font-black text-amber-400 mt-1">{p.score} đ</div>
          </div>
        ))}
      </div>
    </div>
  );
};

