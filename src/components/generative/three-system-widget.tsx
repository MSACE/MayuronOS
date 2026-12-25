"use client";

import { useRef, useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Float, Sphere, Box, Torus, Cylinder, Line, Html } from "@react-three/drei";
import * as THREE from "three";
import {
  RotateCcw,
  Layers,
  Zap,
  Pause,
  Play,
  Share2,
  Eye,
  Cpu,
  Scale,
  Workflow,
  Network,
  Brain,
  GraduationCap,
  Target,
  Lightbulb,
  AlertTriangle,
  Code2,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Tag,
  Crosshair,
  ArrowUpRight,
  GitBranch,
  ListOrdered,
  Box as BoxIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { synthesize3DArchitectureForPrompt } from "@/lib/ai/spatial-architecture-synthesizer";
import { System2DDiagram } from "./system-2d-diagram";

// ─── Archetype & Style Types ─────────────────────────────────
export type VisualArchetype =
  | "circuit-board"
  | "datacenter-cluster"
  | "neural-matrix"
  | "blockchain-dag"
  | "quantum-stream"
  | "runtime-stack"
  | "algorithm-landscape";

export interface NodeLearningContent {
  mentalModel?: string;
  input?: string;
  transformation?: string;
  output?: string;
  whyItMatters?: string;
  failureMode?: string;
  implementationHint?: string;
  checkQuestion?: string;
  checkAnswer?: string;
}

export type Component3DStyle =
  | "silicon-chip"
  | "database-cylinder"
  | "server-rack"
  | "gateway-prism"
  | "neural-tensor"
  | "queue-buffer"
  | "security-shield"
  | "worker-core";

// ─── Pipeline Node Definition ─────────────────────────────────
export interface PipelineNode {
  id: number;
  label: string;
  sublabel: string;
  category: "ingress" | "routing" | "storage" | "validation" | "egress" | string;
  color: string;
  pos: [number, number, number];
  meshPos?: [number, number, number];
  ringPos?: [number, number, number];
  tierPos?: [number, number, number];
  shape?: "sphere" | "cube" | "torus" | "diamond" | string;
  componentStyle?: Component3DStyle;
  metrics: {
    latency: string;
    throughput: string;
    reliability: string;
    subsystems: string[];
  };
  desc: string;
  learning?: NodeLearningContent;
}

export interface ConduitConnection {
  from: number;
  to: number;
  color: string;
  protocol?: string;
  bandwidth?: string;
}

const DEFAULT_CONDUITS: ConduitConnection[] = [
  { from: 0, to: 1, color: "#49F112", protocol: "mTLS Stream" },
  { from: 0, to: 2, color: "#A855F7", protocol: "Async Event" },
  { from: 1, to: 3, color: "#FFE600", protocol: "Zero-Copy IPC" },
  { from: 2, to: 4, color: "#49F112", protocol: "WAL Batch" },
  { from: 3, to: 5, color: "#00C3FF", protocol: "SSE Broadcast" },
  { from: 4, to: 5, color: "#00C3FF", protocol: "GPU Egress" },
  { from: 1, to: 2, color: "#00C3FF", protocol: "Cross-Bus" },
  { from: 3, to: 4, color: "#A855F7", protocol: "Sync Guard" },
];

// ─── Archetype Metadata & Icon Mapping ───────────────────────
export const ARCHETYPE_METADATA: Record<
  string,
  {
    label: string;
    shortName: string;
    icon: LucideIcon;
    color: string;
    badgeClass: string;
    desc: string;
    pointLights: [string, string, string];
  }
> = {
  "circuit-board": {
    label: "Hardware and memory",
    shortName: "Circuit",
    icon: Cpu,
    color: "#10B981",
    badgeClass: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
    desc: "Processors, memory, buses, and the paths that connect them.",
    pointLights: ["#10B981", "#00C3FF", "#FFE600"],
  },
  "datacenter-cluster": {
    label: "Distributed services",
    shortName: "Cluster",
    icon: Layers,
    color: "#00C3FF",
    badgeClass: "bg-cyan-500/10 text-cyan-400 border-cyan-500/30",
    desc: "Services, data stores, queues, and traffic between them.",
    pointLights: ["#00C3FF", "#49F112", "#A855F7"],
  },
  "neural-matrix": {
    label: "Neural network layers",
    shortName: "Network",
    icon: Brain,
    color: "#A855F7",
    badgeClass: "bg-purple-500/10 text-purple-400 border-purple-500/30",
    desc: "Tokens, transformations, attention, and output layers.",
    pointLights: ["#A855F7", "#EC4899", "#00C3FF"],
  },
  "blockchain-dag": {
    label: "Consensus graph",
    shortName: "Consensus",
    icon: Network,
    color: "#FFE600",
    badgeClass: "bg-amber-500/10 text-amber-400 border-amber-500/30",
    desc: "Replicas, proposals, validation, and committed state.",
    pointLights: ["#FFE600", "#F59E0B", "#10B981"],
  },
  "quantum-stream": {
    label: "Event stream",
    shortName: "Stream",
    icon: Zap,
    color: "#38BDF8",
    badgeClass: "bg-blue-500/10 text-blue-400 border-blue-500/30",
    desc: "Events moving through queues, handlers, and asynchronous work.",
    pointLights: ["#00C3FF", "#49F112", "#8B5CF6"],
  },
  "runtime-stack": {
    label: "Runtime Stack & Execution Layers",
    shortName: "Runtime Stack",
    icon: Code2,
    color: "#FB7185",
    badgeClass: "bg-rose-500/10 text-rose-400 border-rose-500/30",
    desc: "Layered execution model for language runtimes, compilers, browser internals, rendering pipelines, and memory management.",
    pointLights: ["#FB7185", "#FFE600", "#00C3FF"],
  },
  "algorithm-landscape": {
    label: "Algorithm State-Space",
    shortName: "State Space",
    icon: Workflow,
    color: "#49F112",
    badgeClass: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
    desc: "Stepwise state transitions for algorithms, data structures, graph traversal, scheduling, and complexity analysis.",
    pointLights: ["#49F112", "#00C3FF", "#FFE600"],
  },
};

// ─── Procedural 3D Model 1: SiliconChip3D ────────────────────
export function SiliconChip3D({
  color,
  isSelected,
  isHovered,
  isWireframe,
}: {
  color: string;
  isSelected: boolean;
  isHovered: boolean;
  isWireframe: boolean;
}) {
  const meshRef = useRef<THREE.Group>(null);
  const pinPositions = useMemo(() => {
    const pins: [number, number, number][] = [];
    const offsets = [-0.18, -0.09, 0, 0.09, 0.18];
    offsets.forEach((x) => {
      pins.push([x, 0, -0.25]);
      pins.push([x, 0, 0.25]);
    });
    offsets.forEach((z) => {
      pins.push([-0.25, 0, z]);
      pins.push([0.25, 0, z]);
    });
    return pins;
  }, []);

  useFrame(({ clock }) => {
    if (meshRef.current) {
      meshRef.current.rotation.y = clock.getElapsedTime() * 0.4;
    }
  });

  return (
    <group ref={meshRef}>
      {/* Carrier Substrate */}
      <Box args={[0.46, 0.04, 0.46]}>
        <meshStandardMaterial
          color="#0c1017"
          roughness={0.7}
          metalness={0.6}
          wireframe={isWireframe}
        />
      </Box>

      {/* Central Silicon Die */}
      <Box args={[0.26, 0.06, 0.26]} position={[0, 0.03, 0]}>
        <meshStandardMaterial
          color="#161b22"
          roughness={0.2}
          metalness={0.9}
          wireframe={isWireframe}
        />
      </Box>

      {/* Glowing Central Micro-Core */}
      <Box args={[0.14, 0.07, 0.14]} position={[0, 0.04, 0]}>
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={isSelected ? 3.0 : isHovered ? 2.2 : 1.4}
          roughness={0.1}
          metalness={0.9}
          wireframe={isWireframe}
        />
      </Box>

      {/* Gold Pin Leads */}
      {pinPositions.map((pos, idx) => (
        <Box key={idx} args={[0.03, 0.02, 0.04]} position={pos}>
          <meshStandardMaterial
            color="#FFE600"
            metalness={0.9}
            roughness={0.2}
          />
        </Box>
      ))}

      {/* Activity Corner LED */}
      <Sphere args={[0.02, 8, 8]} position={[0.18, 0.04, 0.18]}>
        <meshBasicMaterial color={color} toneMapped={false} />
      </Sphere>
    </group>
  );
}

// ─── Procedural 3D Model 2: DatabaseCylinder3D ───────────────
export function DatabaseCylinder3D({
  color,
  isSelected,
  isHovered,
  isWireframe,
}: {
  color: string;
  isSelected: boolean;
  isHovered: boolean;
  isWireframe: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = clock.getElapsedTime() * 0.5;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Central Spindle Core */}
      <Cylinder args={[0.08, 0.08, 0.44, 16]}>
        <meshStandardMaterial
          color="#0f172a"
          metalness={0.95}
          roughness={0.1}
          wireframe={isWireframe}
        />
      </Cylinder>

      {/* 3 Stacked Magnetic Platter Disks */}
      {[-0.14, 0, 0.14].map((y, idx) => (
        <group key={idx} position={[0, y, 0]}>
          <Cylinder args={[0.26, 0.26, 0.05, 24]}>
            <meshStandardMaterial
              color="#1e293b"
              metalness={0.95}
              roughness={0.15}
              wireframe={isWireframe}
            />
          </Cylinder>
          {/* Glowing Disk Perimeter Ring */}
          <Torus args={[0.265, 0.01, 8, 32]} rotation={[Math.PI / 2, 0, 0]}>
            <meshBasicMaterial
              color={color}
              transparent
              opacity={isSelected ? 0.9 : isHovered ? 0.7 : 0.4}
            />
          </Torus>
        </group>
      ))}

      {/* Vertical Read/Write Head & LED Actuator Column */}
      <Box args={[0.04, 0.38, 0.04]} position={[0.26, 0, 0]}>
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={isSelected ? 2.5 : isHovered ? 1.8 : 1.0}
        />
      </Box>
    </group>
  );
}

