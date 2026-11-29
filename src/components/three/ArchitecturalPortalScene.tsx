import React, { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Float } from '@react-three/drei';
import * as THREE from 'three';
import { useMotionAllowed } from '@/components/fx/InteractiveFX';

function ArchwayPortal({
  position,
  scale = 1,
  accentColor = '#2563EB',
  rotationY = 0,
}: {
  position: [number, number, number];
  scale?: number;
  accentColor?: string;
  rotationY?: number;
}) {
  const archShape = useMemo(() => {
    const outer = new THREE.Shape();
    const w = 1.05;
    const h = 1.65;
    const r = 0.72;
    outer.moveTo(-w, 0);
    outer.lineTo(-w, h);
    outer.absarc(0, h, w, Math.PI, 0, true);
    outer.lineTo(w, 0);
    outer.lineTo(r, 0);
    outer.lineTo(r, h);
    outer.absarc(0, h, r, 0, Math.PI, false);
    outer.lineTo(-r, 0);
    outer.closePath();
    return outer;
  }, []);

  const extrudeSettings = useMemo(
    () => ({
      depth: 0.34,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.03,
      bevelThickness: 0.03,
    }),
    []
  );

  return (
    <group position={position} scale={scale} rotation={[0, rotationY, 0]}>
      {/* Sculpted Limestone / Ivory Arch */}
      <mesh position={[0, 0, -0.17]} castShadow receiveShadow>
        <extrudeGeometry args={[archShape, extrudeSettings]} />
        <meshStandardMaterial color="#F9F9F9" roughness={0.55} metalness={0.08} />
      </mesh>

      {/* Inner Architectural Trim */}
      <mesh position={[0, 0, -0.19]} scale={[0.92, 0.96, 1.08]}>
        <extrudeGeometry args={[archShape, extrudeSettings]} />
        <meshStandardMaterial color="#111111" roughness={0.42} metalness={0.25} />
      </mesh>

      {/* Illuminated Threshold Beam inside Doorway */}
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <boxGeometry args={[1.4, 0.04, 0.48]} />
        <meshPhysicalMaterial
          color={accentColor}
          emissive={accentColor}
          emissiveIntensity={0.45}
          roughness={0.25}
          metalness={0.1}
          clearcoat={0.6}
        />
      </mesh>

      {/* Keystone Crest */}
      <mesh position={[0, 2.55, 0.02]} castShadow>
        <cylinderGeometry args={[0.16, 0.12, 0.22, 6]} />
        <meshStandardMaterial color={accentColor} roughness={0.3} metalness={0.65} />
      </mesh>
    </group>
  );
}

function SteppedPathway() {
  const steps = useMemo(
    () => [
      { pos: [0, -0.08, 3.2] as [number, number, number], size: [2.1, 0.14, 0.85] as [number, number, number], color: '#E5E2D9' },
      { pos: [0, 0.02, 2.35] as [number, number, number], size: [1.9, 0.14, 0.85] as [number, number, number], color: '#F9F9F9' },
      { pos: [0, 0.12, 1.5] as [number, number, number], size: [1.75, 0.14, 0.85] as [number, number, number], color: '#F0EDE6' },
      { pos: [0, 0.22, 0.65] as [number, number, number], size: [1.6, 0.14, 0.9] as [number, number, number], color: '#F9F9F9' },
      { pos: [0, 0.28, -0.5] as [number, number, number], size: [4.8, 0.16, 1.4] as [number, number, number], color: '#111111' },
    ],
    []
  );

  return (
    <group>
      {steps.map((s, i) => (
        <mesh key={i} position={s.pos} receiveShadow castShadow>
          <boxGeometry args={s.size} />
          <meshStandardMaterial color={s.color} roughness={0.6} metalness={0.1} />
        </mesh>
      ))}
      {/* Brass Inlay Guide Line along the Steps */}
      <mesh position={[0, 0.22, 1.9]} rotation={[-0.11, 0, 0]}>
        <boxGeometry args={[0.06, 0.02, 2.9]} />
        <meshStandardMaterial color="#2563EB" emissive="#2563EB" emissiveIntensity={0.3} metalness={0.7} roughness={0.2} />
      </mesh>
    </group>
  );
}

