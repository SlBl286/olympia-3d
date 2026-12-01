"use client";

import React from "react";
import { useGameStore } from "@/features/game/stores/useGameStore";
import { OlympiaRoundType } from "@/features/questions/types";
import { Zap, HelpCircle, Gauge, Flag, Award } from "lucide-react";
import { cn } from "@/lib/utils";

interface RoundMeta {
  id: OlympiaRoundType | "FINISHED";
  step: number;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ROUNDS: RoundMeta[] = [
  { id: "KHOI_DONG", step: 1, label: "Vòng 1: Khởi Động", icon: Zap },
  { id: "VUOT_CNV", step: 2, label: "Vòng 2: Vượt Chướng Ngại Vật", icon: HelpCircle },
  { id: "TANG_TOC", step: 3, label: "Vòng 3: Tăng Tốc", icon: Gauge },
  { id: "VE_DICH", step: 4, label: "Vòng 4: Về Đích", icon: Flag },
  { id: "FINISHED", step: 5, label: "Vinh Quang — Tổng Kết", icon: Award },
];

export const RoundTabBar: React.FC = () => {
  const currentRound = useGameStore((s) => s.currentRound);
  const active = ROUNDS.find((r) => r.id === currentRound) || ROUNDS[0];
  const Icon = active.icon;

  return (
    <div className="w-full bg-[#FFFDF9] rounded-2xl border-2 border-black px-3.5 py-1.5 shadow-[2px_2px_0px_#000] flex items-center justify-between gap-2 select-none">
      <div className="flex items-center gap-2">
        <span className="px-2.5 py-0.5 rounded-lg bg-[#FFB74D] text-black font-black text-[11px] border border-black flex items-center gap-1.5">
          <Icon className="w-3.5 h-3.5" />
          <span>{active.label}</span>
        </span>
      </div>

      {/* Non-clickable progress dots */}
      <div className="flex items-center gap-1.5">
        {ROUNDS.map((r) => (
          <span
            key={r.id}
            title={r.label}
            className={cn(
              "h-2 rounded-full transition-all border border-black",
              r.id === currentRound
                ? "w-6 bg-[#C7F284]"
                : r.step < active.step
                ? "w-2 bg-black"
                : "w-2 bg-slate-200"
            )}
          />
        ))}
      </div>
    </div>
  );
};
