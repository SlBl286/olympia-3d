"use client";

import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Float, Text } from "@react-three/drei";
import * as THREE from "three";

interface FloatingObjectsProps {
  count?: number;
}

export const FloatingObjects: React.FC<FloatingObjectsProps> = () => {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (groupRef.current) {
      // Gentle floating oscillation + mouse parallax influence
      const { pointer } = state;
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        pointer.x * 0.25,
        0.05
      );
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        -pointer.y * 0.15,
        0.05
      );
    }
  });

  return (
    <group ref={groupRef}>
      {/* 3D Question Cube 1 (Left High) */}
      <Float speed={2} rotationIntensity={1.2} floatIntensity={1.2} position={[-2.8, 1.6, -0.5]}>
        <group>
          <mesh castShadow>
            <boxGeometry args={[0.9, 0.9, 0.9]} />
            <meshStandardMaterial
              color="#0284C7"
              metalness={0.7}
              roughness={0.2}
              envMapIntensity={2}
            />
          </mesh>
          {/* Question Mark on front face */}
          <Text
            position={[0, 0, 0.46]}
            fontSize={0.55}
            color="#FFFFFF"
            anchorX="center"
            anchorY="middle"
          >
            ?
          </Text>
          {/* Question Mark on back face */}
          <Text
            position={[0, 0, -0.46]}
            rotation={[0, Math.PI, 0]}
            fontSize={0.55}
            color="#FFFFFF"
            anchorX="center"
            anchorY="middle"
          >
            ?
          </Text>
        </group>
      </Float>

      {/* 3D Question Cube 2 (Right Mid) */}
      <Float speed={1.8} rotationIntensity={1.5} floatIntensity={1.0} position={[2.7, -0.4, 0.8]}>
        <group>
          <mesh castShadow>
            <boxGeometry args={[0.75, 0.75, 0.75]} />
            <meshStandardMaterial
              color="#6366F1"
              metalness={0.8}
              roughness={0.15}
              envMapIntensity={2}
            />
          </mesh>
          <Text
            position={[0, 0, 0.39]}
            fontSize={0.45}
            color="#FDE68A"
            anchorX="center"
            anchorY="middle"
          >
            ?
          </Text>
        </group>
      </Float>

      {/* Floating Golden Rings */}
      <Float speed={2.5} rotationIntensity={0.8} floatIntensity={0.7} position={[-2.2, -1.2, 0.5]}>
        <mesh castShadow>
          <torusGeometry args={[0.65, 0.08, 16, 40]} />
          <meshStandardMaterial
            color="#F59E0B"
            metalness={0.95}
            roughness={0.1}
            emissive="#D97706"
            emissiveIntensity={0.2}
          />
        </mesh>
      </Float>

      <Float speed={1.5} rotationIntensity={1.1} floatIntensity={0.9} position={[2.4, 1.8, -1]}>
        <mesh castShadow>
          <torusGeometry args={[0.8, 0.06, 16, 40]} />
          <meshStandardMaterial
            color="#38BDF8"
            metalness={0.9}
            roughness={0.15}
            emissive="#0284C7"
            emissiveIntensity={0.3}
          />
        </mesh>
      </Float>

      {/* Floating Icosahedron Knowledge Crystal */}
      <Float speed={3} rotationIntensity={2} floatIntensity={1.5} position={[3.2, 0.9, -1.5]}>
        <mesh castShadow>
          <icosahedronGeometry args={[0.5, 0]} />
          <meshStandardMaterial
            color="#A855F7"
            roughness={0.1}
            metalness={0.8}
            wireframe={false}
            envMapIntensity={2}
          />
        </mesh>
      </Float>

      {/* Floating Octahedron Crystal */}
      <Float speed={2.2} rotationIntensity={1.7} floatIntensity={1.2} position={[-3.1, 0.3, -1.2]}>
        <mesh castShadow>
          <octahedronGeometry args={[0.45]} />
          <meshStandardMaterial
            color="#10B981"
            roughness={0.1}
            metalness={0.9}
            envMapIntensity={2.5}
          />
        </mesh>
      </Float>

      {/* Floating Olympia Golden Laurel Coin */}
      <Float speed={2} rotationIntensity={0.6} floatIntensity={0.8} position={[0.8, -2.0, 1.2]}>
        <mesh rotation={[Math.PI / 4, 0, 0]} castShadow>
          <cylinderGeometry args={[0.5, 0.5, 0.08, 32]} />
          <meshStandardMaterial
            color="#F59E0B"
            metalness={0.95}
            roughness={0.12}
            emissive="#B45309"
            emissiveIntensity={0.25}
          />
        </mesh>
      </Float>
    </group>
  );
};

