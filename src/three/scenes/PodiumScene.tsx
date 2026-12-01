"use client";

import React, { Suspense, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, OrbitControls, Sparkles, Text } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import * as THREE from "three";
import { Trophy3D } from "../components/Trophy3D";
import { LaurelWreath3D } from "../components/LaurelWreath3D";
import { useGameStore } from "@/features/game/stores/useGameStore";

export const PodiumScene: React.FC = () => {
  const players = useGameStore((s) => s.players);
  // Sort players descending by score
  const ranked = [...players].sort((a, b) => b.score - a.score);

  const champion = ranked[0] || players[0];
  const runnerUp = ranked[1] || players[1];
  const thirdPlace = ranked[2] || players[2];
  const fourthPlace = ranked[3] || players[3];

  return (
    <div className="w-full h-full relative cursor-grab active:cursor-grabbing">
      <Canvas
        camera={{ position: [0, 3.8, 8.5], fov: 46 }}
        gl={{ antialias: true, alpha: true }}
        shadows
      >
        <ambientLight intensity={1.5} />
        <directionalLight
          position={[5, 12, 6]}
          intensity={3.2}
          castShadow
          shadow-mapSize={[1024, 1024]}
        />
        <directionalLight position={[-6, 6, -2]} intensity={1.5} color="#38BDF8" />
        <pointLight position={[0, 4, 3]} intensity={2.5} color="#FDE047" />

        <Suspense fallback={null}>
          <group position={[0, -0.8, 0]}>
            {/* --- CHAMPION PODIUM (RANK 1 - CENTER HIGHEST) --- */}
            <group position={[0, 0, 0]}>
              <mesh position={[0, 1.4, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[1.3, 1.5, 2.8, 32]} />
                <meshStandardMaterial
                  color="#F59E0B"
                  metalness={0.92}
                  roughness={0.15}
                  emissive="#B45309"
                  emissiveIntensity={0.25}
                />
              </mesh>
              {/* Gold Ring Trim */}
              <mesh position={[0, 2.8, 0]}>
                <torusGeometry args={[1.32, 0.08, 16, 32]} />
                <meshStandardMaterial color="#FEF08A" metalness={0.95} roughness={0.1} />
              </mesh>
              {/* Rank 1 Big Badge */}
              <Text
                position={[0, 1.4, 1.45]}
                fontSize={0.9}
                color="#FFFFFF"
                anchorX="center"
                anchorY="middle"
                fontWeight="bold"
              >
                1
              </Text>
              {/* Champion Name & Score */}
              <Text
                position={[0, 0.5, 1.45]}
                fontSize={0.28}
                color="#FEF3C7"
                anchorX="center"
                anchorY="middle"
                fontWeight="bold"
              >
                {champion?.name || "Quán quân"}
              </Text>
              <Text
                position={[0, 0.1, 1.45]}
                fontSize={0.35}
                color="#FFFFFF"
                anchorX="center"
                anchorY="middle"
                fontWeight="bold"
              >
                {champion?.score ?? 0} ĐIỂM
              </Text>

              {/* 3D Golden Trophy Cup on Champion's Platform */}
              <Trophy3D scale={0.75} position={[0, 2.9, 0]} />

              {/* Vòng Nguyệt Quế Hovering Above Champion Trophy */}
              <LaurelWreath3D scale={0.65} position={[0, 5.0, 0]} />
            </group>

            {/* --- RUNNER UP (RANK 2 - LEFT) --- */}
            <group position={[-2.8, 0, 0]}>
              <mesh position={[0, 1.0, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[1.1, 1.25, 2.0, 32]} />
                <meshStandardMaterial
                  color="#64748B"
                  metalness={0.88}
                  roughness={0.2}
                  emissive="#334155"
                  emissiveIntensity={0.2}
                />
              </mesh>
              <Text
                position={[0, 1.0, 1.2]}
                fontSize={0.75}
                color="#FFFFFF"
                anchorX="center"
                anchorY="middle"
                fontWeight="bold"
              >
                2
              </Text>
              <Text
                position={[0, 0.35, 1.2]}
                fontSize={0.24}
                color="#E2E8F0"
                anchorX="center"
                anchorY="middle"
                fontWeight="bold"
              >
                {runnerUp?.name || "—"}
              </Text>
              <Text
                position={[0, 0.05, 1.2]}
                fontSize={0.3}
                color="#FDE047"
                anchorX="center"
                anchorY="middle"
                fontWeight="bold"
              >
                {runnerUp ? `${runnerUp.score} ĐIỂM` : ""}
              </Text>
            </group>

            {/* --- THIRD PLACE (RANK 3 - RIGHT) --- */}
            <group position={[2.8, 0, 0]}>
              <mesh position={[0, 0.7, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[1.05, 1.2, 1.4, 32]} />
                <meshStandardMaterial
                  color="#B45309"
                  metalness={0.85}
                  roughness={0.22}
                  emissive="#78350F"
                  emissiveIntensity={0.2}
                />
              </mesh>
              <Text
                position={[0, 0.7, 1.15]}
                fontSize={0.65}
                color="#FFFFFF"
                anchorX="center"
                anchorY="middle"
                fontWeight="bold"
              >
                3
              </Text>
              <Text
                position={[0, 0.25, 1.15]}
                fontSize={0.22}
                color="#FEF3C7"
                anchorX="center"
                anchorY="middle"
                fontWeight="bold"
              >
                {thirdPlace?.name || "—"}
              </Text>
              <Text
                position={[0, -0.02, 1.15]}
                fontSize={0.28}
                color="#FDE047"
                anchorX="center"
                anchorY="middle"
                fontWeight="bold"
              >
                {thirdPlace ? `${thirdPlace.score} ĐIỂM` : ""}
              </Text>
            </group>

            {/* Stage Ground Base */}
            <mesh position={[0, -0.15, 0]} receiveShadow>
              <cylinderGeometry args={[6.5, 7, 0.3, 48]} />
              <meshStandardMaterial color="#0F172A" roughness={0.2} metalness={0.7} />
            </mesh>

            {/* Neon Base Ring */}
            <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[6.2, 6.4, 48]} />
              <meshStandardMaterial
                color="#0284C7"
                emissive="#38BDF8"
                emissiveIntensity={1.5}
                side={THREE.DoubleSide}
              />
            </mesh>

            {/* Golden Celebratory Sparks */}
            <Sparkles count={80} scale={10} size={3} speed={0.8} color="#FDE047" opacity={0.8} />

            <ContactShadows
              position={[0, -0.3, 0]}
              opacity={0.6}
              scale={16}
              blur={2.4}
              far={5}
              color="#0284C7"
            />
          </group>

          <EffectComposer>
            <Bloom
              luminanceThreshold={0.75}
              luminanceSmoothing={0.3}
              intensity={0.5}
              mipmapBlur
            />
          </EffectComposer>
        </Suspense>

        <OrbitControls
          enablePan={false}
          maxPolarAngle={Math.PI / 2.05}
          minDistance={4}
          maxDistance={12}
          target={[0, 1.6, 0]}
        />
      </Canvas>
    </div>
  );
};

export default PodiumScene;

