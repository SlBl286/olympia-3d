"use client";

import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Text } from "@react-three/drei";
import * as THREE from "three";
import { Player } from "@/features/players/types";
import { useGameStore } from "@/features/game/stores/useGameStore";

interface PlayerPodium3DProps {
  player: Player;
  position: [number, number, number];
  rotation?: [number, number, number];
  rank: number; // 1, 2, 3, 4
  isActive?: boolean;
}

export const PlayerPodium3D: React.FC<PlayerPodium3DProps> = ({
  player,
  position,
  rotation = [0, 0, 0],
  rank,
  isActive = false,
}) => {
  const meshRef = useRef<THREE.Group>(null);
  const buzzerRef = useRef<THREE.Mesh>(null);
  const triggerBuzzerSteal = useGameStore((s) => s.triggerBuzzerSteal);
  const buzzerStealPlayerId = useGameStore((s) => s.buzzerStealPlayerId);

  const isBuzzed = buzzerStealPlayerId === player.id || player.isBuzzed;

  // Podium base height dynamically calculated from score and rank
  // Higher score = taller podium!
  const targetHeight = Math.max(0.8, Math.min(2.8, 1.0 + player.score * 0.006));

  useFrame((_, delta) => {
    if (meshRef.current) {
      // Smooth lerp to target height
      meshRef.current.position.y = THREE.MathUtils.lerp(
        meshRef.current.position.y,
        position[1] + (targetHeight - 1.2) * 0.5,
        delta * 3
      );
    }
    if (buzzerRef.current) {
      if (isBuzzed) {
        buzzerRef.current.scale.y = 0.5;
        (buzzerRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = 2.0;
      } else {
        buzzerRef.current.scale.y = 1;
        (buzzerRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.4;
      }
    }
  });

  const getRankBadgeColor = () => {
    switch (rank) {
      case 1:
        return "#F59E0B"; // Gold
      case 2:
        return "#94A3B8"; // Silver
      case 3:
        return "#B45309"; // Bronze
      default:
        return "#0284C7"; // Cyan
    }
  };

  return (
    <group ref={meshRef} position={position} rotation={rotation}>
      {/* Dynamic Main Podium Pillar */}
      <mesh position={[0, targetHeight / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.9, 1.1, targetHeight, 24]} />
        <meshStandardMaterial
          color={isActive ? "#1E293B" : "#0F172A"}
          roughness={0.15}
          metalness={0.8}
        />
      </mesh>

      {/* Illuminated Base Floor Ring */}
      <mesh position={[0, 0.05, 0]}>
        <torusGeometry args={[1.15, 0.06, 16, 32]} />
        <meshStandardMaterial
          color={player.color}
          emissive={player.color}
          emissiveIntensity={isActive ? 1.5 : 0.6}
        />
      </mesh>

      {/* Top Cap Rim Ring */}
      <mesh position={[0, targetHeight, 0]}>
        <torusGeometry args={[0.92, 0.05, 16, 32]} />
        <meshStandardMaterial
          color={getRankBadgeColor()}
          emissive={getRankBadgeColor()}
          emissiveIntensity={0.8}
          metalness={0.9}
        />
      </mesh>

      {/* Top Table / Countertop */}
      <mesh position={[0, targetHeight + 0.02, 0]} receiveShadow>
        <cylinderGeometry args={[0.9, 0.9, 0.06, 24]} />
        <meshStandardMaterial color="#0A0F1D" roughness={0.1} metalness={0.9} />
      </mesh>

      {/* Contestant Buzzer Button (Clickable!) */}
      <group
        position={[0, targetHeight + 0.1, 0.2]}
        onClick={(e) => {
          e.stopPropagation();
          triggerBuzzerSteal(player.id);
        }}
      >
        {/* Buzzer Base Collar */}
        <mesh>
          <cylinderGeometry args={[0.26, 0.28, 0.08, 16]} />
          <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
        </mesh>
        {/* Buzzer Dome */}
        <mesh ref={buzzerRef} position={[0, 0.06, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.2, 0.08, 16]} />
          <meshStandardMaterial
            color="#EF4444"
            emissive="#EF4444"
            emissiveIntensity={isBuzzed ? 1.8 : 0.4}
            roughness={0.2}
          />
        </mesh>
      </group>

      {/* Front Digital Nameplate & Score Screen */}
      <group position={[0, targetHeight * 0.55, 0.95]}>
        {/* Screen Background Panel */}
        <mesh>
          <boxGeometry args={[1.3, 0.85, 0.1]} />
          <meshStandardMaterial
            color="#020617"
            roughness={0.2}
            metalness={0.7}
          />
        </mesh>

        {/* Rank Badge */}
        <mesh position={[-0.45, 0.24, 0.06]}>
          <circleGeometry args={[0.13, 16]} />
          <meshStandardMaterial
            color={getRankBadgeColor()}
            emissive={getRankBadgeColor()}
            emissiveIntensity={0.5}
          />
        </mesh>
        <Text
          position={[-0.45, 0.24, 0.08]}
          fontSize={0.15}
          color="#FFFFFF"
          anchorX="center"
          anchorY="middle"
          fontWeight="bold"
        >
          {rank}
        </Text>

        {/* Player Name */}
        <Text
          position={[0.08, 0.24, 0.06]}
          maxWidth={0.8}
          fontSize={0.14}
          color="#F8FAFC"
          anchorX="center"
          anchorY="middle"
          fontWeight="bold"
        >
          {player.name}
        </Text>

        {/* Dynamic Score */}
        <Text
          position={[0, -0.15, 0.06]}
          fontSize={0.28}
          color="#FDE047"
          anchorX="center"
          anchorY="middle"
          fontWeight="bold"
        >
          {player.score}
        </Text>
      </group>
    </group>
  );
};

