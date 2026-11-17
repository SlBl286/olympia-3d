"use client";

import dynamic from "next/dynamic";
import { SceneLoader } from "@/components/layout/SceneLoader";
import { Fallback2DView } from "@/components/layout/Fallback2DView";
import { useGameStore } from "@/features/game/stores/useGameStore";

const HomepageScene3D = dynamic(() => import("@/three/scenes/HomepageScene"), {
  ssr: false,
  loading: () => <SceneLoader title="Khởi tạo Trophy 3D & Không gian Olympia..." />,
});

export const DynamicHomepageScene: React.FC = () => {
  const is2DFallback = useGameStore((s) => s.is2DFallback);

  if (is2DFallback) {
    return <Fallback2DView type="hero" />;
  }

  return <HomepageScene3D />;
};

