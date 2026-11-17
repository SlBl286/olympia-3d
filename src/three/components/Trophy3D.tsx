"use client";

import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Float, Sparkles } from "@react-three/drei";
import * as THREE from "three";

interface Trophy3DProps {
  scale?: number;
  position?: [number, number, number];
  interactive?: boolean;
}

export const Trophy3D: React.FC<Trophy3DProps> = ({
  scale = 1,
  position = [0, 0, 0],
  interactive = true,
}) => {
  const trophyGroup = useRef<THREE.Group>(null);
  const crownRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (interactive && trophyGroup.current) {
      trophyGroup.current.rotation.y += delta * 0.5;
    }
    if (crownRef.current) {
      crownRef.current.rotation.y -= delta * 0.8;
      crownRef.current.position.y = 2.1 + Math.sin(state.clock.elapsedTime * 2) * 0.08;
    }
  });

  return (
    <group position={position} scale={scale}>
      <Float speed={2.5} rotationIntensity={0.3} floatIntensity={0.6}>
        <group ref={trophyGroup}>
          {/* Base Octagonal Pedestal */}
          <mesh position={[0, -0.6, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.9, 1.1, 0.35, 8]} />
            <meshStandardMaterial
              color="#0F172A"
              roughness={0.15}
              metalness={0.8}
              envMapIntensity={1.5}
            />
          </mesh>

          {/* Base Trim Ring Gold */}
          <mesh position={[0, -0.38, 0]} castShadow>
            <torusGeometry args={[0.92, 0.06, 16, 32]} />
            <meshStandardMaterial
              color="#F59E0B"
              metalness={0.9}
              roughness={0.2}
              envMapIntensity={2}
            />
          </mesh>

          {/* Pedestal Mid Tier */}
          <mesh position={[0, -0.2, 0]} castShadow>
            <cylinderGeometry args={[0.7, 0.85, 0.3, 32]} />
            <meshStandardMaterial
              color="#1E293B"
              roughness={0.2}
              metalness={0.7}
            />
          </mesh>

          {/* Lower Stem - Gold */}
          <mesh position={[0, 0.15, 0]} castShadow>
            <cylinderGeometry args={[0.22, 0.45, 0.5, 32]} />
            <meshStandardMaterial
              color="#FBBF24"
              metalness={0.95}
              roughness={0.15}
              envMapIntensity={2.5}
            />
          </mesh>

          {/* Central Sphere / Node */}
          <mesh position={[0, 0.48, 0]} castShadow>
            <sphereGeometry args={[0.32, 32, 32]} />
            <meshStandardMaterial
              color="#F59E0B"
              metalness={0.98}
              roughness={0.1}
              envMapIntensity={3}
            />
          </mesh>

          {/* Main Chalice / Cup Body */}
          <mesh position={[0, 1.1, 0]} castShadow>
            <cylinderGeometry args={[0.95, 0.32, 1.1, 32, 1, true]} />
            <meshStandardMaterial
              color="#F59E0B"
              metalness={0.92}
              roughness={0.15}
              side={THREE.DoubleSide}
              envMapIntensity={2.8}
            />
          </mesh>

          {/* Chalice Bottom Base Cup */}
          <mesh position={[0, 0.58, 0]} castShadow>
            <sphereGeometry args={[0.33, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
            <meshStandardMaterial
              color="#D97706"
              metalness={0.95}
              roughness={0.18}
            />
          </mesh>

          {/* Cup Golden Rim */}
          <mesh position={[0, 1.65, 0]} castShadow>
            <torusGeometry args={[0.95, 0.07, 16, 48]} />
            <meshStandardMaterial
              color="#FEF08A"
              metalness={0.95}
              roughness={0.1}
            />
          </mesh>

          {/* Left Wing / Handle */}
          <mesh position={[-0.95, 1.1, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <torusGeometry args={[0.48, 0.08, 16, 32, Math.PI]} />
            <meshStandardMaterial
              color="#F59E0B"
              metalness={0.95}
              roughness={0.15}
            />
          </mesh>

          {/* Right Wing / Handle */}
          <mesh position={[0.95, 1.1, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
            <torusGeometry args={[0.48, 0.08, 16, 32, Math.PI]} />
            <meshStandardMaterial
              color="#F59E0B"
              metalness={0.95}
              roughness={0.15}
            />
          </mesh>

          {/* Floating Vòng Nguyệt Quế / Laurel Crown on Top */}
          <group ref={crownRef} position={[0, 2.1, 0]}>
            {/* Laurel Crown Ring */}
            <mesh castShadow>
              <torusGeometry args={[0.55, 0.06, 16, 32]} />
              <meshStandardMaterial
                color="#FBBF24"
                metalness={0.95}
                roughness={0.12}
                emissive="#D97706"
                emissiveIntensity={0.2}
              />
            </mesh>

            {/* Laurel Leaves around the ring */}
            {Array.from({ length: 12 }).map((_, i) => {
              const angle = (i / 12) * Math.PI * 2;
              const x = Math.cos(angle) * 0.55;
              const z = Math.sin(angle) * 0.55;
              return (
                <mesh
                  key={i}
                  position={[x, Math.sin(i) * 0.05, z]}
                  rotation={[0.3, -angle, 0.5]}
                  scale={[0.18, 0.04, 0.1]}
                >
                  <coneGeometry args={[1, 2, 4]} />
                  <meshStandardMaterial
                    color="#FDE68A"
                    metalness={0.9}
                    roughness={0.15}
                  />
                </mesh>
              );
            })}

            {/* Glowing Star/Diamond at center */}
            <mesh position={[0, 0, 0]}>
              <octahedronGeometry args={[0.22]} />
              <meshStandardMaterial
                color="#FFFFFF"
                emissive="#38BDF8"
                emissiveIntensity={0.9}
                roughness={0.05}
                metalness={0.2}
              />
            </mesh>
          </group>
        </group>
      </Float>

      {/* Radiant Sparkle Aura */}
      <Sparkles
        count={35}
        scale={3.5}
        size={2.5}
        speed={0.6}
        color="#FDE047"
        opacity={0.7}
      />
    </group>
  );
};

