"use client";
import React, { useRef, useMemo, useState, useCallback, Suspense, useEffect } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Html } from "@react-three/drei";
import * as THREE from "three";
import { cn } from "@/lib/utils";

// ============================================================================
// Types
// ============================================================================

export interface GlobeMarker {
  lat: number;
  lng: number;
  src: string;
  label?: string;
  size?: number;
}

export interface Globe3DConfig {
  /** Globe radius */
  radius?: number;
  /** Globe base color */
  globeColor?: string;
  /** URL to the Earth texture map */
  textureUrl?: string;
  /** URL to the bump/elevation map for terrain */
  bumpMapUrl?: string;
  /** Whether to show atmosphere glow */
  showAtmosphere?: boolean;
  /** Atmosphere color */
  atmosphereColor?: string;
  /** Atmosphere intensity */
  atmosphereIntensity?: number;
  /** Atmosphere blur/softness */
  atmosphereBlur?: number;
  /** Terrain bump scale */
  bumpScale?: number;
  /** Auto rotate speed */
  autoRotateSpeed?: number;
  /** Enable zoom */
  enableZoom?: boolean;
  /** Enable pan */
  enablePan?: boolean;
  /** Min zoom distance */
  minDistance?: number;
  /** Max zoom distance */
  maxDistance?: number;
  /** Initial rotation */
  initialRotation?: { x: number; y: number };
  /** Marker default size */
  markerSize?: number;
  /** Show wireframe overlay */
  showWireframe?: boolean;
  /** Wireframe color */
  wireframeColor?: string;
  /** Ambient light intensity */
  ambientIntensity?: number;
  /** Point light intensity */
  pointLightIntensity?: number;
  /** Background color */
  backgroundColor?: string | null;
}

interface Globe3DProps {
  markers?: GlobeMarker[];
  config?: Globe3DConfig;
  className?: string;
  onMarkerClick?: (marker: GlobeMarker) => void;
  onMarkerHover?: (marker: GlobeMarker | null) => void;
}

// ============================================================================
// Procedural Earth Textures (Zero Network Dependency • 100% Reliable)
// ============================================================================

