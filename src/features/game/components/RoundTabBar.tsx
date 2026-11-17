"use client";

import React from "react";
import { useGameStore } from "@/features/game/stores/useGameStore";
import { OlympiaRoundType } from "@/features/questions/types";
import { Zap, HelpCircle, Gauge, Flag, Award } from "lucide-react";
import { cn } from "@/lib/utils";

interface RoundTab {
  id: OlympiaRoundType | "FINISHED";
  label: string;
  sublabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ROUNDS: RoundTab[] = [
  { id: "KHOI_DONG", label: "Khởi Động", sublabel: "Tốc độ 10s", icon: Zap },
  { id: "VUOT_CNV", label: "Vượt Chướng Ngại Vật", sublabel: "4 hàng ngang & từ khóa", icon: HelpCircle },
  { id: "TANG_TOC", label: "Tăng Tốc", sublabel: "30s • 40-30-20-10đ", icon: Gauge },
  { id: "VE_DICH", label: "Về Đích", sublabel: "Gói câu hỏi & Ngôi sao", icon: Flag },
  { id: "FINISHED", label: "Vinh Quang", sublabel: "Bục 3D & Vòng nguyệt quế", icon: Award },
];

export const RoundTabBar: React.FC = () => {
  const currentRound = useGameStore((s) => s.currentRound);
  const setRound = useGameStore((s) => s.setRound);

  return (
    <div className="w-full bg-white/90 backdrop-blur border-b border-sky-100 px-4 py-2.5">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
        {ROUNDS.map((r, idx) => {
          const Icon = r.icon;
          const isActive = currentRound === r.id;
          return (
            <button
              key={r.id}
              onClick={() => setRound(r.id)}
              className={cn(
                "flex items-center gap-2.5 px-4 py-2 rounded-xl text-left transition-all duration-200 shrink-0",
                isActive
                  ? "bg-gradient-to-r from-sky-500 to-indigo-600 text-white shadow-md shadow-sky-500/25 scale-[1.02]"
                  : "bg-slate-50 text-slate-600 hover:bg-sky-50/80 hover:text-sky-700 border border-slate-200/60"
              )}
            >
              <div
                className={cn(
                  "w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs",
                  isActive ? "bg-white/20 text-white" : "bg-sky-100 text-sky-700"
                )}
              >
                {idx + 1}
              </div>
              <div>
                <div className="text-xs font-bold leading-tight">{r.label}</div>
                <div
                  className={cn(
                    "text-[10px] leading-tight",
                    isActive ? "text-sky-100" : "text-slate-400"
                  )}
                >
                  {r.sublabel}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

