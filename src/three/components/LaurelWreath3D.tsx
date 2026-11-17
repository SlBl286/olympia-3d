"use client";

import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import * as THREE from "three";

interface LaurelWreath3DProps {
  scale?: number;
  position?: [number, number, number];
  rotationSpeed?: number;
}

export const LaurelWreath3D: React.FC<LaurelWreath3DProps> = ({
  scale = 1,
  position = [0, 0, 0],
  rotationSpeed = 0.4,
}) => {
  const wreathGroup = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (wreathGroup.current) {
      wreathGroup.current.rotation.y += delta * rotationSpeed;
    }
  });

  const leafCount = 28;
  const radius = 1.3;

  return (
    <group position={position} scale={scale}>
      <Float speed={2} rotationIntensity={0.2} floatIntensity={0.5}>
        <group ref={wreathGroup} rotation={[0.2, 0, 0]}>
          {/* Main Gold Branch Loops (Left & Right halves) */}
          <mesh castShadow>
            <torusGeometry args={[radius, 0.07, 16, 64, Math.PI * 1.85]} />
            <meshStandardMaterial
              color="#F59E0B"
              metalness={0.96}
              roughness={0.12}
              envMapIntensity={2.5}
            />
          </mesh>

          {/* Golden Laurel Leaves */}
          {Array.from({ length: leafCount }).map((_, i) => {
            const angle = (i / leafCount) * Math.PI * 1.85 - (Math.PI * 1.85) / 2;
            const x = Math.cos(angle) * radius;
            const y = Math.sin(angle) * radius;
            const isLeft = i % 2 === 0;

            return (
              <group
                key={i}
                position={[x, y, 0]}
                rotation={[0, 0, angle + (isLeft ? 0.35 : -0.35)]}
              >
                {/* Curved Laurel Leaf */}
                <mesh castShadow scale={[0.32, 0.12, 0.04]} position={[isLeft ? 0.12 : -0.12, 0, 0]}>
                  <sphereGeometry args={[1, 16, 16]} />
                  <meshStandardMaterial
                    color="#FDE68A"
                    emissive="#D97706"
                    emissiveIntensity={0.2}
                    metalness={0.92}
                    roughness={0.18}
                  />
                </mesh>
                {/* Secondary smaller tip leaf */}
                <mesh
                  castShadow
                  scale={[0.22, 0.08, 0.03]}
                  position={[isLeft ? 0.22 : -0.22, 0.08, 0.02]}
                >
                  <sphereGeometry args={[1, 12, 12]} />
                  <meshStandardMaterial
                    color="#FEF08A"
                    metalness={0.95}
                    roughness={0.15}
                  />
                </mesh>
              </group>
            );
          })}

          {/* Bottom Golden Ribbon Tie */}
          <group position={[0, -radius, 0]}>
            <mesh castShadow rotation={[0, 0, Math.PI / 4]}>
              <boxGeometry args={[0.3, 0.12, 0.08]} />
              <meshStandardMaterial color="#B45309" metalness={0.9} roughness={0.2} />
            </mesh>
            <mesh castShadow rotation={[0, 0, -Math.PI / 4]}>
              <boxGeometry args={[0.3, 0.12, 0.08]} />
              <meshStandardMaterial color="#B45309" metalness={0.9} roughness={0.2} />
            </mesh>
          </group>
        </group>
      </Float>
    </group>
  );
};

