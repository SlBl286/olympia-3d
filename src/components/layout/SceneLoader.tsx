"use client";

import React from "react";
import { Loader2, Sparkles } from "lucide-react";

interface SceneLoaderProps {
  title?: string;
}

export const SceneLoader: React.FC<SceneLoaderProps> = ({ title = "Đang kết nối không gian 3D..." }) => {
  return (
    <div className="w-full h-full min-h-[350px] flex flex-col items-center justify-center p-6 bg-gradient-to-br from-sky-50 via-white to-amber-50 rounded-2xl border border-sky-100/80 shadow-inner">
      <div className="relative flex items-center justify-center mb-4">
        <div className="w-16 h-16 rounded-full border-4 border-sky-200 border-t-amber-500 animate-spin" />
        <Sparkles className="w-6 h-6 text-amber-500 absolute animate-pulse" />
      </div>
      <p className="text-sm font-semibold text-sky-950 tracking-wide animate-pulse">
        {title}
      </p>
      <p className="text-xs text-slate-500 mt-1">WebGL 3D Engine • Three.js & R3F</p>
    </div>
  );
};

