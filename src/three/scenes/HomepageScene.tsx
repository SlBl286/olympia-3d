"use client";

import React, { Suspense, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, Float } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import * as THREE from "three";
import { Trophy3D } from "../components/Trophy3D";
import { FloatingObjects } from "../components/FloatingObjects";

function ParallaxCamera() {
  useFrame((state) => {
    const { pointer, camera } = state;
    // Subtle mouse parallax
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, pointer.x * 0.8, 0.05);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, pointer.y * 0.5, 0.05);
    camera.lookAt(0, 0.3, 0);
  });
  return null;
}

export const HomepageScene: React.FC = () => {
  return (
    <div className="w-full h-full relative cursor-grab active:cursor-grabbing">
      <Canvas
        camera={{ position: [0, 0.4, 6.8], fov: 42 }}
        gl={{ antialias: true, alpha: true }}
        shadows
      >
        <ParallaxCamera />

        {/* Studio Lighting - Bright, Crisp Light Theme */}
        <ambientLight intensity={1.2} />
        <directionalLight
          position={[5, 8, 5]}
          intensity={2.2}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0001}
        />
        <directionalLight position={[-6, 4, -2]} intensity={1.0} color="#38BDF8" />
        <pointLight position={[0, -2, 3]} intensity={1.5} color="#FDE047" />

        <Suspense fallback={null}>
          <group position={[0, -0.2, 0]}>
            {/* Centerpiece Golden Olympia Trophy */}
            <Trophy3D scale={1.05} position={[0, -0.6, 0]} />

            {/* Orbiting / Floating Geometric Knowledge Elements */}
            <FloatingObjects />

            {/* Soft Contact Shadows on Floor */}
            <ContactShadows
              position={[0, -1.8, 0]}
              opacity={0.45}
              scale={9}
              blur={2.4}
              far={4}
              color="#0284C7"
            />
          </group>

          {/* Postprocessing Bloom */}
          <EffectComposer>
            <Bloom
              luminanceThreshold={0.82}
              luminanceSmoothing={0.3}
              intensity={0.45}
              mipmapBlur
            />
          </EffectComposer>
        </Suspense>
      </Canvas>
    </div>
  );
};

export default HomepageScene;

