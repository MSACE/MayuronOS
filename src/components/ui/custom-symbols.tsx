"use client";

import React from "react";

interface SymbolProps {
  className?: string;
  size?: number | string;
  color?: string;
}

/**
 * 🦚 Mayuron Core Emblem (Monochrome Titanium)
 */
export function MayuronEmblem({ className = "size-6", size = 24 }: SymbolProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Lateral Fanning Barbules */}
      <path
        d="M12 22C10 19 6 18 3 16M12 19C9 16 5 14 3 11M12 16C9 13 5 10 4 6M12 22C14 19 18 18 21 16M12 19C15 16 19 14 21 11M12 16C15 13 19 10 20 6"
        stroke="#FFFFFF"
        strokeWidth="0.8"
        strokeLinecap="round"
        strokeOpacity="0.4"
      />

      {/* Central Rachis Shaft */}
      <path d="M12 23V4" stroke="#FFFFFF" strokeWidth="1" strokeLinecap="round" strokeOpacity="0.8" />

      {/* Outer Halo */}
      <ellipse
        cx="12"
        cy="12"
        rx="7"
        ry="8"
        stroke="#FFFFFF"
        strokeWidth="1.2"
        strokeOpacity="0.6"
        fill="#FFFFFF"
        fillOpacity="0.04"
      />

      {/* Deep Photonic Ocellus Pupil */}
      <circle cx="12" cy="12" r="3.2" fill="#FFFFFF" fillOpacity="0.8" />
      <circle cx="11" cy="11" r="0.8" fill="#000000" />
    </svg>
  );
}

/**
 * ⚡ Neural Gateway Symbol (Monochrome Titanium)
 */
export function NeuralGatewaySymbol({ className = "size-5", size = 20 }: SymbolProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <circle cx="4" cy="10" r="2" fill="#FFFFFF" />
      <circle cx="16" cy="5" r="1.5" fill="#D4D4D8" />
      <circle cx="16" cy="15" r="1.5" fill="#A1A1AA" />
      <path
        d="M6 10H10C11.5 10 12.5 8.5 13.5 6.5L14.2 5M10 10C11.5 10 12.5 11.5 13.5 13.5L14.2 15"
        stroke="#FFFFFF"
        strokeOpacity="0.7"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * 💎 Vector Matrix & HNSW Spatial Index Symbol (Monochrome Titanium)
 */
export function VectorMatrixSymbol({ className = "size-5", size = 20 }: SymbolProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Outer Diamond */}
      <path
        d="M10 2L17.5 7.5V13.5L10 18L2.5 13.5V7.5L10 2Z"
        stroke="#FFFFFF"
        strokeWidth="1.2"
        strokeOpacity="0.7"
      />
      {/* Inner Isometric Triad */}
      <path
        d="M10 2V18M2.5 7.5L17.5 13.5M17.5 7.5L2.5 13.5"
        stroke="#FFFFFF"
        strokeWidth="1"
        strokeOpacity="0.3"
      />
      <circle cx="10" cy="10" r="1.5" fill="#FFFFFF" />
    </svg>
  );
}

/**
 * 🛡️ Zod Type-Safe Schema Guard Symbol (Monochrome Titanium)
 */
export function TypeGuardShieldSymbol({ className = "size-5", size = 20 }: SymbolProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <path
        d="M10 2.5L16.5 5.5V10.5C16.5 14.5 13.5 17 10 18C6.5 17 3.5 14.5 3.5 10.5V5.5L10 2.5Z"
        stroke="#FFFFFF"
        strokeOpacity="0.7"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <path
        d="M7 10L9 12L13 7.5"
        stroke="#FFFFFF"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * ⏳ Spaced Memory & Decay Crystal Symbol (Monochrome Titanium)
 */
export function SpacedMemoryCrystalSymbol({ className = "size-5", size = 20 }: SymbolProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <path
        d="M10 2L16 6V14L10 18L4 14V6L10 2Z"
        stroke="#FFFFFF"
        strokeOpacity="0.7"
        strokeWidth="1.2"
      />
      <circle cx="10" cy="10" r="2" fill="#FFFFFF" fillOpacity="0.2" />
      <path d="M10 7V10L12 11.5" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

/**
 * 🌊 Streaming Token Flux Symbol (Monochrome Titanium)
 */
export function StreamingFluxSymbol({ className = "size-5", size = 20 }: SymbolProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <rect x="3" y="8" width="2" height="5" rx="0.5" fill="#71717A" />
      <rect x="7.5" y="4" width="2" height="12" rx="0.5" fill="#FFFFFF" />
      <rect x="12" y="6" width="2" height="9" rx="0.5" fill="#D4D4D8" />
      <rect x="16.5" y="9" width="2" height="4" rx="0.5" fill="#A1A1AA" />
    </svg>
  );
}

/**
 * 🐝 Swarm Consensus Constellation Symbol (Monochrome Titanium)
 */
export function SwarmConsensusSymbol({ className = "size-5", size = 20 }: SymbolProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <circle cx="10" cy="4" r="1.5" fill="#FFFFFF" />
      <circle cx="16" cy="10" r="1.5" fill="#D4D4D8" />
      <circle cx="10" cy="16" r="1.5" fill="#A1A1AA" />
      <circle cx="4" cy="10" r="1.5" fill="#71717A" />
      <path
        d="M10 4L16 10L10 16L4 10Z"
        stroke="#FFFFFF"
        strokeOpacity="0.2"
        strokeWidth="1"
        strokeDasharray="2 2"
      />
      <circle cx="10" cy="10" r="2.2" fill="#FFFFFF" />
    </svg>
  );
}

/**
 * 🌀 Cognitive Focus / Flow State Resonance Symbol (Monochrome Titanium)
 */
export function CognitiveFocusSymbol({ className = "size-5", size = 20 }: SymbolProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <path
        d="M4 10C4 7 7 6 10 10C13 14 16 13 16 10C16 7 13 6 10 10C7 14 4 13 4 10Z"
        stroke="#FFFFFF"
        strokeOpacity="0.8"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <circle cx="10" cy="10" r="1.2" fill="#FFFFFF" />
    </svg>
  );
}

/**
 * 🌓 Eclipse Sol-Luna Theme Symbol (Monochrome Minimalist)
 */
export function EclipseSolLunaSymbol({
  mode = "dark",
  className = "size-5",
  size = 20,
}: SymbolProps & { mode?: "dark" | "light" }) {
  if (mode === "light") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
      >
        <circle cx="12" cy="12" r="4.5" stroke="#000000" strokeWidth="1.5" />
        <path d="M12 2V5M12 19V22M2 12H5M19 12H22M4.93 4.93L7.05 7.05M16.95 16.95L19.07 19.07M4.93 19.07L7.05 16.95M16.95 7.05L19.07 4.93" stroke="#000000" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <path
        d="M20.5 13.5C19.8 17.5 16.2 20.5 12 20.5C7.3 20.5 3.5 16.7 3.5 12C3.5 7.8 6.5 4.2 10.5 3.5C8.8 5.8 8.5 8.9 9.5 11.5C10.5 14.1 12.8 15.8 15.5 16C17.2 16.1 19 15.1 20.5 13.5Z"
        stroke="#FFFFFF"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="#FFFFFF"
        fillOpacity="0.1"
      />
    </svg>
  );
}
