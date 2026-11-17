"use client";

import React from "react";
import { useGameStore, CameraStageMode } from "@/features/game/stores/useGameStore";
import { Video, Monitor, User, Sparkles } from "lucide-react";
import { sound } from "@/lib/sound";
import { cn } from "@/lib/utils";

export const CameraModeControls: React.FC = () => {
  const cameraMode = useGameStore((s) => s.cameraMode);
  const setCameraMode = useGameStore((s) => s.setCameraMode);

  const modes: { id: CameraStageMode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "OVERVIEW", label: "Toàn Cảnh 3D", icon: Video },
    { id: "SCREEN_FOCUS", label: "Màn Hình LED", icon: Monitor },
    { id: "PODIUM_FOCUS", label: "Bục Thí Sinh", icon: User },
    { id: "WINNER_DRAMA", label: "Điện Ảnh", icon: Sparkles },
  ];

  return (
    <div className="flex items-center gap-1.5 p-1 bg-white/90 backdrop-blur rounded-xl border border-sky-200/80 shadow-sm">
      <span className="text-[10px] font-bold text-slate-400 px-2 uppercase hidden sm:inline">
        Góc Máy 3D:
      </span>
      {modes.map((m) => {
        const Icon = m.icon;
        const isActive = cameraMode === m.id;
        return (
          <button
            key={m.id}
            onClick={() => {
              sound.playClick();
              setCameraMode(m.id);
            }}
            className={cn(
              "flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all",
              isActive
                ? "bg-sky-500 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-100"
            )}
          >
            <Icon className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{m.label}</span>
          </button>
        );
      })}
    </div>
  );
};