// ─── Procedural 3D Model 3: ServerRack3D ──────────────────────
export function ServerRack3D({
  color,
  isSelected,
  isHovered,
  isWireframe,
}: {
  color: string;
  isSelected: boolean;
  isHovered: boolean;
  isWireframe: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = clock.getElapsedTime() * 0.3;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Rack Cabinet Chassis */}
      <Box args={[0.28, 0.46, 0.22]}>
        <meshStandardMaterial
          color="#0f141c"
          roughness={0.5}
          metalness={0.8}
          wireframe={isWireframe}
        />
      </Box>

      {/* 4 Server Blade Units */}
      {[-0.15, -0.05, 0.05, 0.15].map((y, idx) => (
        <group key={idx} position={[0, y, 0]}>
          <Box args={[0.26, 0.07, 0.225]}>
            <meshStandardMaterial
              color="#1a2332"
              roughness={0.4}
              metalness={0.85}
              wireframe={isWireframe}
            />
          </Box>
          {/* Status LEDs on blade front */}
          <Sphere args={[0.014, 8, 8]} position={[-0.09, 0, 0.116]}>
            <meshBasicMaterial color={color} toneMapped={false} />
          </Sphere>
          <Sphere args={[0.012, 8, 8]} position={[-0.05, 0, 0.116]}>
            <meshBasicMaterial color="#FFE600" toneMapped={false} />
          </Sphere>
          <Sphere args={[0.012, 8, 8]} position={[-0.01, 0, 0.116]}>
            <meshBasicMaterial color="#00C3FF" toneMapped={false} />
          </Sphere>
        </group>
      ))}

      {/* Side Mounting Rails */}
      <Box args={[0.02, 0.48, 0.03]} position={[-0.145, 0, 0]}>
        <meshStandardMaterial color="#334155" metalness={0.9} roughness={0.2} />
      </Box>
      <Box args={[0.02, 0.48, 0.03]} position={[0.145, 0, 0]}>
        <meshStandardMaterial color="#334155" metalness={0.9} roughness={0.2} />
      </Box>

      {/* Top Status Header */}
      <Box args={[0.22, 0.02, 0.02]} position={[0, 0.21, 0.11]}>
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={isSelected ? 2.8 : isHovered ? 1.8 : 1.1}
        />
      </Box>
    </group>
  );
}

// ─── Procedural 3D Model 4: GatewayPrism3D ───────────────────
export function GatewayPrism3D({
  color,
  isSelected,
  isHovered,
  isWireframe,
}: {
  color: string;
  isSelected: boolean;
  isHovered: boolean;
  isWireframe: boolean;
}) {
  const outerPrismRef = useRef<THREE.Mesh>(null);
  const innerCoreRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (outerPrismRef.current) {
      outerPrismRef.current.rotation.y = t * 0.6;
      outerPrismRef.current.rotation.z = Math.sin(t * 0.5) * 0.15;
    }
    if (innerCoreRef.current) {
      innerCoreRef.current.rotation.y = -t * 0.9;
    }
    if (ringRef.current) {
      ringRef.current.rotation.x = Math.PI / 2 + Math.sin(t * 0.8) * 0.2;
      ringRef.current.rotation.z = t * 0.7;
    }
  });

  return (
    <group>
      {/* Outer Faceted Prism Crystal */}
      <mesh ref={outerPrismRef}>
        <octahedronGeometry args={[0.28, 0]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={isSelected ? 2.2 : isHovered ? 1.6 : 0.8}
          roughness={0.1}
          metalness={0.9}
          transparent
          opacity={0.7}
          wireframe={isWireframe}
        />
      </mesh>

      {/* Inner Glowing Photon Core */}
      <Sphere ref={innerCoreRef} args={[0.12, 16, 16]}>
        <meshStandardMaterial
          color="#FFFFFF"
          emissive={color}
          emissiveIntensity={isSelected ? 3.5 : isHovered ? 2.4 : 1.5}
        />
      </Sphere>

      {/* Hexagonal Orbiting Firewall Barrier Ring */}
      <Torus ref={ringRef} args={[0.38, 0.014, 8, 6]}>
        <meshBasicMaterial
          color={color}
          transparent
          opacity={isSelected ? 0.9 : isHovered ? 0.7 : 0.4}
        />
      </Torus>
    </group>
  );
}

// ─── Procedural 3D Model 5: NeuralTensor3D ───────────────────
export function NeuralTensor3D({
  color,
  isSelected,
  isHovered,
  isWireframe,
}: {
  color: string;
  isSelected: boolean;
  isHovered: boolean;
  isWireframe: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const matrixNodes = useMemo(() => {
    const coords: [number, number, number][] = [];
    const d = 0.14;
    [-d, d].forEach((x) => {
      [-d, d].forEach((y) => {
        [-d, d].forEach((z) => {
          coords.push([x, y, z]);
        });
      });
    });
    return coords;
  }, []);

  useFrame(({ clock }) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = clock.getElapsedTime() * 0.45;
      groupRef.current.rotation.x = Math.sin(clock.getElapsedTime() * 0.4) * 0.2;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Central Latent Tensor Core */}
      <Sphere args={[0.11, 16, 16]}>
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={isSelected ? 3.0 : isHovered ? 2.2 : 1.4}
          roughness={0.2}
          metalness={0.8}
          wireframe={isWireframe}
        />
      </Sphere>

      {/* 8 Corner Synaptic Tensor Nodes */}
      {matrixNodes.map((pos, idx) => (
        <group key={idx} position={pos}>
          <Sphere args={[0.042, 10, 10]}>
            <meshStandardMaterial
              color={color}
              emissive={color}
              emissiveIntensity={isSelected ? 2.5 : isHovered ? 1.8 : 1.0}
              metalness={0.9}
              roughness={0.1}
            />
          </Sphere>
        </group>
      ))}

      {/* Synaptic Matrix Lattice Bounding Cage */}
      <Box args={[0.32, 0.32, 0.32]}>
        <meshBasicMaterial
          color={color}
          wireframe
          transparent
          opacity={isSelected ? 0.5 : isHovered ? 0.35 : 0.15}
        />
      </Box>
    </group>
  );
}

// ─── Procedural 3D Model 6: QueueBuffer3D ────────────────────
export function QueueBuffer3D({
  color,
  isSelected,
  isHovered,
  isWireframe,
}: {
  color: string;
  isSelected: boolean;
  isHovered: boolean;
  isWireframe: boolean;
}) {
  const ringRef = useRef<THREE.Group>(null);
  const p1Ref = useRef<THREE.Mesh>(null);
  const p2Ref = useRef<THREE.Mesh>(null);
  const p3Ref = useRef<THREE.Mesh>(null);
  const p4Ref = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() * 1.8;
    if (ringRef.current) {
      ringRef.current.rotation.z = -clock.getElapsedTime() * 0.3;
    }
    const r = 0.26;
    if (p1Ref.current) {
      p1Ref.current.position.set(Math.cos(t) * r, Math.sin(t) * r, 0);
    }
    if (p2Ref.current) {
      p2Ref.current.position.set(Math.cos(t + Math.PI * 0.5) * r, Math.sin(t + Math.PI * 0.5) * r, 0);
    }
    if (p3Ref.current) {
      p3Ref.current.position.set(Math.cos(t + Math.PI) * r, Math.sin(t + Math.PI) * r, 0);
    }
    if (p4Ref.current) {
      p4Ref.current.position.set(Math.cos(t + Math.PI * 1.5) * r, Math.sin(t + Math.PI * 1.5) * r, 0);
    }
  });

  return (
    <group ref={ringRef} rotation={[Math.PI / 3, 0, 0]}>
      {/* Torus Channel Tube */}
      <Torus args={[0.26, 0.05, 16, 32]}>
        <meshStandardMaterial
          color="#0f172a"
          metalness={0.9}
          roughness={0.2}
          transparent
          opacity={0.8}
          wireframe={isWireframe}
        />
      </Torus>

      {/* Outer Buffer Glow Ring */}
      <Torus args={[0.31, 0.008, 8, 32]}>
        <meshBasicMaterial
          color={color}
          transparent
          opacity={isSelected ? 0.9 : isHovered ? 0.6 : 0.3}
        />
      </Torus>

      {/* 4 Circulating Data Tokens in FIFO Stream */}
      <Sphere ref={p1Ref} args={[0.038, 10, 10]}>
        <meshBasicMaterial color={color} toneMapped={false} />
      </Sphere>
      <Sphere ref={p2Ref} args={[0.038, 10, 10]}>
        <meshBasicMaterial color="#FFE600" toneMapped={false} />
      </Sphere>
      <Sphere ref={p3Ref} args={[0.038, 10, 10]}>
        <meshBasicMaterial color={color} toneMapped={false} />
      </Sphere>
      <Sphere ref={p4Ref} args={[0.038, 10, 10]}>
        <meshBasicMaterial color="#00C3FF" toneMapped={false} />
      </Sphere>

      {/* FIFO Head & Tail Gate Markers */}
      <Box args={[0.04, 0.12, 0.04]} position={[0.26, 0, 0]}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2} />
      </Box>
      <Box args={[0.04, 0.12, 0.04]} position={[-0.26, 0, 0]}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2} />
      </Box>
    </group>
  );
}

