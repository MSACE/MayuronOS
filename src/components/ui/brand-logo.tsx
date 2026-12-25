"use client";

import React, { useState, useCallback } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  href?: string;
  showSubtitle?: boolean;
}

export function BrandLogo({
  size = "md",
  href = "/",
}: BrandLogoProps) {
  const [isSwiping, setIsSwiping] = useState(false);

  const iconDimensions = {
    sm: { box: "size-7", svg: 28 },
    md: { box: "size-9", svg: 36 },
    lg: { box: "size-11", svg: 44 },
  };

  const textSizes = {
    sm: "text-[15px]",
    md: "text-[17px]",
    lg: "text-[21px]",
  };

  const triggerFluidicSwipe = useCallback(() => {
    setIsSwiping(true);
    setTimeout(() => setIsSwiping(false), 900);
  }, []);

  const logoMarkup = (
    <div
      onClick={triggerFluidicSwipe}
      className="group relative inline-flex items-center gap-3 cursor-pointer select-none py-0.5"
    >
      {/* ─── 🦚 Natural Photonic Peacock Feather Ocellus ─────────── */}
      <div
        className={`relative ${iconDimensions[size].box} flex items-center justify-center`}
      >
        {/* Optical Photonic Crystal Background Glow */}
        <motion.div
          animate={{
            scale: isSwiping ? [1, 1.45, 1] : [1, 1.1, 1],
            opacity: isSwiping ? [0.6, 0.95, 0.5] : 0.35,
          }}
          transition={{
            duration: isSwiping ? 0.85 : 4,
            ease: "easeInOut",
            repeat: isSwiping ? 0 : Infinity,
          }}
          className="absolute -inset-2 rounded-full bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-[#00FFC2]/35 via-[#00C3FF]/20 to-transparent blur-md pointer-events-none"
        />

        {/* Fluidic SVG Feather Structure */}
        <motion.svg
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="relative size-full overflow-visible drop-shadow-[0_0_12px_rgba(0,255,194,0.4)]"
          animate={
            isSwiping
              ? {
                  rotate: [0, -18, 14, -6, 0],
                  scale: [1, 1.18, 0.94, 1.05, 1],
                  skewX: [0, -10, 8, -3, 0],
                }
              : {
                  rotate: [0, -2, 2, 0],
                  scale: [1, 1.02, 1],
                }
          }
          transition={
            isSwiping
              ? { duration: 0.85, ease: [0.34, 1.56, 0.64, 1] }
              : { duration: 5, repeat: Infinity, ease: "easeInOut" }
          }
        >
          <defs>
            {/* Iridescent Barbule Gradient */}
            <linearGradient id="ocellusIridescent" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFE600" />
              <stop offset="25%" stopColor="#49F112" />
              <stop offset="55%" stopColor="#00C3FF" />
              <stop offset="85%" stopColor="#0051FF" />
              <stop offset="100%" stopColor="#A855F7" />
            </linearGradient>

            {/* Central Deep Ocellus Pupil Gradient */}
            <radialGradient id="ocellusPupil" cx="24" cy="26" r="10" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="25%" stopColor="#00C3FF" />
              <stop offset="55%" stopColor="#0038A8" />
              <stop offset="85%" stopColor="#050510" />
              <stop offset="100%" stopColor="#000000" />
            </radialGradient>

            {/* Outer Bronze Halo */}
            <linearGradient id="bronzeHalo" x1="8" y1="8" x2="40" y2="40" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFE600" stopOpacity="0.8" />
              <stop offset="50%" stopColor="#FF9900" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#49F112" stopOpacity="0.8" />
            </linearGradient>
          </defs>

          {/* Lateral Fanning Barbules */}
          <g>
            <motion.path
              d="M24 44C20 38 12 36 6 32M24 38C18 32 10 28 5 22M24 32C17 26 9 20 6 12M24 24C19 18 11 12 9 4"
              stroke="url(#ocellusIridescent)"
              strokeWidth="1.2"
              strokeLinecap="round"
              animate={{
                pathLength: isSwiping ? [0.6, 1, 0.9] : 1,
                opacity: isSwiping ? [0.4, 1, 0.7] : 0.6,
              }}
              transition={{ duration: 0.6 }}
            />

            <motion.path
              d="M24 44C28 38 36 36 42 32M24 38C30 32 38 28 43 22M24 32C31 26 39 20 42 12M24 24C29 18 37 12 39 4"
              stroke="url(#ocellusIridescent)"
              strokeWidth="1.2"
              strokeLinecap="round"
              animate={{
                pathLength: isSwiping ? [0.6, 1, 0.9] : 1,
                opacity: isSwiping ? [0.4, 1, 0.7] : 0.6,
              }}
              transition={{ duration: 0.6 }}
            />

            {/* Central Rachis */}
            <path
              d="M24 46V10"
              stroke="#FFFFFF"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeOpacity="0.85"
            />
          </g>

          {/* Outer Bronze/Gold Ocellus Ring */}
          <motion.ellipse
            cx="24"
            cy="24"
            rx="14"
            ry="16"
            stroke="url(#bronzeHalo)"
            strokeWidth="1.8"
            strokeLinecap="round"
            animate={{
              scale: isSwiping ? [1, 1.15, 1] : 1,
              strokeWidth: isSwiping ? [1.8, 2.6, 1.8] : 1.8,
            }}
            transition={{ duration: 0.7 }}
          />

          {/* Middle Emerald/Cyan Wave Ring */}
          <motion.path
            d="M13 24C13 17 18 12 24 12C30 12 35 17 35 24C35 30 29 34 24 34C19 34 13 30 13 24Z"
            stroke="url(#ocellusIridescent)"
            strokeWidth="2.2"
            fill="url(#ocellusIridescent)"
            fillOpacity={isSwiping ? 0.35 : 0.18}
            animate={{
              scale: isSwiping ? [1, 1.1, 0.95, 1] : 1,
            }}
            transition={{ duration: 0.8 }}
          />

          {/* Deep Optical Ocellus Pupil */}
          <motion.circle
            cx="24"
            cy="24"
            r="6.5"
            fill="url(#ocellusPupil)"
            animate={{
              scale: isSwiping ? [1, 1.35, 0.9, 1] : [1, 1.05, 1],
            }}
            transition={{ duration: isSwiping ? 0.7 : 3, repeat: isSwiping ? 0 : Infinity }}
          />

          {/* Micro-Sparks */}
          <circle cx="22" cy="22" r="1.4" fill="#FFFFFF" />
          <circle cx="26" cy="25" r="0.7" fill="#00FFC2" />
        </motion.svg>

        {/* Shimmer Shockwave Ring */}
        <AnimatePresence>
          {isSwiping && (
            <motion.div
              initial={{ scale: 0, opacity: 1 }}
              animate={{ scale: 2.8, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.7, ease: "easeOut" }}
              className="absolute size-6 rounded-full border-2 border-[#00FFC2] shadow-[0_0_20px_#00FFC2] pointer-events-none"
            />
          )}
        </AnimatePresence>
      </div>

      {/* ─── Minimalist Architectural Wordmark ──────────────────── */}
      <div className="flex items-center">
        <span
          className={`font-heading ${textSizes[size]} font-bold tracking-[-0.03em] text-white transition-all duration-300 group-hover:text-zinc-100`}
        >
          Mayuron
        </span>
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="inline-flex items-center">
        {logoMarkup}
      </Link>
    );
  }

  return logoMarkup;
}
