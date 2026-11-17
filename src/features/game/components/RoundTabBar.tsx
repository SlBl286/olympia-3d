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
  { id: "KHOI_DONG", label: "Khởi Động", sublabel: "10s", icon: Zap },
  { id: "VUOT_CNV", label: "VCNV", sublabel: "Từ khóa", icon: HelpCircle },
  { id: "TANG_TOC", label: "Tăng Tốc", sublabel: "30s", icon: Gauge },
  { id: "VE_DICH", label: "Về Đích", sublabel: "Gói câu hỏi", icon: Flag },
  { id: "FINISHED", label: "Vinh Quang", sublabel: "Bục vinh danh", icon: Award },
];

export const RoundTabBar: React.FC = () => {
  const currentRound = useGameStore((s) => s.currentRound);
  const setRound = useGameStore((s) => s.setRound);

  return (
    <div className="w-full bg-[#FFFDF9] rounded-2xl border-2 border-black p-2 shadow-[2px_3px_0px_#000]">
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        {ROUNDS.map((r, idx) => {
          const isActive = currentRound === r.id;
          return (
            <button
              key={r.id}
              onClick={() => setRound(r.id)}
              className={cn(
                "flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-left transition-all duration-150 shrink-0 border-2 border-black",
                isActive
                  ? "bg-[#FFB74D] text-black shadow-[2px_2px_0px_#000] scale-[1.02]"
                  : "bg-white text-slate-700 hover:bg-slate-100"
              )}
            >
              <div
                className={cn(
                  "w-5 h-5 rounded-lg flex items-center justify-center font-black text-[11px] border border-black",
                  isActive ? "bg-white text-black" : "bg-slate-100 text-slate-800"
                )}
              >
                {idx + 1}
              </div>
              <div>
                <div className="text-xs font-black leading-tight">{r.label}</div>
                <div className="text-[10px] text-slate-500 leading-tight font-medium">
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