// ─── Procedural 3D Model 7: SecurityShield3D ─────────────────
export function SecurityShield3D({
  color,
  isSelected,
  isHovered,
  isWireframe,
}: {
  color: string;
  isSelected: boolean;
  isHovered: boolean;
  isWireframe: boolean;
}) {
  const shieldRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (shieldRef.current) {
      shieldRef.current.rotation.y = Math.sin(t * 0.8) * 0.35;
      shieldRef.current.rotation.z = Math.cos(t * 0.6) * 0.1;
    }
    if (ringRef.current) {
      ringRef.current.rotation.x = t * 0.7;
      ringRef.current.rotation.y = t * 0.5;
    }
  });

  return (
    <group>
      <group ref={shieldRef}>
        {/* Hexagonal Shield Plate */}
        <Cylinder args={[0.26, 0.26, 0.05, 6]} rotation={[Math.PI / 2, 0, 0]}>
          <meshStandardMaterial
            color="#0f172a"
            roughness={0.2}
            metalness={0.9}
            wireframe={isWireframe}
          />
        </Cylinder>

        {/* Central Cipher Emblem */}
        <Box args={[0.12, 0.12, 0.07]}>
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={isSelected ? 3.0 : isHovered ? 2.2 : 1.3}
            metalness={0.9}
            roughness={0.1}
          />
        </Box>

        {/* Outer Hex Energy Rim */}
        <Torus args={[0.27, 0.012, 8, 6]} rotation={[0, 0, Math.PI / 6]}>
          <meshBasicMaterial
            color={color}
            transparent
            opacity={isSelected ? 0.95 : isHovered ? 0.7 : 0.4}
          />
        </Torus>
      </group>

      {/* Orbiting Defense Ward Sphere Ring */}
      <Torus ref={ringRef} args={[0.38, 0.012, 12, 32]}>
        <meshBasicMaterial
          color={color}
          transparent
          opacity={isSelected ? 0.8 : isHovered ? 0.5 : 0.25}
        />
      </Torus>
    </group>
  );
}

// ─── Procedural 3D Model 8: WorkerCore3D ─────────────────────
export function WorkerCore3D({
  color,
  isSelected,
  isHovered,
  isWireframe,
}: {
  color: string;
  isSelected: boolean;
  isHovered: boolean;
  isWireframe: boolean;
}) {
  const rotor1Ref = useRef<THREE.Mesh>(null);
  const rotor2Ref = useRef<THREE.Mesh>(null);
  const satelliteGroupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (rotor1Ref.current) {
      rotor1Ref.current.rotation.x = t * 2.2;
      rotor1Ref.current.rotation.y = t * 0.8;
    }
    if (rotor2Ref.current) {
      rotor2Ref.current.rotation.y = -t * 1.9;
      rotor2Ref.current.rotation.z = t * 1.1;
    }
    if (satelliteGroupRef.current) {
      satelliteGroupRef.current.rotation.y = t * 1.5;
    }
  });

  return (
    <group>
      {/* Central Plasma Core */}
      <Sphere args={[0.13, 24, 24]}>
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={isSelected ? 3.5 : isHovered ? 2.5 : 1.6}
          roughness={0.1}
          metalness={0.9}
          wireframe={isWireframe}
        />
      </Sphere>

      {/* Fast Spinning Gimbal Turbine Rotor 1 */}
      <Torus ref={rotor1Ref} args={[0.26, 0.015, 12, 32]}>
        <meshStandardMaterial
          color="#e2e8f0"
          metalness={0.95}
          roughness={0.1}
          wireframe={isWireframe}
        />
      </Torus>

      {/* Gimbal Rotor 2 */}
      <Torus ref={rotor2Ref} args={[0.33, 0.015, 12, 32]}>
        <meshBasicMaterial
          color={color}
          transparent
          opacity={isSelected ? 0.9 : isHovered ? 0.65 : 0.35}
        />
      </Torus>

      {/* Orbiting Satellite Sub-Cores */}
      <group ref={satelliteGroupRef}>
        {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((angle, idx) => (
          <Sphere
            key={idx}
            args={[0.032, 10, 10]}
            position={[Math.cos(angle) * 0.4, 0, Math.sin(angle) * 0.4]}
          >
            <meshBasicMaterial color={color} toneMapped={false} />
          </Sphere>
        ))}
      </group>
    </group>
  );
}

// ─── Procedural Model Selector Helper ────────────────────────
function renderProceduralModel(
  style: Component3DStyle | undefined,
  node: PipelineNode,
  isSelected: boolean,
  isHovered: boolean,
  isWireframe: boolean
) {
  let resolvedStyle: Component3DStyle = "silicon-chip";

  if (style) {
    resolvedStyle = style;
  } else if (node.category === "ingress") {
    resolvedStyle = "gateway-prism";
  } else if (node.category === "routing") {
    resolvedStyle = "worker-core";
  } else if (node.category === "storage") {
    resolvedStyle = "database-cylinder";
  } else if (node.category === "validation") {
    resolvedStyle = "security-shield";
  } else if (node.category === "egress") {
    resolvedStyle = "neural-tensor";
  } else if (node.shape === "cube") {
    resolvedStyle = "server-rack";
  } else if (node.shape === "torus") {
    resolvedStyle = "queue-buffer";
  } else if (node.shape === "diamond") {
    resolvedStyle = "gateway-prism";
  }

  switch (resolvedStyle) {
    case "silicon-chip":
      return <SiliconChip3D color={node.color} isSelected={isSelected} isHovered={isHovered} isWireframe={isWireframe} />;
    case "database-cylinder":
      return <DatabaseCylinder3D color={node.color} isSelected={isSelected} isHovered={isHovered} isWireframe={isWireframe} />;
    case "server-rack":
      return <ServerRack3D color={node.color} isSelected={isSelected} isHovered={isHovered} isWireframe={isWireframe} />;
    case "gateway-prism":
      return <GatewayPrism3D color={node.color} isSelected={isSelected} isHovered={isHovered} isWireframe={isWireframe} />;
    case "neural-tensor":
      return <NeuralTensor3D color={node.color} isSelected={isSelected} isHovered={isHovered} isWireframe={isWireframe} />;
    case "queue-buffer":
      return <QueueBuffer3D color={node.color} isSelected={isSelected} isHovered={isHovered} isWireframe={isWireframe} />;
    case "security-shield":
      return <SecurityShield3D color={node.color} isSelected={isSelected} isHovered={isHovered} isWireframe={isWireframe} />;
    case "worker-core":
      return <WorkerCore3D color={node.color} isSelected={isSelected} isHovered={isHovered} isWireframe={isWireframe} />;
    default:
      return <SiliconChip3D color={node.color} isSelected={isSelected} isHovered={isHovered} isWireframe={isWireframe} />;
  }
}

// ─── 3D Silicon Valley Node Component ─────────────────────────
export function HighTechNode({
  node,
  stepIndex,
  currentPos,
  isSelected,
  isHovered,
  showLabels,
  onClick,
  onHover,
  isWireframe,
}: {
  node: PipelineNode;
  stepIndex: number;
  currentPos: [number, number, number];
  isSelected: boolean;
  isHovered: boolean;
  showLabels: boolean;
  onClick: () => void;
  onHover: (hovered: boolean) => void;
  isWireframe: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const pulseRingRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() * 1.5;
    const hoverScale = isSelected ? 1.32 : isHovered ? 1.18 : 1.0;
    const pulse = 1 + Math.sin(t + node.id) * (isSelected ? 0.09 : 0.03);

    if (groupRef.current) {
      groupRef.current.scale.setScalar(hoverScale * pulse);
    }
    if (ringRef.current) {
      ringRef.current.rotation.x = t * 0.8;
      ringRef.current.rotation.y = t * 0.6;
    }
    if (pulseRingRef.current) {
      const wave = (clock.getElapsedTime() * 0.9) % 1;
      const s = 0.7 + wave * 1.1;
      pulseRingRef.current.scale.set(s, s, s);
      const mat = pulseRingRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = isSelected ? (1 - wave) * 0.75 : 0;
    }
  });

  const cleanLabel = node.label.replace(/^\d+\.\s*/, "");

  return (
    <group
      position={currentPos}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHover(true);
      }}
      onPointerOut={() => onHover(false)}
    >
      {/* Outer Halo Sphere */}
      <Sphere args={[0.48, 16, 16]}>
        <meshBasicMaterial
          color={node.color}
          transparent
          opacity={isSelected ? 0.32 : isHovered ? 0.2 : 0.05}
          wireframe={isWireframe}
        />
      </Sphere>

      {/* Expanding Active Beacon Ring */}
      <Torus ref={pulseRingRef} args={[0.46, 0.014, 8, 36]} rotation={[Math.PI / 2, 0, 0]}>
        <meshBasicMaterial color={node.color} transparent opacity={isSelected ? 0.7 : 0} />
      </Torus>

      {/* Orbiting Tech Ring */}
      <Torus ref={ringRef} args={[0.38, 0.012, 12, 32]}>
        <meshBasicMaterial
          color={node.color}
          transparent
          opacity={isSelected ? 0.95 : isHovered ? 0.7 : 0.32}
        />
      </Torus>

      {/* Procedural 3D Model */}
      <group ref={groupRef}>
        {renderProceduralModel(node.componentStyle, node, isSelected, isHovered, isWireframe)}
      </group>

      {/* Floating 3D Step Callout Label */}
      {(showLabels || isSelected || isHovered) && (
        <Html
          position={[0, isSelected ? 0.74 : 0.62, 0]}
          center
          zIndexRange={[20, 0]}
          style={{ pointerEvents: "auto" }}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClick();
            }}
            className={`group flex flex-col items-center text-center transition-all duration-200 select-none ${
              isSelected ? "scale-105" : isHovered ? "scale-105" : "opacity-85 hover:opacity-100"
            }`}
          >
            <div
              className={`flex items-center gap-1.5 px-2.5 py-1 backdrop-blur-md border transition-all whitespace-nowrap ${
                isSelected
                  ? "bg-black/90 text-white border-white/60 shadow-[0_0_20px_rgba(255,255,255,0.22)]"
                  : "bg-black/75 text-zinc-200 border-white/15 hover:border-white/40"
              }`}
            >
              <span
                className="font-mono text-[9px] font-bold px-1 py-0.2"
                style={{ backgroundColor: `${node.color}28`, color: node.color }}
              >
                0{stepIndex + 1}
              </span>
              <span className="font-bricolage text-[11.5px] font-semibold tracking-tight">
                {cleanLabel}
              </span>
            </div>
            {(isSelected || isHovered) && node.sublabel && (
              <span className="mt-0.5 px-1.5 py-0.5 bg-black/80 font-mono text-[9px] text-zinc-400 whitespace-nowrap border border-white/10">
                {node.sublabel}
              </span>
            )}
          </button>
        </Html>
      )}
    </group>
  );
}

