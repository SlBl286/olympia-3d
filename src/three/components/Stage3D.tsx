"use client";

import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Screen3D } from "./Screen3D";
import { PlayerPodium3D } from "./PlayerPodium3D";
import { useGameStore } from "@/features/game/stores/useGameStore";

export const Stage3D: React.FC = () => {
  const players = useGameStore((s) => s.players);
  const activePlayerIndex = useGameStore((s) => s.activePlayerIndex);
  const ringRef = useRef<THREE.Mesh>(null);
  const spotLightRef1 = useRef<THREE.SpotLight>(null);
  const spotLightRef2 = useRef<THREE.SpotLight>(null);

  // Sort players to calculate dynamic ranks 1..4
  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (ringRef.current) {
      ringRef.current.rotation.z = t * 0.1;
    }
    // Dynamic sweeping spotlights
    if (spotLightRef1.current) {
      spotLightRef1.current.position.x = Math.sin(t * 0.8) * 8;
      spotLightRef1.current.position.z = Math.cos(t * 0.8) * 3 - 2;
    }
    if (spotLightRef2.current) {
      spotLightRef2.current.position.x = -Math.sin(t * 0.8) * 8;
      spotLightRef2.current.position.z = Math.cos(t * 0.8) * 3 - 2;
    }
  });

  // Calculate arc positions for the 4 player podiums
  const podiumPositions: [number, number, number][] = [
    [-4.5, 0, 1.2], // Player 1 (Left Outer)
    [-1.6, 0, 2.2], // Player 2 (Left Inner)
    [1.6, 0, 2.2],  // Player 3 (Right Inner)
    [4.5, 0, 1.2],  // Player 4 (Right Outer)
  ];

  const podiumRotations: [number, number, number][] = [
    [0, 0.35, 0],
    [0, 0.12, 0],
    [0, -0.12, 0],
    [0, -0.35, 0],
  ];

  return (
    <group position={[0, -1, 0]}>
      {/* Dynamic Moving Spotlights */}
      <spotLight
        ref={spotLightRef1}
        position={[-8, 12, 2]}
        target-position={[0, 0, 0]}
        intensity={2.5}
        color="#38BDF8"
        angle={0.4}
        penumbra={0.7}
        castShadow
      />
      <spotLight
        ref={spotLightRef2}
        position={[8, 12, 2]}
        target-position={[0, 0, 0]}
        intensity={2.5}
        color="#F59E0B"
        angle={0.4}
        penumbra={0.7}
        castShadow
      />

      {/* Main Ground Arena Floor (Multi-tier) */}
      {/* Tier 1: Wide Low Stage Platform */}
      <mesh position={[0, -0.2, 0]} receiveShadow>
        <cylinderGeometry args={[14, 15, 0.4, 64]} />
        <meshStandardMaterial
          color="#F8FAFC"
          roughness={0.25}
          metalness={0.4}
        />
      </mesh>

      {/* Outer Illuminated Cyan Stage Neon Ring */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[11.8, 12.2, 64]} />
        <meshStandardMaterial
          color="#0284C7"
          emissive="#38BDF8"
          emissiveIntensity={1.2}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Tier 2: Raised Center Podium Platform */}
      <mesh position={[0, 0.05, 0]} receiveShadow>
        <cylinderGeometry args={[9.5, 10, 0.3, 48]} />
        <meshStandardMaterial
          color="#EEF2F6"
          roughness={0.15}
          metalness={0.6}
        />
      </mesh>

      {/* Center Circular Stage Ring with subtle rotation */}
      <mesh
        ref={ringRef}
        position={[0, 0.22, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <ringGeometry args={[5.2, 5.6, 48]} />
        <meshStandardMaterial
          color="#6366F1"
          emissive="#818CF8"
          emissiveIntensity={1.4}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Inner Central Arena Ring - Gold */}
      <mesh position={[0, 0.23, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.8, 3.1, 48]} />
        <meshStandardMaterial
          color="#F59E0B"
          emissive="#FDE68A"
          emissiveIntensity={1.5}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Stage Backdrop Structure & Columns */}
      {/* Left Back Arena Column */}
      <mesh position={[-9, 3.5, -6]} castShadow receiveShadow>
        <boxGeometry args={[1.2, 9, 1.2]} />
        <meshStandardMaterial color="#0F172A" roughness={0.2} metalness={0.8} />
      </mesh>
      {/* Left Column Vertical Neon Strip */}
      <mesh position={[-8.35, 3.5, -6]}>
        <boxGeometry args={[0.08, 8.8, 0.08]} />
        <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={2} />
      </mesh>

      {/* Right Back Arena Column */}
      <mesh position={[9, 3.5, -6]} castShadow receiveShadow>
        <boxGeometry args={[1.2, 9, 1.2]} />
        <meshStandardMaterial color="#0F172A" roughness={0.2} metalness={0.8} />
      </mesh>
      {/* Right Column Vertical Neon Strip */}
      <mesh position={[8.35, 3.5, -6]}>
        <boxGeometry args={[0.08, 8.8, 0.08]} />
        <meshStandardMaterial color="#F59E0B" emissive="#F59E0B" emissiveIntensity={2} />
      </mesh>

      {/* Giant 3D Curved LED Stage Screen */}
      <Screen3D position={[0, 4.2, -6]} />

      {/* 4 Contestant Podiums in Stage Arc */}
      {players.map((player, idx) => {
        const rank = sortedPlayers.findIndex((p) => p.id === player.id) + 1;
        return (
          <PlayerPodium3D
            key={player.id}
            player={player}
            position={podiumPositions[idx]}
            rotation={podiumRotations[idx]}
            rank={rank}
            isActive={idx === activePlayerIndex}
          />
        );
      })}
    </group>
  );
};

