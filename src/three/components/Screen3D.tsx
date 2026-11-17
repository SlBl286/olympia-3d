"use client";

import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Text } from "@react-three/drei";
import * as THREE from "three";
import { useGameStore } from "@/features/game/stores/useGameStore";

interface Screen3DProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
}

export const Screen3D: React.FC<Screen3DProps> = ({
  position = [0, 4.2, -6],
  rotation = [0, 0, 0],
}) => {
  const glowRef = useRef<THREE.Mesh>(null);
  const currentRound = useGameStore((s) => s.currentRound);
  const timeRemaining = useGameStore((s) => s.timeRemaining);
  const isTimerRunning = useGameStore((s) => s.isTimerRunning);
  const questions = useGameStore((s) => s.questions);
  const currentQuestionIndex = useGameStore((s) => s.currentQuestionIndex);

  const currentQ = questions.filter((q) => q.round === currentRound)[currentQuestionIndex];

  useFrame((state) => {
    if (glowRef.current) {
      const pulse = Math.sin(state.clock.elapsedTime * 3) * 0.15 + 0.85;
      (glowRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = pulse * 0.8;
    }
  });

  const getRoundLabel = () => {
    switch (currentRound) {
      case "KHOI_DONG":
        return "VÒNG 1: KHỞI ĐỘNG";
      case "VUOT_CNV":
        return "VÒNG 2: VƯỢT CHƯỚNG NGẠI VẬT";
      case "TANG_TOC":
        return "VÒNG 3: TĂNG TỐC";
      case "VE_DICH":
        return "VÒNG 4: VỀ ĐÍCH";
      case "FINISHED":
        return "CHUNG CUỘC - VINH QUANG";
      default:
        return "OLYMPIA 3D";
    }
  };

  return (
    <group position={position} rotation={rotation}>
      {/* Outer Curved Bezel / Enclosure */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[11.5, 5.8, 0.4]} />
        <meshStandardMaterial
          color="#0B1329"
          roughness={0.2}
          metalness={0.85}
        />
      </mesh>

      {/* Screen Frame Glowing Edge */}
      <mesh ref={glowRef} position={[0, 0, 0.21]}>
        <planeGeometry args={[11.1, 5.4]} />
        <meshStandardMaterial
          color="#0284C7"
          emissive="#38BDF8"
          emissiveIntensity={0.6}
          roughness={0.3}
        />
      </mesh>

      {/* Inner Active LED Screen Surface */}
      <mesh position={[0, 0, 0.23]}>
        <planeGeometry args={[10.8, 5.1]} />
        <meshStandardMaterial
          color="#031024"
          roughness={0.1}
          metalness={0.3}
        />
      </mesh>

      {/* 3D Dynamic Screen Content */}
      <group position={[0, 0, 0.26]}>
        {/* Header Badge: Round Title */}
        <mesh position={[0, 1.9, 0]}>
          <planeGeometry args={[5.2, 0.7]} />
          <meshStandardMaterial
            color="#0F172A"
            emissive="#1E3A8A"
            emissiveIntensity={0.5}
            roughness={0.2}
          />
        </mesh>
        <Text
          position={[0, 1.9, 0.05]}
          fontSize={0.28}
          color="#FDE047"
          anchorX="center"
          anchorY="middle"
          fontWeight="bold"
        >
          {getRoundLabel()}
        </Text>

        {/* Timer Display if running */}
        {isTimerRunning && (
          <group position={[4.2, 1.9, 0.05]}>
            <mesh>
              <circleGeometry args={[0.42, 32]} />
              <meshStandardMaterial
                color="#EF4444"
                emissive="#EF4444"
                emissiveIntensity={0.8}
              />
            </mesh>
            <Text
              position={[0, 0, 0.05]}
              fontSize={0.32}
              color="#FFFFFF"
              anchorX="center"
              anchorY="middle"
              fontWeight="bold"
            >
              {timeRemaining}s
            </Text>
          </group>
        )}

        {/* Main Question Display */}
        {currentQ ? (
          <group position={[0, 0.3, 0.05]}>
            <Text
              maxWidth={9.6}
              fontSize={0.32}
              lineHeight={1.4}
              color="#F8FAFC"
              anchorX="center"
              anchorY="middle"
              textAlign="center"
            >
              {currentQ.prompt}
            </Text>

            {/* Category / Points info */}
            <Text
              position={[0, -1.5, 0]}
              fontSize={0.22}
              color="#38BDF8"
              anchorX="center"
              anchorY="middle"
            >
              {`Lĩnh vực: ${currentQ.category || "Tổng hợp"}  |  Điểm: ${currentQ.points} điểm`}
            </Text>
          </group>
        ) : (
          <group position={[0, 0, 0.05]}>
            <Text
              fontSize={0.65}
              color="#38BDF8"
              anchorX="center"
              anchorY="middle"
              fontWeight="bold"
            >
              ĐƯỜNG LÊN ĐỈNH OLYMPIA
            </Text>
            <Text
              position={[0, -0.8, 0]}
              fontSize={0.28}
              color="#94A3B8"
              anchorX="center"
              anchorY="middle"
            >
              Sẵn sàng cho các câu hỏi tiếp theo
            </Text>
          </group>
        )}
      </group>
    </group>
  );
};