// ─── 3D Bézier Conduit Component with Protocol Tag ────────────
export function CurvedConduit({
  start,
  end,
  color,
  protocol,
  isSelected,
  showLabels,
  isWireframe,
}: {
  start: [number, number, number];
  end: [number, number, number];
  color: string;
  protocol?: string;
  isSelected: boolean;
  showLabels: boolean;
  isWireframe: boolean;
}) {
  const { curve, midPoint, arrowPos, arrowDir } = useMemo(() => {
    const p1 = new THREE.Vector3(...start);
    const p2 = new THREE.Vector3(...end);
    const mid = new THREE.Vector3()
      .addVectors(p1, p2)
      .multiplyScalar(0.5)
      .add(new THREE.Vector3(0, 0.45, 0.25));
    const c = new THREE.QuadraticBezierCurve3(p1, mid, p2);
    const mPt = c.getPoint(0.5);
    const tip = c.getPoint(0.78);
    const tangent = c.getTangent(0.78).normalize();
    return { curve: c, midPoint: mPt, arrowPos: tip, arrowDir: tangent };
  }, [start, end]);

  const points = useMemo(() => curve.getPoints(28), [curve]);
  const pointTuples = useMemo(
    () => points.map((p) => [p.x, p.y, p.z] as [number, number, number]),
    [points]
  );

  const arrowQuat = useMemo(() => {
    const q = new THREE.Quaternion();
    q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), arrowDir);
    return q;
  }, [arrowDir]);

  return (
    <group>
      <Line
        points={pointTuples}
        color={isSelected ? "#FFFFFF" : color}
        lineWidth={isSelected ? 3.5 : isWireframe ? 1.0 : 2.0}
        transparent
        opacity={isSelected ? 0.95 : isWireframe ? 0.25 : 0.45}
      />

      {/* Directional Arrow Cone along Flow */}
      <mesh position={[arrowPos.x, arrowPos.y, arrowPos.z]} quaternion={arrowQuat}>
        <coneGeometry args={[isSelected ? 0.055 : 0.038, isSelected ? 0.14 : 0.1, 8]} />
        <meshBasicMaterial color={isSelected ? "#FFFFFF" : color} transparent opacity={isSelected ? 0.95 : 0.65} />
      </mesh>

      {/* Protocol Label on Active Conduit */}
      {isSelected && showLabels && protocol && (
        <Html position={[midPoint.x, midPoint.y + 0.14, midPoint.z]} center zIndexRange={[15, 0]}>
          <div className="pointer-events-none px-2 py-0.5 bg-black/85 border border-white/25 font-mono text-[9px] font-semibold text-white whitespace-nowrap shadow-md">
            → {protocol}
          </div>
        </Html>
      )}
    </group>
  );
}

// ─── Continuous Multi-Packet Photon Stream ────────────────────
export function FlowingDataPacket({
  start,
  end,
  color,
  offset = 0,
  speed = 1.4,
  isPaused = false,
  isSurge = false,
}: {
  start: [number, number, number];
  end: [number, number, number];
  color: string;
  offset?: number;
  speed?: number;
  isPaused?: boolean;
  isSurge?: boolean;
}) {
  const meshRef = useRef<THREE.Mesh>(null);

  const curve = useMemo(() => {
    const p1 = new THREE.Vector3(...start);
    const p2 = new THREE.Vector3(...end);
    const mid = new THREE.Vector3()
      .addVectors(p1, p2)
      .multiplyScalar(0.5)
      .add(new THREE.Vector3(0, 0.45, 0.25));
    return new THREE.QuadraticBezierCurve3(p1, mid, p2);
  }, [start, end]);

  useFrame(({ clock }) => {
    if (meshRef.current && !isPaused) {
      const effectiveSpeed = isSurge ? speed * 2.8 : speed;
      const t = (clock.getElapsedTime() * effectiveSpeed * 0.4 + offset) % 1;
      const point = curve.getPoint(t);
      meshRef.current.position.copy(point);
    }
  });

  return (
    <Sphere ref={meshRef} args={[isSurge ? 0.075 : 0.045, 12, 12]}>
      <meshBasicMaterial color={isSurge ? "#FFFFFF" : color} toneMapped={false} />
    </Sphere>
  );
}

// ─── Outer Geodesic Radar Grid ────────────────────────────────
export function GeodesicRadar({ isWireframe }: { isWireframe: boolean }) {
  const radarRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (radarRef.current) {
      radarRef.current.rotation.y = clock.getElapsedTime() * 0.04;
    }
  });

  return (
    <Sphere ref={radarRef} args={[3.8, 16, 16]}>
      <meshBasicMaterial
        color="#00C3FF"
        wireframe
        transparent
        opacity={isWireframe ? 0.12 : 0.03}
      />
    </Sphere>
  );
}

