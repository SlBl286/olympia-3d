"use client";

import dynamic from "next/dynamic";
import { SceneLoader } from "@/components/layout/SceneLoader";
import { Fallback2DView } from "@/components/layout/Fallback2DView";
import { useGameStore } from "@/features/game/stores/useGameStore";

const GameStageScene3D = dynamic(() => import("@/three/scenes/GameStageScene"), {
  ssr: false,
  loading: () => <SceneLoader title="Đang dựng Sân khấu 3D & 4 Bục thi đấu..." />,
});

export const DynamicGameStageScene: React.FC = () => {
  const is2DFallback = useGameStore((s) => s.is2DFallback);

  if (is2DFallback) {
    return <Fallback2DView type="stage" />;
  }

  return <GameStageScene3D />;
};