function AcademicSymbol() {
  const groupRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = state.clock.elapsedTime * 0.22;
    }
  });

  return (
    <Float speed={1.2} rotationIntensity={0.08} floatIntensity={0.18}>
      <group ref={groupRef} position={[0, 1.42, -0.5]}>
        {/* Sculpted Architectural Compass / Astrolabe Rings */}
        <mesh rotation={[Math.PI / 5, 0, 0]} castShadow>
          <torusGeometry args={[0.42, 0.025, 16, 48]} />
          <meshStandardMaterial color="#2563EB" metalness={0.8} roughness={0.2} />
        </mesh>
        <mesh rotation={[-Math.PI / 4, Math.PI / 3, 0]} castShadow>
          <torusGeometry args={[0.31, 0.02, 16, 48]} />
          <meshStandardMaterial color="#111111" metalness={0.75} roughness={0.25} />
        </mesh>
        <mesh castShadow>
          <octahedronGeometry args={[0.13, 0]} />
          <meshPhysicalMaterial color="#111111" metalness={0.85} roughness={0.18} clearcoat={0.8} />
        </mesh>
      </group>
    </Float>
  );
}

function CameraController({ scrollProgress }: { scrollProgress: number }) {
  useFrame((state) => {
    const targetX = state.pointer.x * 0.45 + scrollProgress * 0.6;
    const targetY = 1.85 + state.pointer.y * 0.25 - scrollProgress * 0.35;
    const targetZ = 6.2 - scrollProgress * 1.4;
    state.camera.position.x = THREE.MathUtils.lerp(state.camera.position.x, targetX, 0.05);
    state.camera.position.y = THREE.MathUtils.lerp(state.camera.position.y, targetY, 0.05);
    state.camera.position.z = THREE.MathUtils.lerp(state.camera.position.z, targetZ, 0.05);
    state.camera.lookAt(0, 1.1, -0.4);
  });
  return null;
}

class SceneErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export function ArchitecturalPortalFallback() {
  return (
    <div
      aria-hidden="true"
      className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-2xl border border-border bg-[#F9F9F9] dark:bg-[#111111]"
    >
      <svg viewBox="0 0 480 380" className="h-full w-full max-w-md p-6">
        <rect x="40" y="295" width="400" height="22" rx="4" fill="#111111" opacity="0.9" />
        <rect x="115" y="275" width="250" height="20" rx="3" fill="#D8D4C9" />
        <path
          d="M 165 275 V 150 C 165 108 199 74 240 74 C 281 74 315 108 315 150 V 275"
          fill="none"
          stroke="#111111"
          strokeWidth="18"
        />
        <path
          d="M 192 275 V 156 C 192 128 214 106 240 106 C 266 106 288 128 288 156 V 275"
          fill="none"
          stroke="#2563EB"
          strokeWidth="8"
        />
        <circle cx="240" cy="175" r="14" fill="#111111" />
      </svg>
    </div>
  );
}

export function ArchitecturalPortalScene({ scrollProgress = 0 }: { scrollProgress?: number }) {
  const motionAllowed = useMotionAllowed();
  const [webglReady, setWebglReady] = useState(true);

  if (!motionAllowed || !webglReady) {
    return <ArchitecturalPortalFallback />;
  }

  return (
    <SceneErrorBoundary fallback={<ArchitecturalPortalFallback />}>
      <div className="relative h-full w-full overflow-hidden rounded-2xl border border-border bg-[#F9F9F9] dark:bg-[#0E1E2E] shadow-elevated">
        <Canvas
          shadows
          dpr={[1, 1.5]}
          camera={{ position: [0, 1.85, 6.2], fov: 40 }}
          onCreated={({ gl }) => {
            if (!gl.getContext()) setWebglReady(false);
          }}
        >
          <color attach="background" args={['#F9F9F9']} />
          <fog attach="fog" args={['#F9F9F9', 8, 18]} />

          <ambientLight intensity={0.75} />
          <directionalLight
            position={[4, 7, 5]}
            intensity={1.55}
            castShadow
            shadow-mapSize={[1024, 1024]}
            color="#FFFDF8"
          />
          <directionalLight position={[-4, 3, -3]} intensity={0.55} color="#2563EB" />

          <Environment preset="city" />

          <group position={[0, -0.35, 0]}>
            <SteppedPathway />
            {/* Central Primary Portal */}
            <ArchwayPortal position={[0, 0.36, -0.5]} scale={1.08} accentColor="#2563EB" />
            {/* Left Scholarship Portal */}
            <ArchwayPortal position={[-2.15, 0.36, -0.85]} scale={0.78} accentColor="#111111" rotationY={0.28} />
            {/* Right Career / Internship Portal */}
            <ArchwayPortal position={[2.15, 0.36, -0.85]} scale={0.78} accentColor="#111111" rotationY={-0.28} />

            <AcademicSymbol />

            <ContactShadows
              position={[0, -0.01, 0.5]}
              opacity={0.32}
              scale={10}
              blur={2.2}
              far={4}
              color="#111111"
            />
          </group>

          <CameraController scrollProgress={scrollProgress} />
        </Canvas>
      </div>
    </SceneErrorBoundary>
  );
}
