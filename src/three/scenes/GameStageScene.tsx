"use client";

import React, { Suspense, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, OrbitControls } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import * as THREE from "three";
import { Stage3D } from "../components/Stage3D";
import { useGameStore, CameraStageMode } from "@/features/game/stores/useGameStore";

function DynamicStageCamera({ cameraMode }: { cameraMode: CameraStageMode }) {
  const activePlayerIndex = useGameStore((s) => s.activePlayerIndex);

  useFrame((state, delta) => {
    const { camera } = state;
    const targetPos = new THREE.Vector3();
    const targetLookAt = new THREE.Vector3();

    switch (cameraMode) {
      case "SCREEN_FOCUS":
        targetPos.set(0, 3.8, 3.5);
        targetLookAt.set(0, 4.2, -6);
        break;
      case "PODIUM_FOCUS":
        // Angle towards active podium
        const xOffset = (activePlayerIndex - 1.5) * 2.2;
        targetPos.set(xOffset, 2.8, 4.8);
        targetLookAt.set(xOffset * 0.8, 1.4, 1.8);
        break;
      case "WINNER_DRAMA":
        targetPos.set(0, 1.2, 5.5);
        targetLookAt.set(0, 3.0, 0);
        break;
      case "OVERVIEW":
      default:
        targetPos.set(0, 4.8, 9.8);
        targetLookAt.set(0, 2.6, -1);
        break;
    }

    camera.position.lerp(targetPos, delta * 2.5);
    camera.lookAt(targetLookAt);
  });

  return null;
}

export const GameStageScene: React.FC = () => {
  const cameraMode = useGameStore((s) => s.cameraMode);

  return (
    <div className="w-full h-full relative cursor-grab active:cursor-grabbing">
      <Canvas
        camera={{ position: [0, 4.8, 9.8], fov: 48 }}
        gl={{ antialias: true, alpha: true }}
        shadows
      >
        <DynamicStageCamera cameraMode={cameraMode} />

        {/* Ambient Arena Lighting - Modern Clean Bright Light */}
        <ambientLight intensity={1.4} />
        <directionalLight
          position={[6, 14, 8]}
          intensity={2.8}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0001}
        />
        <directionalLight position={[-8, 10, -4]} intensity={1.5} color="#38BDF8" />
        <pointLight position={[0, 6, 2]} intensity={2.0} color="#FDE047" />

        <Suspense fallback={null}>
          <Stage3D />

          <ContactShadows
            position={[0, -1.2, 0]}
            opacity={0.55}
            scale={26}
            blur={2.5}
            far={6}
            color="#0284C7"
          />

          <EffectComposer>
            <Bloom
              luminanceThreshold={0.8}
              luminanceSmoothing={0.25}
              intensity={0.4}
              mipmapBlur
            />
          </EffectComposer>
        </Suspense>

        <OrbitControls
          enablePan={false}
          maxPolarAngle={Math.PI / 2.05}
          minDistance={4}
          maxDistance={15}
          target={[0, 2.2, 0]}
        />
      </Canvas>
    </div>
  );
};

export default GameStageScene;

