"use client";

import dynamic from "next/dynamic";
import { SceneLoader } from "@/components/layout/SceneLoader";
import { Fallback2DView } from "@/components/layout/Fallback2DView";
import { useGameStore } from "@/features/game/stores/useGameStore";

const PodiumScene3D = dynamic(() => import("@/three/scenes/PodiumScene"), {
  ssr: false,
  loading: () => <SceneLoader title="Đang vinh danh 3D & Trao Vòng Nguyệt Quế..." />,
});

export const DynamicPodiumScene: React.FC = () => {
  const is2DFallback = useGameStore((s) => s.is2DFallback);

  if (is2DFallback) {
    return <Fallback2DView type="podium" />;
  }

  return <PodiumScene3D />;
};