// ─── Archetype Stage Environments ─────────────────────────────
export function StageEnvironment({
  visualArchetype,
  isWireframe,
}: {
  visualArchetype?: VisualArchetype | string;
  isWireframe: boolean;
}) {
  const archetype = visualArchetype || "datacenter-cluster";

  const viaPads = useMemo(() => {
    const seed = [
      [-3.2, -2.19, -1.5],
      [-1.8, -2.19, 2.0],
      [2.4, -2.19, -2.2],
      [3.1, -2.19, 1.4],
      [-0.5, -2.19, -2.8],
      [0.8, -2.19, 2.5],
      [-2.5, -2.19, 0.5],
      [1.9, -2.19, 0.2],
      [-3.8, -2.19, 1.8],
      [3.6, -2.19, -0.8],
    ];
    return seed as [number, number, number][];
  }, []);

  const starfieldParticles = useMemo(() => {
    const pts: [number, number, number][] = [];
    for (let i = 0; i < 45; i++) {
      const x = Math.sin(i * 1.3) * 6.5;
      const y = Math.cos(i * 2.1) * 3.5;
      const z = Math.sin(i * 3.7) * 4.5 - 1.5;
      pts.push([x, y, z]);
    }
    return pts;
  }, []);

  const vortexRingRef = useRef<THREE.Group>(null);
  const starfieldRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (vortexRingRef.current) {
      vortexRingRef.current.rotation.z = t * 0.2;
    }
    if (starfieldRef.current) {
      starfieldRef.current.rotation.y = t * 0.03;
    }
  });

  if (archetype === "circuit-board") {
    return (
      <group>
        {/* PCB Substrate Floor */}
        <mesh position={[0, -2.21, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[16, 16]} />
          <meshStandardMaterial
            color="#02120b"
            roughness={0.85}
            metalness={0.3}
            wireframe={isWireframe}
          />
        </mesh>
        <gridHelper args={[16, 32, "#00C3FF", "#064e3b"]} position={[0, -2.2, 0]} />
        {/* Gold Via Solder Pads */}
        {viaPads.map((pos, idx) => (
          <Cylinder key={idx} args={[0.05, 0.05, 0.02, 12]} position={pos}>
            <meshStandardMaterial color="#FFE600" metalness={0.9} roughness={0.2} />
          </Cylinder>
        ))}
      </group>
    );
  }

  if (archetype === "datacenter-cluster") {
    return (
      <group>
        {/* Raised Floor Grid */}
        <mesh position={[0, -2.21, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[16, 16]} />
          <meshStandardMaterial
            color="#030712"
            roughness={0.8}
            metalness={0.4}
            wireframe={isWireframe}
          />
        </mesh>
        <gridHelper args={[16, 20, "#00C3FF", "#0f172a"]} position={[0, -2.2, 0]} />
        {/* Corner Server Rack Pillars */}
        {[
          [-4.5, 0, -3.5],
          [4.5, 0, -3.5],
          [-4.5, 0, 3.5],
          [4.5, 0, 3.5],
        ].map((pos, idx) => (
          <group key={idx} position={pos as [number, number, number]}>
            <Box args={[0.45, 4.4, 0.45]}>
              <meshStandardMaterial
                color="#0b0f19"
                roughness={0.6}
                metalness={0.8}
                wireframe={isWireframe}
              />
            </Box>
            <Box args={[0.46, 0.04, 0.46]} position={[0, 1.2, 0]}>
              <meshBasicMaterial color="#00C3FF" transparent opacity={0.6} />
            </Box>
            <Box args={[0.46, 0.04, 0.46]} position={[0, -0.4, 0]}>
              <meshBasicMaterial color="#49F112" transparent opacity={0.6} />
            </Box>
          </group>
        ))}
      </group>
    );
  }

  if (archetype === "neural-matrix") {
    return (
      <group>
        {/* Deep Latent Space Floor */}
        <mesh position={[0, -2.21, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[16, 16]} />
          <meshStandardMaterial
            color="#06020f"
            roughness={0.9}
            metalness={0.2}
            wireframe={isWireframe}
          />
        </mesh>
        <gridHelper args={[16, 24, "#A855F7", "#1e1035"]} position={[0, -2.2, 0]} />
        {/* Synaptic Starfield Particles */}
        <group ref={starfieldRef}>
          {starfieldParticles.map((pos, idx) => (
            <Sphere key={idx} args={[0.024, 6, 6]} position={pos}>
              <meshBasicMaterial
                color={idx % 2 === 0 ? "#A855F7" : "#00C3FF"}
                transparent
                opacity={0.7}
                toneMapped={false}
              />
            </Sphere>
          ))}
        </group>
      </group>
    );
  }

  if (archetype === "blockchain-dag") {
    return (
      <group>
        {/* Cryptographic Ledger Floor */}
        <mesh position={[0, -2.21, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[16, 16]} />
          <meshStandardMaterial
            color="#0c0a03"
            roughness={0.8}
            metalness={0.5}
            wireframe={isWireframe}
          />
        </mesh>
        <gridHelper args={[16, 18, "#FFE600", "#292104"]} position={[0, -2.2, 0]} />
        {/* Ledger Block Markers */}
        {[
          [-3.0, -2.05, -2.0],
          [-1.2, -2.05, 2.2],
          [2.0, -2.05, -1.8],
          [3.2, -2.05, 1.6],
        ].map((pos, idx) => (
          <Box key={idx} args={[0.26, 0.32, 0.26]} position={pos as [number, number, number]}>
            <meshStandardMaterial
              color="#FFE600"
              emissive="#FFE600"
              emissiveIntensity={0.6}
              metalness={0.9}
              roughness={0.2}
              wireframe={isWireframe}
            />
          </Box>
        ))}
      </group>
    );
  }

  if (archetype === "runtime-stack") {
    return (
      <group>
        <mesh position={[0, -2.21, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[16, 16]} />
          <meshStandardMaterial color="#100509" roughness={0.82} metalness={0.35} wireframe={isWireframe} />
        </mesh>
        <gridHelper args={[16, 24, "#FB7185", "#301018"]} position={[0, -2.2, 0]} />
        {[-3.6, 3.6].map((x) => (
          <group key={x} position={[x, -0.8, -2.4]}>
            {[-0.9, -0.3, 0.3, 0.9].map((y, index) => (
              <Box key={y} args={[0.8, 0.12, 0.8]} position={[0, y, 0]}>
                <meshStandardMaterial
                  color={index % 2 === 0 ? "#FB7185" : "#00C3FF"}
                  emissive={index % 2 === 0 ? "#FB7185" : "#00C3FF"}
                  emissiveIntensity={0.35}
                  transparent
                  opacity={0.24}
                  wireframe={isWireframe}
                />
              </Box>
            ))}
          </group>
        ))}
      </group>
    );
  }

  if (archetype === "algorithm-landscape") {
    return (
      <group>
        <mesh position={[0, -2.21, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[16, 16]} />
          <meshStandardMaterial color="#031009" roughness={0.88} metalness={0.25} wireframe={isWireframe} />
        </mesh>
        <gridHelper args={[16, 32, "#49F112", "#0b3318"]} position={[0, -2.2, 0]} />
        <group ref={vortexRingRef} position={[0, -2.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
          {[1.25, 2.5, 3.75].map((radius, index) => (
            <Torus key={radius} args={[radius, 0.012, 8, 64]}>
              <meshBasicMaterial
                color={["#49F112", "#00C3FF", "#FFE600"][index]}
                transparent
                opacity={0.3 - index * 0.05}
              />
            </Torus>
          ))}
        </group>
      </group>
    );
  }

  // "quantum-stream" default / fallback
  return (
    <group>
      {/* Particle Cyclotron Floor */}
      <mesh position={[0, -2.21, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[16, 16]} />
        <meshStandardMaterial
          color="#020914"
          roughness={0.8}
          metalness={0.5}
          wireframe={isWireframe}
        />
      </mesh>
      <gridHelper args={[16, 28, "#00C3FF", "#04203d"]} position={[0, -2.2, 0]} />
      {/* Concentric Accelerator Vortex Rings */}
      <group ref={vortexRingRef} position={[0, -2.18, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <Torus args={[1.6, 0.015, 8, 48]}>
          <meshBasicMaterial color="#00C3FF" transparent opacity={0.6} />
        </Torus>
        <Torus args={[3.2, 0.015, 8, 48]}>
          <meshBasicMaterial color="#49F112" transparent opacity={0.4} />
        </Torus>
        <Torus args={[4.8, 0.015, 8, 48]}>
          <meshBasicMaterial color="#A855F7" transparent opacity={0.3} />
        </Torus>
      </group>
    </group>
  );
}

// ─── Smooth Camera Focus Rig ──────────────────────────────────
function CameraFocusController({
  targetPos,
  focusActive,
  isPaused,
  controlsRef,
}: {
  targetPos: [number, number, number];
  focusActive: boolean;
  isPaused: boolean;
  controlsRef: React.RefObject<any>;
}) {
  const { camera } = useThree();
  const desiredTarget = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    if (!controlsRef.current) return;
    if (focusActive) {
      desiredTarget.set(targetPos[0] * 0.65, targetPos[1] * 0.65, targetPos[2] * 0.65);
    } else {
      desiredTarget.set(0, 0, 0);
    }
    controlsRef.current.target.lerp(desiredTarget, Math.min(1, delta * 3.2));
    controlsRef.current.update();
    if (!focusActive && camera.position.length() > 9.5 && !isPaused) {
      camera.position.lerp(new THREE.Vector3(0, 0.8, 5.6), delta * 0.5);
    }
  });

  return null;
}

// ─── Complete Interactive 3D Pipeline Scene ───────────────────
export function HighTechPipelineScene({
  nodes,
  conduits,
  activeNode,
  setActiveNode,
  topologyMode,
  isPaused,
  isSurge,
  isWireframe,
  showLabels,
  focusActive,
  controlsRef,
  visualArchetype,
}: {
  nodes: PipelineNode[];
  conduits: { from: number; to: number; color: string; protocol?: string; bandwidth?: string }[];
  activeNode: number;
  setActiveNode: (idx: number) => void;
  topologyMode: "pipeline" | "mesh" | "ring" | "tier";
  isPaused: boolean;
  isSurge: boolean;
  isWireframe: boolean;
  showLabels: boolean;
  focusActive: boolean;
  controlsRef: React.RefObject<any>;
  visualArchetype?: VisualArchetype | string;
}) {
  const [hoveredId, setHoveredId] = useState<number | null>(null);
  const groupRef = useRef<THREE.Group>(null);

  // Calculate current node positions based on active topology
  const currentPositions = useMemo(() => {
    return nodes.map((node, idx) => {
      if (topologyMode === "mesh") return node.meshPos || node.pos;
      if (topologyMode === "ring") {
        if (node.ringPos) return node.ringPos;
        const angle = (idx / Math.max(1, nodes.length)) * Math.PI * 2;
        return [
          Math.cos(angle) * 2.2,
          Math.sin(angle) * 1.15,
          Math.sin(angle * 2) * 0.5,
        ] as [number, number, number];
      }
      if (topologyMode === "tier") {
        if (node.tierPos) return node.tierPos;
        const n = nodes.length;
        const x = (idx - (n - 1) / 2) * 1.15;
        const y = idx % 2 === 0 ? 0.7 : -0.7;
        const z = (idx % 3 - 1) * 0.5;
        return [x, y, z] as [number, number, number];
      }
      return node.pos;
    });
  }, [nodes, topologyMode]);

  const activePos = currentPositions[activeNode] || [0, 0, 0];

  return (
    <group ref={groupRef}>
      <CameraFocusController
        targetPos={activePos}
        focusActive={focusActive}
        isPaused={isPaused}
        controlsRef={controlsRef}
      />

      {/* Archetype Floor & Stage Environment */}
      <StageEnvironment visualArchetype={visualArchetype} isWireframe={isWireframe} />

      {/* Outer Geodesic Radar Cage */}
      <GeodesicRadar isWireframe={isWireframe} />

      {/* 3D Bézier Conduits */}
      {conduits.map((conduit, i) => {
        const start = currentPositions[conduit.from] || [0, 0, 0];
        const end = currentPositions[conduit.to] || [0, 0, 0];
        const isConnected =
          conduit.from === activeNode || conduit.to === activeNode;

        return (
          <group key={`conduit-group-${i}`}>
            <CurvedConduit
              start={start}
              end={end}
              color={conduit.color}
              protocol={conduit.protocol}
              isSelected={isConnected}
              showLabels={showLabels}
              isWireframe={isWireframe}
            />

            {/* Continuous multi-packet flow along each conduit */}
            <FlowingDataPacket
              start={start}
              end={end}
              color={isConnected ? "#FFFFFF" : conduit.color}
              offset={0.0}
              speed={isConnected ? 2.1 : 1.2}
              isPaused={isPaused}
              isSurge={isSurge || isConnected}
            />
            <FlowingDataPacket
              start={start}
              end={end}
              color={conduit.color}
              offset={0.33}
              speed={isConnected ? 2.1 : 1.2}
              isPaused={isPaused}
              isSurge={isSurge}
            />
            <FlowingDataPacket
              start={start}
              end={end}
              color={conduit.color}
              offset={0.66}
              speed={isConnected ? 2.1 : 1.2}
              isPaused={isPaused}
              isSurge={isSurge}
            />
          </group>
        );
      })}

      {/* Interactive 3D Nodes */}
      {nodes.map((node, i) => (
        <Float
          key={`node-high-tech-${node.id || i}`}
          speed={1.6}
          rotationIntensity={0.15}
          floatIntensity={0.25}
        >
          <HighTechNode
            node={node}
            stepIndex={i}
            currentPos={currentPositions[i] || node.pos}
            isSelected={activeNode === i}
            isHovered={hoveredId === i}
            showLabels={showLabels}
            onClick={() => setActiveNode(i)}
            onHover={(hovered) => setHoveredId(hovered ? i : null)}
            isWireframe={isWireframe}
          />
        </Float>
      ))}
    </group>
  );
}

// ─── Exported Silicon Valley 3D Pipeline Widget ───────────────
export interface ThreeSystemWidgetProps {
  title?: string;
  visualArchetype?: VisualArchetype | string;
  description?: string;
  topic?: string;
  architectureSummary?: string;
  keyTradeoffs?: string[];
  learningObjective?: string;
  prerequisites?: string[];
  misconceptions?: string[];
  difficulty?: "beginner" | "intermediate" | "advanced" | string;
  nodes?: PipelineNode[];
  conduits?: { from: number; to: number; color: string; protocol?: string; bandwidth?: string }[];
}

export function ThreeSystemWidget({
  title,
  visualArchetype: propArchetype,
  description,
  topic,
  architectureSummary,
  keyTradeoffs,
  learningObjective,
  prerequisites,
  misconceptions,
  difficulty = "intermediate",
  nodes: customNodes,
  conduits: customConduits,
}: ThreeSystemWidgetProps) {
  // Architecture data managed as state for async AI generation
  const [spatialArch, setSpatialArch] = useState(() => {
    if (customNodes && customNodes.length > 0) {
      return {
        title: title || "Interactive concept model",
        visualArchetype: propArchetype || "datacenter-cluster",
        description: description || "An interactive model of the concept and its moving parts.",
        architectureSummary:
          architectureSummary || "Follow the input, transformation, and output at each step.",
        keyTradeoffs: keyTradeoffs || [],
        learningObjective: learningObjective || `Understand how ${title || "this concept"} transforms inputs into outcomes.`,
        prerequisites: prerequisites || [],
        misconceptions: misconceptions || [],
        nodes: customNodes,
        conduits: customConduits || DEFAULT_CONDUITS,
      };
    }
    // Static synthesizer fallback
    const synthesized = synthesize3DArchitectureForPrompt(topic || title || "Distributed System Pipeline");
    return {
      title: title || synthesized.title,
      visualArchetype: propArchetype || (synthesized.visualArchetype as VisualArchetype) || "circuit-board",
      description: description || synthesized.description,
      architectureSummary: architectureSummary || synthesized.architectureSummary,
      keyTradeoffs: keyTradeoffs || synthesized.keyTradeoffs || [],
      learningObjective: learningObjective || synthesized.learningObjective || `Build a working mental model of ${title || synthesized.title}.`,
      prerequisites: prerequisites || synthesized.prerequisites || [],
      misconceptions: misconceptions || synthesized.misconceptions || [],
      nodes: synthesized.nodes,
      conduits: customConduits || synthesized.conduits,
    };
  });

  const [isAiLoading, setIsAiLoading] = useState(false);
  const [activeNode, setActiveNode] = useState<number>(0);
  const [topologyMode, setTopologyMode] = useState<"pipeline" | "mesh" | "ring" | "tier">("pipeline");
  const [isPaused, setIsPaused] = useState(false);
  const [isTouring, setIsTouring] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [focusActive, setFocusActive] = useState(true);
  const [isSurge, setIsSurge] = useState(false);
  const [isWireframe, setIsWireframe] = useState(false);
  const [viewMode, setViewMode] = useState<"3d" | "2d-arch" | "2d-seq">("3d");
  const [learningLens, setLearningLens] = useState<"flow" | "failure" | "implementation">("flow");
  const [showAnswer, setShowAnswer] = useState(false);
  const controlsRef = useRef<any>(null);

  // When custom nodes are provided (e.g. from /visualize page preset), synchronize immediately
  useEffect(() => {
    if (customNodes && customNodes.length > 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSpatialArch({
        title: title || "Interactive concept model",
        visualArchetype: propArchetype || "datacenter-cluster",
        description: description || "An interactive model of the concept and its moving parts.",
        architectureSummary:
          architectureSummary || "Follow the input, transformation, and output at each step.",
        keyTradeoffs: keyTradeoffs || [],
        learningObjective: learningObjective || `Understand how ${title || "this concept"} transforms inputs into outcomes.`,
        prerequisites: prerequisites || [],
        misconceptions: misconceptions || [],
        nodes: customNodes,
        conduits: customConduits || DEFAULT_CONDUITS,
      });
      setActiveNode(0);
      setShowAnswer(false);
      return;
    }

    const queryTopic = topic || title;
    if (!queryTopic) return;

    let cancelled = false;
    setIsAiLoading(true);

    fetch("/api/synthesize-3d", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: queryTopic, learningLevel: difficulty }),
    })
      .then((res) => {
        if (!res.ok) throw new Error("AI 3D generation failed");
        return res.json();
      })
      .then((arch) => {
        if (cancelled) return;
        setSpatialArch({
          title: arch.title || queryTopic,
          visualArchetype: arch.visualArchetype || propArchetype || "datacenter-cluster",
          description: arch.description || "",
          architectureSummary: arch.architectureSummary || "",
          keyTradeoffs: arch.keyTradeoffs || [],
          learningObjective: arch.learningObjective || `Build a working mental model of ${queryTopic}.`,
          prerequisites: arch.prerequisites || [],
          misconceptions: arch.misconceptions || [],
          nodes: arch.nodes || [],
          conduits: arch.conduits || [],
        });
        setActiveNode(0);
        setShowAnswer(false);
      })
      .catch((err) => {
        if (cancelled) return;
        console.warn("[3D Widget] AI generation fallback used:", err);
      })
      .finally(() => {
        if (!cancelled) setIsAiLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topic, title, customNodes?.length, propArchetype]);

  const activeNodes = spatialArch.nodes;
  const activeConduits = spatialArch.conduits;

  // Guided Auto-Tour Effect: cycles through execution steps automatically
  useEffect(() => {
    if (!isTouring || isPaused || isAiLoading || activeNodes.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveNode((prev) => (prev + 1) % activeNodes.length);
      setShowAnswer(false);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [isTouring, isPaused, isAiLoading, activeNodes.length]);
  const activeArchetype =
    propArchetype || spatialArch.visualArchetype || "datacenter-cluster";
  const archetypeInfo =
    ARCHETYPE_METADATA[activeArchetype] || ARCHETYPE_METADATA["datacenter-cluster"];
  const ArchetypeIcon = archetypeInfo.icon;

  const triggerSurge = () => {
    setIsSurge(true);
    setTimeout(() => setIsSurge(false), 2400);
  };

  const selectStep = (index: number, stopTour = true) => {
    if (stopTour) setIsTouring(false);
    setActiveNode(Math.max(0, Math.min(index, activeNodes.length - 1)));
    setShowAnswer(false);
  };

  const active = activeNodes[activeNode] || activeNodes[0] || {
    id: 0,
    label: "Concept step",
    sublabel: "No generated detail available",
    category: "routing",
    color: "#00C3FF",
    pos: [0, 0, 0],
    metrics: { latency: "Not measured", throughput: "Not measured", reliability: "Not measured", subsystems: [] },
    desc: "Generate a concept model to inspect this step.",
  };

  return (
    <div className="my-5 pt-4 pb-6 border-b border-white/[0.08] transition-all">
      {/* Learning Objective Banner (Frameless Accent) */}
      <div className="mb-5 pb-4 border-b border-white/[0.06] grid gap-3 md:grid-cols-[1fr_auto] md:items-center">
        <div className="flex gap-3">
          <div className="grid size-9 shrink-0 place-items-center rounded-full bg-[#49F112]/10 text-[#49F112] ring-1 ring-[#49F112]/25">
            <Target className="size-4" />
          </div>
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#49F112]">
              Learning objective
            </p>
            <p className="mt-1 font-bricolage text-[15.5px] sm:text-[16.5px] leading-relaxed text-zinc-100">
              {spatialArch.learningObjective}
            </p>
            {spatialArch.prerequisites.length > 0 && (
              <p className="mt-1 font-mono text-[11px] text-zinc-500">
                Prerequisites: {spatialArch.prerequisites.join(" · ")}
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full border border-white/15 px-3 py-1 font-mono text-[10px] uppercase text-zinc-300">
            {difficulty}
          </span>
          <span className="rounded-full border border-white/15 px-3 py-1 font-mono text-[10px] uppercase text-zinc-300">
            {activeNodes.length} guided steps
          </span>
        </div>
      </div>

      {/* Top Header & Quick Step Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-white/[0.06]">
        <div className="flex items-center gap-3">
          <ArchetypeIcon className="size-5 text-[#00C3FF]" />
          <div>
            <span className="font-bricolage text-[18px] sm:text-[20px] font-bold text-white tracking-tight block">
              {spatialArch.title}
            </span>
            <span className="font-mono text-[11px] text-zinc-400 block">
              {archetypeInfo.label} · {isTouring && !isPaused ? "Auto-Tour Running" : "Interactive Inspection"}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Industry View Switcher: 3D Spatial / 2D System Flow / Sequence + Mermaid */}
          <div className="flex items-center rounded-full border border-white/15 bg-black/60 p-0.5 font-mono text-[10px]">
            <button
              type="button"
              onClick={() => setViewMode("3d")}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 transition-colors ${
                viewMode === "3d"
                  ? "bg-white text-black font-bold"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <BoxIcon className="size-3" />
              <span>3D Spatial</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("2d-arch")}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 transition-colors ${
                viewMode === "2d-arch"
                  ? "bg-white text-black font-bold"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <GitBranch className="size-3" />
              <span>2D System</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("2d-seq")}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 transition-colors ${
                viewMode === "2d-seq"
                  ? "bg-white text-black font-bold"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <ListOrdered className="size-3" />
              <span>Sequence</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {activeNodes.map((n, idx) => (
              <button
                key={n.id || idx}
                onClick={() => selectStep(idx, true)}
                className={`size-7 rounded-full font-mono text-[11px] font-bold transition-all border ${
                  activeNode === idx
                    ? "bg-white text-black border-white shadow-md"
                    : "text-zinc-400 hover:text-white border-white/10 hover:border-white/30"
                }`}
                title={n.label}
              >
                0{idx + 1}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Industry 2D Architecture / Sequence + Mermaid View */}
      {viewMode !== "3d" && (
        <System2DDiagram
          title={spatialArch.title}
          nodes={activeNodes}
          conduits={activeConduits}
          activeNode={activeNode}
          onSelectNode={(idx) => selectStep(idx, true)}
          mode={viewMode === "2d-arch" ? "architecture" : "sequence"}
        />
      )}

      {/* 3D WebGL Canvas Container */}
      {viewMode === "3d" && (
      <div className="relative my-4 h-[390px] sm:h-[450px] w-full overflow-hidden bg-[#040406] border-y border-white/[0.08]">
        {/* Top-Left Hint */}
        <div className="absolute top-3 left-3 z-10 flex items-center gap-2 font-mono text-[10px] text-zinc-300 bg-black/80 backdrop-blur-xl px-3 py-1.5 border border-white/[0.1] pointer-events-none">
          <RotateCcw className="size-3 text-[#00C3FF]" />
          <span>Drag to orbit • Scroll to zoom • Click any labeled step</span>
        </div>

        {/* AI Architecture Generation Loading Overlay */}
        {isAiLoading && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#040406]/85 backdrop-blur-md">
            <div className="size-10 rounded-full border-2 border-t-[#49F112] border-r-transparent border-b-transparent border-l-transparent animate-spin" />
            <span className="mt-4 font-bricolage text-[16px] font-bold text-white tracking-wide animate-pulse">
              Synthesizing 3D mental model…
            </span>
            <span className="mt-1 font-mono text-[11px] text-zinc-400">
              Mapping stages, protocols, transformations, and failure modes
            </span>
          </div>
        )}

        {/* Top-Right Interactive Controls Deck */}
        <div className="absolute top-3 right-3 z-10 flex flex-wrap items-center justify-end gap-1.5">
          {/* Guided Auto-Tour Toggle */}
          <button
            onClick={() => {
              setIsTouring(!isTouring);
              if (isPaused) setIsPaused(false);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 font-mono text-[10px] font-bold transition-all border ${
              isTouring && !isPaused
                ? "bg-[#49F112]/15 text-[#49F112] border-[#49F112]/40"
                : "bg-black/75 text-zinc-300 hover:text-white border-white/15"
            }`}
            title="Automatically step through every stage"
          >
            {isTouring && !isPaused ? <Pause className="size-3" /> : <Play className="size-3" />}
            <span>{isTouring && !isPaused ? "Tour ON" : "Auto-Tour"}</span>
          </button>

          {/* Focus Camera on Active Step */}
          <button
            onClick={() => setFocusActive(!focusActive)}
            className={`flex items-center gap-1 px-2.5 py-1.5 font-mono text-[10px] transition-all border ${
              focusActive
                ? "bg-[#00C3FF]/15 text-[#00C3FF] border-[#00C3FF]/40 font-bold"
                : "bg-black/75 text-zinc-400 hover:text-white border-white/15"
            }`}
            title="Smoothly frame the active step"
          >
            <Crosshair className="size-3" />
            <span className="hidden sm:inline">Focus</span>
          </button>

          {/* Floating 3D Labels Toggle */}
          <button
            onClick={() => setShowLabels(!showLabels)}
            className={`flex items-center gap-1 px-2.5 py-1.5 font-mono text-[10px] transition-all border ${
              showLabels
                ? "bg-white text-black border-white font-bold"
                : "bg-black/75 text-zinc-400 hover:text-white border-white/15"
            }`}
            title="Show or hide 3D step labels"
          >
            <Tag className="size-3" />
            <span className="hidden sm:inline">Labels</span>
          </button>

          {/* Data Surge Trigger */}
          <button
            onClick={triggerSurge}
            className={`flex items-center gap-1 px-2.5 py-1.5 font-mono text-[10px] font-bold transition-all border ${
              isSurge
                ? "bg-white text-black border-white animate-pulse"
                : "bg-black/75 text-zinc-300 hover:text-white border-white/15"
            }`}
            title="Burst packet flow speed"
          >
            <Zap className="size-3" />
            <span className="hidden sm:inline">{isSurge ? "Surge" : "Boost"}</span>
          </button>

          {/* Topology Mode Selector */}
          <button
            onClick={() => {
              const modes: ("pipeline" | "mesh" | "ring" | "tier")[] = ["pipeline", "mesh", "ring", "tier"];
              const nextIdx = (modes.indexOf(topologyMode) + 1) % modes.length;
              setTopologyMode(modes[nextIdx]);
            }}
            className="flex items-center gap-1 bg-black/75 px-2.5 py-1.5 font-mono text-[10px] text-zinc-300 hover:text-white border border-white/15 transition-all uppercase"
            title="Switch 3D spatial layout"
          >
            <Share2 className="size-3" />
            <span>{topologyMode}</span>
          </button>

          {/* Wireframe / X-Ray Toggle */}
          <button
            onClick={() => setIsWireframe(!isWireframe)}
            className={`grid size-7 place-items-center transition-all border ${
              isWireframe
                ? "bg-white text-black border-white font-bold"
                : "bg-black/75 text-zinc-400 hover:text-white border-white/15"
            }`}
            title="Toggle X-Ray Wireframe"
          >
            <Eye className="size-3.5" />
          </button>
        </div>

        {/* Live Step Caption HUD inside Bottom of 3D Canvas */}
        <div className="absolute bottom-3 left-3 right-3 z-10 pointer-events-none flex justify-center">
          <div className="pointer-events-auto max-w-2xl w-full bg-black/85 backdrop-blur-xl border border-white/15 px-4 py-2.5 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider">
                <span className="size-2 rounded-full shrink-0" style={{ backgroundColor: active.color }} />
                <span className="text-zinc-400">
                  Step 0{activeNode + 1} / 0{activeNodes.length}
                </span>
                <span className="text-white font-bold truncate">
                  {active.label.replace(/^\d+\.\s*/, "")}
                </span>
              </div>
              <p className="font-bricolage text-[13.5px] sm:text-[14.5px] text-zinc-200 truncate mt-0.5">
                {active.learning?.transformation || active.desc}
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => selectStep(activeNode - 1, true)}
                disabled={activeNode === 0}
                className="p-1 text-zinc-400 hover:text-white disabled:opacity-25"
                title="Previous step"
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => selectStep(activeNode + 1, true)}
                disabled={activeNode === activeNodes.length - 1}
                className="p-1 text-zinc-400 hover:text-white disabled:opacity-25"
                title="Next step"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Three.js Hardware Accelerated Canvas */}
        <Canvas
          camera={{ position: [0, 0.8, 5.6], fov: 46 }}
          dpr={[1, 2]}
          gl={{
            antialias: true,
            alpha: false,
            powerPreference: "high-performance",
          }}
          style={{ background: "#040406", width: "100%", height: "100%" }}
        >
          <color attach="background" args={["#040406"]} />
          <fog attach="fog" args={["#040406", 5.5, 18]} />

          <ambientLight intensity={0.45} />
          <pointLight position={[5, 5, 5]} intensity={0.95} color="#FFFFFF" />
          <pointLight position={[-5, -4, 4]} intensity={0.75} color="#CCCCCC" />
          <pointLight position={[0, -5, -5]} intensity={0.55} color="#888888" />

          <HighTechPipelineScene
            nodes={activeNodes}
            conduits={activeConduits}
            activeNode={activeNode}
            setActiveNode={(idx) => selectStep(idx, true)}
            topologyMode={topologyMode}
            isPaused={isPaused}
            isSurge={isSurge}
            isWireframe={isWireframe}
            showLabels={showLabels}
            focusActive={focusActive}
            controlsRef={controlsRef}
            visualArchetype={activeArchetype}
          />

          <OrbitControls
            ref={controlsRef}
            enablePan={false}
            enableZoom={true}
            minDistance={2.8}
            maxDistance={11}
            autoRotate={!isPaused && !focusActive}
            autoRotateSpeed={0.35}
            dampingFactor={0.05}
            enableDamping
          />
        </Canvas>
      </div>
      )}

      {/* Guided Execution Progress Bar (Frameless) */}
      <div className="mb-5 grid gap-3 py-3 border-b border-white/[0.08] lg:grid-cols-[auto_1fr_auto] lg:items-center">
        <button
          type="button"
          onClick={() => selectStep(activeNode - 1, true)}
          disabled={activeNode === 0}
          className="inline-flex h-9 items-center justify-center gap-1 rounded-full border border-white/15 px-4 font-mono text-[11px] text-zinc-200 transition-colors hover:border-white hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
        >
          <ChevronLeft className="size-3.5" /> Previous
        </button>
        <div>
          <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-zinc-400">
            <span>Guided execution path</span>
            <span>Step 0{activeNode + 1} / 0{activeNodes.length}</span>
          </div>
          <div className="flex gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={activeNodes.length} aria-valuenow={activeNode + 1}>
            {activeNodes.map((node, index) => (
              <button
                key={node.id || index}
                type="button"
                onClick={() => selectStep(index, true)}
                aria-label={`Open step ${index + 1}: ${node.label}`}
                className={`h-1.5 flex-1 rounded-full transition-all ${
                  index === activeNode
                    ? "bg-[#49F112] shadow-[0_0_8px_rgba(73,241,18,0.6)]"
                    : index < activeNode
                    ? "bg-[#49F112]/45"
                    : "bg-white/10 hover:bg-white/25"
                }`}
              />
            ))}
          </div>
        </div>
        <button
          type="button"
          onClick={() => selectStep(activeNode + 1, true)}
          disabled={activeNode === activeNodes.length - 1}
          className="inline-flex h-9 items-center justify-center gap-1 rounded-full border border-white/15 px-4 font-mono text-[11px] text-zinc-200 transition-colors hover:border-white hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
        >
          Next step <ChevronRight className="size-3.5" />
        </button>
      </div>

      {/* Selected Step Explanation (Fluidic Open Stream) */}
      <div className="py-4 border-b border-white/[0.08] animate-in fade-in duration-300">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-white/[0.06]">
          <div className="flex items-center gap-2.5">
            <span className="size-2.5 rounded-full shrink-0" style={{ backgroundColor: active.color }} />
            <div>
              <span className="font-bricolage text-[19px] sm:text-[21px] font-bold text-white block">
                {active.label}
              </span>
              <span className="font-mono text-[11px] text-zinc-400">
                {active.sublabel}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {active.componentStyle && (
              <span className="font-mono text-[10px] uppercase text-zinc-400">
                [{active.componentStyle}]
              </span>
            )}
            <span className="font-mono text-[10px] uppercase text-[#00C3FF] font-semibold">
              {active.category}
            </span>
          </div>
        </div>

        <div className="mb-4 flex flex-wrap gap-2 border-b border-white/[0.08]" role="tablist" aria-label="Learning lens">
          {([
            ["flow", BookOpen, "How it works"],
            ["failure", AlertTriangle, "Failure mode"],
            ["implementation", Code2, "Build notes"],
          ] as const).map(([lens, Icon, label]) => (
            <button
              key={lens}
              type="button"
              role="tab"
              aria-selected={learningLens === lens}
              onClick={() => setLearningLens(lens)}
              className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2 font-mono text-[11px] font-semibold transition-colors ${
                learningLens === lens
                  ? "border-white text-white"
                  : "border-transparent text-zinc-500 hover:text-zinc-300"
              }`}
            >
              <Icon className="size-3.5" /> {label}
            </button>
          ))}
        </div>

        {learningLens === "flow" && (
          <div className="mb-4 grid gap-5 lg:grid-cols-3">
            <div className="border-l-2 border-cyan-400/60 pl-4 py-1">
              <span className="font-mono text-[10px] uppercase tracking-wider text-cyan-400 font-bold">01 // Input</span>
              <p className="mt-1.5 font-bricolage text-[15.5px] leading-relaxed text-zinc-200">{active.learning?.input || active.sublabel}</p>
            </div>
            <div className="border-l-2 border-[#49F112]/60 pl-4 py-1">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#49F112] font-bold">02 // Transformation</span>
              <p className="mt-1.5 font-bricolage text-[15.5px] leading-relaxed text-zinc-100">{active.learning?.transformation || active.desc}</p>
            </div>
            <div className="border-l-2 border-violet-400/60 pl-4 py-1">
              <span className="font-mono text-[10px] uppercase tracking-wider text-violet-400 font-bold">03 // Output</span>
              <p className="mt-1.5 font-bricolage text-[15.5px] leading-relaxed text-zinc-200">{active.learning?.output || "State passed to the next stage."}</p>
            </div>
            <div className="lg:col-span-3 flex gap-2.5 pt-3 border-t border-white/[0.06] font-bricolage text-[15.5px] leading-relaxed text-zinc-200">
              <Lightbulb className="mt-1 size-4 shrink-0 text-amber-300" />
              <span><strong className="text-white">Why it matters:</strong> {active.learning?.whyItMatters || active.desc}</span>
            </div>
          </div>
        )}

        {learningLens === "failure" && (
          <div className="mb-4 border-l-2 border-rose-400/60 pl-4 py-2">
            <p className="font-mono text-[10px] uppercase tracking-wider text-rose-300 font-bold">When this stage breaks</p>
            <p className="mt-2 font-bricolage text-[16px] leading-relaxed text-zinc-200">
              {active.learning?.failureMode || `If ${active.label} becomes unavailable, the downstream flow stalls or receives incomplete state. Production designs should add observability, bounded retries, and a recovery path.`}
            </p>
          </div>
        )}

        {learningLens === "implementation" && (
          <div className="mb-4 border-l-2 border-cyan-400/60 pl-4 py-2">
            <p className="font-mono text-[10px] uppercase tracking-wider text-cyan-300 font-bold">Engineering implementation note</p>
            <p className="mt-2 font-bricolage text-[16px] leading-relaxed text-zinc-200">
              {active.learning?.implementationHint || `Implement ${active.label} around a small explicit contract, instrument its boundaries, and test its behavior under load and partial failure.`}
            </p>
          </div>
        )}

        {/* Subsystem Chips */}
        {active.metrics.subsystems.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Subsystems:</span>
            {active.metrics.subsystems.map((sub, idx) => (
              <span key={idx} className="flex items-center gap-1.5 font-mono text-[11px] text-zinc-300">
                <span className="nothing-dot-white" />
                <span>{sub}</span>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Knowledge Check & Mental Model (Open Grid) */}
      <div className="py-5 border-b border-white/[0.08] grid gap-8 md:grid-cols-[1.25fr_0.75fr]">
        <div>
          <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[#49F112]">
            <GraduationCap className="size-4 text-[#49F112]" />
            <span>Knowledge check · step 0{activeNode + 1}</span>
          </div>
          <p className="mt-2.5 font-bricolage text-[16.5px] leading-relaxed text-white font-medium">
            {active.learning?.checkQuestion || `What contract does ${active.label} provide to the next stage, and what would fail without it?`}
          </p>
          <button
            type="button"
            onClick={() => setShowAnswer((value) => !value)}
            className="mt-3 font-mono text-[11px] font-bold uppercase tracking-wider text-[#49F112] hover:text-white transition-colors"
          >
            {showAnswer ? "Hide explanation" : "Reveal explanation →"}
          </button>
          {showAnswer && (
            <p className="mt-3 border-t border-white/[0.08] pt-3 font-bricolage text-[15.5px] leading-relaxed text-zinc-200">
              {active.learning?.checkAnswer || `${active.label} owns the ${active.sublabel} responsibility. It keeps this concern isolated so downstream stages receive predictable, validated state.`}
            </p>
          )}
        </div>

        <div className="md:border-l md:border-white/[0.08] md:pl-6">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-500">Mental model</p>
          <p className="mt-2.5 font-bricolage text-[15.5px] leading-relaxed text-zinc-200">
            {active.learning?.mentalModel || `Think of ${active.label} as one stage in a transformation pipeline: it accepts a defined input, transforms or routes state, and emits a predictable output.`}
          </p>
        </div>
      </div>

      {/* Data Flow & Execution Mechanics Summary */}
      {spatialArch.architectureSummary && (
        <div className="py-5 border-b border-white/[0.08]">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-2 font-mono text-[11px] font-bold text-white uppercase tracking-wider">
              <Workflow className="size-4 text-[#00C3FF]" />
              <span>End-to-end execution narrative</span>
            </div>
            <Link
              href={`/learn?q=${encodeURIComponent(`Build a runnable code-sandbox or recall deck for: ${spatialArch.title}`)}`}
              className="inline-flex items-center gap-1 font-mono text-[11px] text-[#49F112] hover:text-white transition-colors"
            >
              <span>Practice in Studio</span>
              <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
          <p className="font-bricolage text-[16px] text-zinc-200 leading-[1.8]">
            {spatialArch.architectureSummary}
          </p>
        </div>
      )}

      {spatialArch.misconceptions.length > 0 && (
        <div className="py-5 border-b border-white/[0.08]">
          <div className="mb-3 flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-amber-300">
            <AlertTriangle className="size-4 text-amber-300" /> Common misconceptions
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {spatialArch.misconceptions.map((item, index) => (
              <p key={index} className="border-l-2 border-amber-300/40 pl-3.5 font-bricolage text-[15px] leading-relaxed text-zinc-300">
                {item}
              </p>
            ))}
          </div>
        </div>
      )}

      {/* Engineering Architectural Tradeoffs */}
      {spatialArch.keyTradeoffs && spatialArch.keyTradeoffs.length > 0 && (
        <div className="pt-5">
          <div className="flex items-center gap-2 mb-3 font-mono text-[11px] font-bold text-white uppercase tracking-wider">
            <Scale className="size-4 text-zinc-400" />
            <span>Trade-offs to consider</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {spatialArch.keyTradeoffs.map((tradeoff, idx) => (
              <div key={idx} className="border-l border-white/15 pl-3.5 py-1">
                <span className="font-mono text-[10px] font-bold text-zinc-500 uppercase tracking-wider block mb-1">
                  0{idx + 1} // Trade-off
                </span>
                <p className="font-bricolage text-[15px] text-zinc-300 leading-relaxed">
                  {tradeoff}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
