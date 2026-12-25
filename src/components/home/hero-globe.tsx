"use client";

import dynamic from "next/dynamic";
import type { GlobeMarker } from "@/components/ui/3d-globe";

const Globe3D = dynamic(
  () => import("@/components/ui/3d-globe").then((module) => module.Globe3D),
  {
    ssr: false,
    loading: () => (
      <div className="grid h-full place-items-center" aria-label="Loading interactive globe">
        <div className="relative size-56 rounded-full border border-white/10 bg-[radial-gradient(circle_at_35%_30%,rgba(0,195,255,0.18),transparent_55%)] sm:size-72">
          <div className="absolute inset-8 animate-pulse rounded-full border border-white/10" />
        </div>
      </div>
    ),
  },
);

const markers: GlobeMarker[] = [
  { lat: 40.7128, lng: -74.006, src: "https://assets.aceternity.com/avatars/1.webp", label: "New York" },
  { lat: 51.5074, lng: -0.1278, src: "https://assets.aceternity.com/avatars/2.webp", label: "London" },
  { lat: 35.6762, lng: 139.6503, src: "https://assets.aceternity.com/avatars/3.webp", label: "Tokyo" },
  { lat: -33.8688, lng: 151.2093, src: "https://assets.aceternity.com/avatars/4.webp", label: "Sydney" },
  { lat: 12.9716, lng: 77.5946, src: "https://assets.aceternity.com/avatars/6.webp", label: "Bengaluru" },
  { lat: -22.9068, lng: -43.1729, src: "https://assets.aceternity.com/avatars/8.webp", label: "São Paulo" },
  { lat: 37.7749, lng: -122.4194, src: "https://assets.aceternity.com/avatars/11.webp", label: "San Francisco" },
  { lat: 1.3521, lng: 103.8198, src: "https://assets.aceternity.com/avatars/12.webp", label: "Singapore" },
];

export function HeroGlobe() {
  return (
    <div className="relative h-[380px] w-full sm:h-[500px] lg:-mr-12 lg:h-[620px]" aria-hidden="true">
      <div className="absolute inset-[12%] rounded-full bg-cyan-400/10 blur-3xl" />
      <Globe3D
        markers={markers}
        config={{
          radius: 2.8,
          atmosphereColor: "#00c3ff",
          atmosphereIntensity: 0.35,
          showAtmosphere: true,
          atmosphereBlur: 3,
          bumpScale: 4,
          autoRotateSpeed: 0.25,
          ambientIntensity: 0.5,
          pointLightIntensity: 1.7,
          minDistance: 4,
          maxDistance: 12,
        }}
        className="h-full w-full"
      />
    </div>
  );
}