function createProceduralEarthTexture(): THREE.CanvasTexture {
  if (typeof document === "undefined") {
    return new THREE.CanvasTexture(null as any);
  }

  const width = 1024;
  const height = 512;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  if (!ctx) return new THREE.CanvasTexture(canvas);

  // 1. Deep Oceanic Gradient
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, "#050914");
  gradient.addColorStop(0.5, "#0b1222");
  gradient.addColorStop(1, "#050914");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  // 2. Latitude and Longitude Grid Lines
  ctx.strokeStyle = "rgba(0, 195, 255, 0.08)";
  ctx.lineWidth = 1;

  // Latitudes
  for (let lat = -80; lat <= 80; lat += 20) {
    const y = ((90 - lat) / 180) * height;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Longitudes
  for (let lng = -180; lng <= 180; lng += 30) {
    const x = ((lng + 180) / 360) * width;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }

  // 3. Stylized Continents (High-Tech Matrix Dot Clouds)
  // Simplified bounding regions for major continents:
  const continents = [
    // North America
    { minLat: 15, maxLat: 70, minLng: -165, maxLng: -55 },
    // South America
    { minLat: -55, maxLat: 12, minLng: -82, maxLng: -34 },
    // Europe
    { minLat: 36, maxLat: 71, minLng: -10, maxLng: 40 },
    // Africa
    { minLat: -35, maxLat: 37, minLng: -18, maxLng: 52 },
    // Asia
    { minLat: 5, maxLat: 75, minLng: 40, maxLng: 170 },
    // Australia
    { minLat: -42, maxLat: -10, minLng: 112, maxLng: 154 },
  ];

  ctx.fillStyle = "rgba(0, 210, 255, 0.55)";
  for (const c of continents) {
    const startX = ((c.minLng + 180) / 360) * width;
    const endX = ((c.maxLng + 180) / 360) * width;
    const startY = ((90 - c.maxLat) / 180) * height;
    const endY = ((90 - c.minLat) / 180) * height;

    const step = 8;
    for (let x = startX; x <= endX; x += step) {
      for (let y = startY; y <= endY; y += step) {
        // Organic noise mask
        const nx = (x / width) * 12;
        const ny = (y / height) * 12;
        const val = Math.sin(nx) * Math.cos(ny) + Math.sin(nx * 2.3 + ny * 1.7) * 0.5;

        if (val > -0.25) {
          ctx.beginPath();
          ctx.arc(
            x + (Math.random() - 0.5) * 2,
            y + (Math.random() - 0.5) * 2,
            val > 0.4 ? 1.8 : 1.1,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      }
    }
  }

  // Major Metros Glowing Nodes
  const metros = [
    { lat: 40.7128, lng: -74.006 },   // NY
    { lat: 51.5074, lng: -0.1278 },   // London
    { lat: 35.6762, lng: 139.6503 },  // Tokyo
    { lat: 12.9716, lng: 77.5946 },   // Bengaluru
    { lat: 37.7749, lng: -122.4194 }, // SF
    { lat: 1.3521, lng: 103.8198 },   // Singapore
    { lat: -33.8688, lng: 151.2093 }, // Sydney
  ];

  ctx.fillStyle = "#ffffff";
  for (const m of metros) {
    const mx = ((m.lng + 180) / 360) * width;
    const my = ((90 - m.lat) / 180) * height;
    ctx.beginPath();
    ctx.arc(mx, my, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

function createProceduralBumpTexture(): THREE.CanvasTexture {
  if (typeof document === "undefined") {
    return new THREE.CanvasTexture(null as any);
  }

  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = "#222222";
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = "#888888";
  for (let i = 0; i < 400; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 256;
    const r = Math.random() * 12 + 2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

// ============================================================================
// Utility Functions
// ============================================================================

function latLngToVector3(
  lat: number,
  lng: number,
  radius: number,
): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);

  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);

  return new THREE.Vector3(x, y, z);
}

// ============================================================================
// Marker Component
// ============================================================================

interface MarkerProps {
  marker: GlobeMarker;
  radius: number;
  onClick?: (marker: GlobeMarker) => void;
  onHover?: (marker: GlobeMarker | null) => void;
}

function Marker({
  marker,
  radius,
  onClick,
  onHover,
}: MarkerProps) {
  const [hovered, setHovered] = useState(false);
  const groupRef = useRef<THREE.Group>(null);
  const imageGroupRef = useRef<THREE.Group>(null);
  const { camera } = useThree();

  const surfacePosition = useMemo(() => {
    return latLngToVector3(marker.lat, marker.lng, radius * 1.001);
  }, [marker.lat, marker.lng, radius]);

  const topPosition = useMemo(() => {
    return latLngToVector3(marker.lat, marker.lng, radius * 1.18);
  }, [marker.lat, marker.lng, radius]);

  const lineHeight = topPosition.distanceTo(surfacePosition);

  useFrame(() => {
    if (!imageGroupRef.current || !groupRef.current) return;

    const worldPos = new THREE.Vector3();
    imageGroupRef.current.getWorldPosition(worldPos);

    const cameraPos = camera.position;
    const distanceToCamera = worldPos.distanceTo(cameraPos);
    const globeCenterDistance = cameraPos.length();

    if (distanceToCamera > globeCenterDistance * 1.1) {
      imageGroupRef.current.visible = false;
    } else {
      imageGroupRef.current.visible = true;
    }
  });

  const lookAtTarget = useMemo(() => {
    const normal = surfacePosition.clone().normalize();
    return surfacePosition.clone().add(normal);
  }, [surfacePosition]);

  return (
    <group ref={groupRef}>
      <group position={surfacePosition}>
        <mesh>
          <sphereGeometry args={[0.035, 16, 16]} />
          <meshBasicMaterial color="#00c3ff" />
        </mesh>

        <mesh>
          <ringGeometry args={[0.045, 0.075, 24]} />
          <meshBasicMaterial
            color="#00c3ff"
            side={THREE.DoubleSide}
            transparent
            opacity={0.7}
          />
        </mesh>
      </group>

      <group position={surfacePosition}>
        <group lookAt={() => lookAtTarget}>
          <mesh position={[0, 0, lineHeight / 2]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.008, 0.008, lineHeight, 8]} />
            <meshBasicMaterial
              color="#00c3ff"
              transparent
              opacity={0.5}
            />
          </mesh>
        </group>
      </group>

      <group ref={imageGroupRef} position={topPosition}>
        <Html
          center
          distanceFactor={6}
          style={{
            transition: "all 0.2s",
            opacity: 1,
            pointerEvents: "auto",
          }}
        >
          <div
            className="group relative flex cursor-pointer flex-col items-center"
            onClick={(e) => {
              e.stopPropagation();
              onClick?.(marker);
            }}
            onMouseEnter={() => {
              setHovered(true);
              onHover?.(marker);
            }}
            onMouseLeave={() => {
              setHovered(false);
              onHover?.(null);
            }}
          >
            <div
              className={cn(
                "relative flex size-6 items-center justify-center rounded-full border border-cyan-400/50 bg-black/80 backdrop-blur-md transition-all duration-200",
                hovered && "scale-125 border-cyan-300 shadow-[0_0_15px_rgba(0,195,255,0.8)]",
              )}
            >
              <div className="size-2 rounded-full bg-cyan-400" />
            </div>

            {marker.label && (
              <div
                className={cn(
                  "pointer-events-none absolute -bottom-6 whitespace-nowrap px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-cyan-300 transition-all duration-200 border border-cyan-500/20 bg-black/80",
                  hovered ? "scale-110 opacity-100" : "opacity-80",
                )}
              >
                {marker.label}
              </div>
            )}
          </div>
        </Html>
      </group>
    </group>
  );
}

// ============================================================================
// Rotating Globe Component
// ============================================================================

interface RotatingGlobeProps {
  config: Required<Globe3DConfig>;
  markers: GlobeMarker[];
  onMarkerClick?: (marker: GlobeMarker) => void;
  onMarkerHover?: (marker: GlobeMarker | null) => void;
}

function RotatingGlobe({
  config,
  markers,
  onMarkerClick,
  onMarkerHover,
}: RotatingGlobeProps) {
  const groupRef = useRef<THREE.Group>(null);

  const earthTexture = useMemo(() => {
    return createProceduralEarthTexture();
  }, []);

  const bumpTexture = useMemo(() => {
    return createProceduralBumpTexture();
  }, []);

  useEffect(() => {
    return () => {
      earthTexture.dispose();
      bumpTexture.dispose();
    };
  }, [earthTexture, bumpTexture]);

  const geometry = useMemo(() => {
    return new THREE.SphereGeometry(config.radius, 64, 64);
  }, [config.radius]);

  const wireframeGeometry = useMemo(() => {
    return new THREE.SphereGeometry(config.radius * 1.002, 32, 16);
  }, [config.radius]);

  return (
    <group ref={groupRef}>
      {/* Main globe mesh with high-tech procedural Earth texture */}
      <mesh geometry={geometry}>
        <meshStandardMaterial
          map={earthTexture}
          bumpMap={bumpTexture}
          bumpScale={config.bumpScale * 0.05}
          roughness={0.6}
          metalness={0.1}
        />
      </mesh>

      {/* Wireframe overlay */}
      {config.showWireframe && (
        <mesh geometry={wireframeGeometry}>
          <meshBasicMaterial
            color={config.wireframeColor}
            wireframe
            transparent
            opacity={0.08}
          />
        </mesh>
      )}

      {/* Markers */}
      {markers.map((marker, index) => (
        <Marker
          key={`marker-${index}-${marker.lat}-${marker.lng}`}
          marker={marker}
          radius={config.radius}
          onClick={onMarkerClick}
          onHover={onMarkerHover}
        />
      ))}
    </group>
  );
}

// ============================================================================
// Atmosphere Component
// ============================================================================

interface AtmosphereProps {
  radius: number;
  color: string;
  intensity: number;
  blur: number;
}

function Atmosphere({ radius, color, intensity, blur }: AtmosphereProps) {
  const fresnelPower = Math.max(0.5, 5 - blur);

  const atmosphereMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        atmosphereColor: { value: new THREE.Color(color) },
        intensity: { value: intensity },
        fresnelPower: { value: fresnelPower },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vPosition;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vPosition = (modelViewMatrix * vec4(position, 1.0)).xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 atmosphereColor;
        uniform float intensity;
        uniform float fresnelPower;
        varying vec3 vNormal;
        varying vec3 vPosition;
        void main() {
          float fresnel = pow(1.0 - abs(dot(vNormal, normalize(-vPosition))), fresnelPower);
          gl_FragColor = vec4(atmosphereColor, fresnel * intensity);
        }
      `,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
    });
  }, [color, intensity, fresnelPower]);

  return (
    <mesh scale={[1.04, 1.04, 1.04]}>
      <sphereGeometry args={[radius, 64, 32]} />
      <primitive object={atmosphereMaterial} attach="material" />
    </mesh>
  );
}

// ============================================================================
// Scene Component
// ============================================================================

interface SceneProps {
  markers: GlobeMarker[];
  config: Required<Globe3DConfig>;
  onMarkerClick?: (marker: GlobeMarker) => void;
  onMarkerHover?: (marker: GlobeMarker | null) => void;
}

function Scene({ markers, config, onMarkerClick, onMarkerHover }: SceneProps) {
  const { camera } = useThree();

  useEffect(() => {
    camera.position.set(0, 0, config.radius * 2.6);
    camera.lookAt(0, 0, 0);
  }, [camera, config.radius]);

  return (
    <>
      <ambientLight intensity={config.ambientIntensity} />
      <directionalLight
        position={[config.radius * 5, config.radius * 2, config.radius * 5]}
        intensity={config.pointLightIntensity}
        color="#ffffff"
      />
      <directionalLight
        position={[-config.radius * 3, config.radius, -config.radius * 2]}
        intensity={config.pointLightIntensity * 0.3}
        color="#00c3ff"
      />

      <RotatingGlobe
        config={config}
        markers={markers}
        onMarkerClick={onMarkerClick}
        onMarkerHover={onMarkerHover}
      />

      {config.showAtmosphere && (
        <Atmosphere
          radius={config.radius}
          color={config.atmosphereColor}
          intensity={config.atmosphereIntensity}
          blur={config.atmosphereBlur}
        />
      )}

      <OrbitControls
        makeDefault
        enablePan={config.enablePan}
        enableZoom={config.enableZoom}
        minDistance={config.minDistance}
        maxDistance={config.maxDistance}
        rotateSpeed={0.4}
        autoRotate={config.autoRotateSpeed > 0}
        autoRotateSpeed={config.autoRotateSpeed}
        enableDamping
        dampingFactor={0.1}
      />
    </>
  );
}

// ============================================================================
// Main Globe3D Component
// ============================================================================

const defaultConfig: Required<Globe3DConfig> = {
  radius: 2,
  globeColor: "#1a1a2e",
  textureUrl: "",
  bumpMapUrl: "",
  showAtmosphere: false,
  atmosphereColor: "#00c3ff",
  atmosphereIntensity: 0.5,
  atmosphereBlur: 2,
  bumpScale: 1,
  autoRotateSpeed: 0.3,
  enableZoom: false,
  enablePan: false,
  minDistance: 5,
  maxDistance: 15,
  initialRotation: { x: 0, y: 0 },
  markerSize: 0.06,
  showWireframe: false,
  wireframeColor: "#00c3ff",
  ambientIntensity: 0.6,
  pointLightIntensity: 1.5,
  backgroundColor: null,
};

export function Globe3D({
  markers = [],
  config = {},
  className,
  onMarkerClick,
  onMarkerHover,
}: Globe3DProps) {
  const mergedConfig = useMemo(
    () => ({ ...defaultConfig, ...config }),
    [config],
  );

  return (
    <div className={cn("relative h-full w-full", className)}>
      <Canvas
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        }}
        dpr={[1, 2]}
        camera={{
          fov: 45,
          near: 0.1,
          far: 1000,
          position: [0, 0, mergedConfig.radius * 2.6],
        }}
        style={{
          background: mergedConfig.backgroundColor || "transparent",
        }}
      >
        <Suspense fallback={null}>
          <Scene
            markers={markers}
            config={mergedConfig}
            onMarkerClick={onMarkerClick}
            onMarkerHover={onMarkerHover}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}

export default Globe3D;
