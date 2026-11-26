"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface AvatarConfig {
  hat: number; // 0 to 8
  hair: number; // 0 to 7
  eyes: number; // 0 to 7
  mouth: number; // 0 to 7
  body: number; // 0 to 7
  skin: number; // 0 to 5
  bg: string; // hex color
}

export const DEFAULT_AVATAR_CONFIG: AvatarConfig = {
  hat: 2, // Crown
  hair: 0, // Bangs auburn
  eyes: 0, // Big anime eyes
  mouth: 0, // Smile
  body: 0, // Orange hoodie
  skin: 0, // Peach
  bg: "#20B2AA", // Turquoise
};

export const BG_COLORS = [
  "#20B2AA", // Turquoise
  "#F59E0B", // Amber Gold
  "#EC4899", // Bubblegum Pink
  "#8B5CF6", // Electric Violet
  "#3B82F6", // Royal Blue
  "#10B981", // Emerald
  "#F97316", // Coral Orange
  "#64748B", // Slate
];

export const SKIN_TONES = [
  "#FED7AA", // Warm peach
  "#FDBA74", // Tan caramel
  "#FBCFE8", // Rosy pale
  "#E2E8F0", // Cyber silver
  "#86EFAC", // Goblin mint
  "#C4B5FD", // Lavender alien
];

// Helper to serialize and deserialize
export function serializeAvatar(cfg: AvatarConfig): string {
  const bgClean = cfg.bg.replace("#", "");
  return `custom:${cfg.hat}-${cfg.hair}-${cfg.eyes}-${cfg.mouth}-${cfg.body}-${cfg.skin}-${bgClean}`;
}

export const DEFAULT_SERIALIZED_AVATAR = serializeAvatar(DEFAULT_AVATAR_CONFIG);

export function parseAvatar(raw?: string): AvatarConfig | null {
  if (!raw || typeof raw !== "string") return null;
  if (!raw.startsWith("custom:")) {
    if (raw.startsWith("{")) {
      try {
        return JSON.parse(raw);
      } catch {
        return null;
      }
    }
    return null;
  }

  const parts = raw.slice(7).split("-");
  if (parts.length < 7) return null;

  return {
    hat: parseInt(parts[0], 10) || 0,
    hair: parseInt(parts[1], 10) || 0,
    eyes: parseInt(parts[2], 10) || 0,
    mouth: parseInt(parts[3], 10) || 0,
    body: parseInt(parts[4], 10) || 0,
    skin: parseInt(parts[5], 10) || 0,
    bg: `#${parts[6]}`,
  };
}

interface AvatarDisplayProps {
  avatar?: string | AvatarConfig;
  className?: string;
  size?: "sm" | "md" | "lg" | "xl" | "2xl";
}

export const AvatarDisplay: React.FC<AvatarDisplayProps> = ({
  avatar,
  className,
  size = "md",
}) => {
  let config: AvatarConfig | null = null;
  let fallbackEmoji: string = "⚡";

  if (typeof avatar === "object" && avatar !== null) {
    config = avatar as AvatarConfig;
  } else if (typeof avatar === "string") {
    config = parseAvatar(avatar);
    if (!config) {
      fallbackEmoji = avatar || "⚡";
    }
  }

  const sizeClasses = {
    sm: "w-10 h-10 text-xl",
    md: "w-16 h-16 sm:w-20 sm:h-20 text-3xl sm:text-4xl",
    lg: "w-28 h-28 text-5xl",
    xl: "w-44 h-44 sm:w-52 sm:h-52 text-7xl",
    "2xl": "w-56 h-56 sm:w-64 sm:h-64 text-8xl",
  }[size];

  // If simple emoji string
  if (!config) {
    return (
      <div
        className={cn(
          "rounded-full bg-[#20B2AA] border-[3px] border-black shadow-[2px_3px_0px_#000] flex items-center justify-center select-none shrink-0 transition-transform",
          sizeClasses,
          className
        )}
      >
        <span>{fallbackEmoji}</span>
      </div>
    );
  }

  const skinColor = SKIN_TONES[config.skin % SKIN_TONES.length] || "#FED7AA";
  const bgColor = config.bg || "#20B2AA";

  return (
    <div
      className={cn(
        "rounded-full border-[3px] border-black shadow-[3px_4px_0px_#000] overflow-hidden select-none relative shrink-0 transition-transform",
        sizeClasses,
        className
      )}
      style={{ backgroundColor: bgColor }}
    >
      <svg
        viewBox="0 0 100 100"
        className="w-full h-full pointer-events-none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Layer 1: Body / Torso at bottom */}
        {renderBody(config.body)}

        {/* Layer 2: Head / Face Base */}
        <circle
          cx="50"
          cy="52"
          r="23"
          fill={skinColor}
          stroke="#000"
          strokeWidth="3.2"
        />

        {/* Cheeks blush */}
        <ellipse cx="37" cy="58" rx="3.5" ry="2" fill="#F43F5E" opacity="0.35" />
        <ellipse cx="63" cy="58" rx="3.5" ry="2" fill="#F43F5E" opacity="0.35" />

        {/* Layer 3: Hair */}
        {renderHair(config.hair)}

        {/* Layer 4: Eyes & Glasses */}
        {renderEyes(config.eyes)}

        {/* Layer 5: Mouth */}
        {renderMouth(config.mouth)}

        {/* Layer 6: Hat / Headwear */}
        {renderHat(config.hat)}
      </svg>
    </div>
  );
};

/* --- RENDER LAYERS WITH VECTOR DETAILS --- */

function renderBody(type: number) {
  switch (type % 8) {
    case 0: // Orange Hoodie
      return (
        <g id="body-hoodie">
          <path
            d="M26 84 C26 72 38 68 50 68 C62 68 74 72 74 84 L78 100 L22 100 Z"
            fill="#FB923C"
            stroke="#000"
            strokeWidth="3"
          />
          {/* Hood rim */}
          <path
            d="M36 69 C42 75 58 75 64 69"
            stroke="#000"
            strokeWidth="3"
            fill="none"
          />
          {/* Drawstrings */}
          <path d="M44 74 L44 86" stroke="#FFF" strokeWidth="2" strokeLinecap="round" />
          <path d="M56 74 L56 86" stroke="#FFF" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case 1: // Superhero Cape & Chest Emblem
      return (
        <g id="body-superhero">
          {/* Red cape behind */}
          <path d="M20 78 L12 100 L88 100 L80 78 Z" fill="#EF4444" stroke="#000" strokeWidth="3" />
          {/* Blue suit */}
          <path
            d="M26 84 C26 72 38 68 50 68 C62 68 74 72 74 84 L78 100 L22 100 Z"
            fill="#3B82F6"
            stroke="#000"
            strokeWidth="3"
          />
          {/* Gold Star emblem */}
          <path d="M50 74 L52 79 L57 79 L53 82 L55 87 L50 84 L45 87 L47 82 L43 79 L48 79 Z" fill="#FBBF24" stroke="#000" strokeWidth="1" />
        </g>
      );
    case 2: // Lime Slime Body
      return (
        <g id="body-slime">
          <path
            d="M24 88 C24 74 36 68 50 68 C64 68 76 74 76 88 C76 96 68 94 62 100 L38 100 C32 94 24 96 24 88 Z"
            fill="#4ADE80"
            stroke="#000"
            strokeWidth="3"
          />
          <circle cx="40" cy="82" r="3" fill="#86EFAC" />
          <circle cx="60" cy="85" r="2.5" fill="#86EFAC" />
        </g>
      );
    case 3: // Bee Striped Suit
      return (
        <g id="body-bee">
          <path
            d="M26 84 C26 72 38 68 50 68 C62 68 74 72 74 84 L78 100 L22 100 Z"
            fill="#FACC15"
            stroke="#000"
            strokeWidth="3"
          />
          {/* Black Stripes */}
          <path d="M26 77 C36 82 64 82 74 77 L75 83 C65 88 35 88 25 83 Z" fill="#18181B" />
          <path d="M23 90 C33 95 67 95 77 90 L78 96 C68 100 32 100 22 96 Z" fill="#18181B" />
        </g>
      );
    case 4: // Pumpkin Torso
      return (
        <g id="body-pumpkin">
          <path
            d="M24 84 C24 70 38 68 50 68 C62 68 76 70 76 84 L76 100 L24 100 Z"
            fill="#EA580C"
            stroke="#000"
            strokeWidth="3"
          />
          <path d="M40 70 C40 85 40 95 38 100" stroke="#C2410C" strokeWidth="2.5" />
          <path d="M60 70 C60 85 60 95 62 100" stroke="#C2410C" strokeWidth="2.5" />
        </g>
      );
    case 5: // Champion Gold Laurel & Medal
      return (
        <g id="body-champion">
          <path
            d="M26 84 C26 72 38 68 50 68 C62 68 74 72 74 84 L78 100 L22 100 Z"
            fill="#6366F1"
            stroke="#000"
            strokeWidth="3"
          />
          {/* Medal Ribbon */}
          <path d="M43 70 L48 83 L50 83 L45 70 Z" fill="#EF4444" />
          <path d="M57 70 L52 83 L50 83 L55 70 Z" fill="#EF4444" />
          {/* Gold Medal */}
          <circle cx="50" cy="86" r="6" fill="#FBBF24" stroke="#000" strokeWidth="1.5" />
          <text x="50" y="89" fontSize="6" fontWeight="bold" textAnchor="middle" fill="#000">1</text>
        </g>
      );
    case 6: // Robot Chassis
      return (
        <g id="body-robot">
          <path
            d="M26 82 C26 72 38 70 50 70 C62 70 74 72 74 82 L76 100 L24 100 Z"
            fill="#94A3B8"
            stroke="#000"
            strokeWidth="3"
          />
          {/* Meter Box */}
          <rect x="42" y="77" width="16" height="10" rx="2" fill="#0F172A" stroke="#000" strokeWidth="1.5" />
          <circle cx="46" cy="82" r="2" fill="#22C55E" />
          <circle cx="54" cy="82" r="2" fill="#EF4444" />
        </g>
      );
    case 7: // Purple Wizard Robe
    default:
      return (
        <g id="body-wizard">
          <path
            d="M26 84 C26 72 38 68 50 68 C62 68 74 72 74 84 L78 100 L22 100 Z"
            fill="#7C3AED"
            stroke="#000"
            strokeWidth="3"
          />
          <path d="M50 70 L50 100" stroke="#FDE047" strokeWidth="2.5" />
          <circle cx="43" cy="85" r="1.5" fill="#FDE047" />
          <circle cx="57" cy="80" r="1.5" fill="#FDE047" />
        </g>
      );
  }
}

function renderHair(type: number) {
  switch (type % 8) {
    case 0: // Auburn Bangs
      return (
        <g id="hair-bangs">
          <path
            d="M27 50 C25 36 34 30 50 30 C66 30 75 36 73 50 C71 44 68 40 60 41 C54 42 52 45 50 42 C48 45 44 42 38 41 C31 40 28 44 27 50 Z"
            fill="#B45309"
            stroke="#000"
            strokeWidth="3"
          />
        </g>
      );
    case 1: // Punk Spiky Green
      return (
        <g id="hair-spiky">
          <path
            d="M26 44 L32 26 L38 34 L46 22 L52 32 L60 22 L64 33 L72 26 L74 44 Z"
            fill="#22C55E"
            stroke="#000"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        </g>
      );
    case 2: // Hot Pink Ponytail
      return (
        <g id="hair-ponytail">
          {/* Side bangs */}
          <path d="M26 50 C26 35 34 31 50 31 C66 31 74 35 74 50 L70 42 C64 42 60 40 50 40 C40 40 36 42 30 42 Z" fill="#F43F5E" stroke="#000" strokeWidth="3" />
          {/* Ponytail puff top left */}
          <circle cx="27" cy="30" r="8" fill="#F43F5E" stroke="#000" strokeWidth="2.5" />
          <circle cx="26" cy="36" r="3" fill="#FDE047" stroke="#000" strokeWidth="1.5" />
        </g>
      );
    case 3: // Black Afro
      return (
        <g id="hair-afro">
          <circle cx="34" cy="38" r="11" fill="#18181B" stroke="#000" strokeWidth="2.5" />
          <circle cx="50" cy="32" r="13" fill="#18181B" stroke="#000" strokeWidth="2.5" />
          <circle cx="66" cy="38" r="11" fill="#18181B" stroke="#000" strokeWidth="2.5" />
          <path d="M26 46 C32 40 68 40 74 46" fill="#18181B" stroke="#000" strokeWidth="2.5" />
        </g>
      );
    case 4: // Short Chestnut Crop
      return (
        <g id="hair-short">
          <path
            d="M27 48 C28 34 38 32 50 32 C62 32 72 34 73 48 C68 43 62 42 50 42 C38 42 32 43 27 48 Z"
            fill="#78350F"
            stroke="#000"
            strokeWidth="3"
          />
        </g>
      );
    case 5: // Golden Blonde Anime
      return (
        <g id="hair-blonde">
          <path
            d="M25 48 L30 32 L38 38 L48 28 L54 36 L64 30 L68 38 L75 48 C70 43 64 42 50 42 C36 42 30 43 25 48 Z"
            fill="#FACC15"
            stroke="#000"
            strokeWidth="3"
          />
        </g>
      );
    case 6: // Cat Ears Headband
      return (
        <g id="hair-cat-ears">
          {/* Left ear */}
          <path d="M30 38 L32 20 L44 32 Z" fill="#18181B" stroke="#000" strokeWidth="2.5" />
          <path d="M33 34 L34 24 L41 32 Z" fill="#FDA4AF" />
          {/* Right ear */}
          <path d="M70 38 L68 20 L56 32 Z" fill="#18181B" stroke="#000" strokeWidth="2.5" />
          <path d="M67 34 L66 24 L59 32 Z" fill="#FDA4AF" />
          {/* Band */}
          <path d="M32 35 C42 30 58 30 68 35" stroke="#000" strokeWidth="3" fill="none" />
        </g>
      );
    case 7: // Bald / Clean Head
    default:
      return null;
  }
}

function renderEyes(type: number) {
  switch (type % 8) {
    case 0: // Big Cartoon Anime Eyes
      return (
        <g id="eyes-anime">
          <ellipse cx="40" cy="50" rx="4.5" ry="6" fill="#FFF" stroke="#000" strokeWidth="2.2" />
          <ellipse cx="60" cy="50" rx="4.5" ry="6" fill="#FFF" stroke="#000" strokeWidth="2.2" />
          <circle cx="41" cy="50" r="3.2" fill="#0284C7" />
          <circle cx="61" cy="50" r="3.2" fill="#0284C7" />
          <circle cx="40" cy="48" r="1.3" fill="#FFF" />
          <circle cx="60" cy="48" r="1.3" fill="#FFF" />
        </g>
      );
    case 1: // Nerd Round Glasses
      return (
        <g id="eyes-glasses">
          {/* Bridge */}
          <line x1="46" y1="50" x2="54" y2="50" stroke="#000" strokeWidth="2.5" />
          {/* Left Glass */}
          <circle cx="39" cy="50" r="7.5" fill="#FFF" fillOpacity="0.4" stroke="#000" strokeWidth="2.8" />
          <circle cx="39" cy="50" r="2.5" fill="#000" />
          {/* Right Glass */}
          <circle cx="61" cy="50" r="7.5" fill="#FFF" fillOpacity="0.4" stroke="#000" strokeWidth="2.8" />
          <circle cx="61" cy="50" r="2.5" fill="#000" />
        </g>
      );
    case 2: // Star Sunglasses
      return (
        <g id="eyes-star-shades">
          {/* Bridge */}
          <line x1="46" y1="50" x2="54" y2="50" stroke="#000" strokeWidth="2.5" />
          {/* Left Star */}
          <path d="M39 42 L41 47 L46 47 L42 50 L44 55 L39 52 L34 55 L36 50 L32 47 L37 47 Z" fill="#FBBF24" stroke="#000" strokeWidth="1.8" />
          {/* Right Star */}
          <path d="M61 42 L63 47 L68 47 L64 50 L66 55 L61 52 L56 55 L58 50 L54 47 L59 47 Z" fill="#FBBF24" stroke="#000" strokeWidth="1.8" />
        </g>
      );
    case 3: // Masquerade Mask
      return (
        <g id="eyes-mask">
          <path
            d="M30 45 C36 43 46 47 50 49 C54 47 64 43 70 45 C73 54 65 57 58 56 C53 55 52 52 50 52 C48 52 47 55 42 56 C35 57 27 54 30 45 Z"
            fill="#EC4899"
            stroke="#000"
            strokeWidth="2.5"
          />
          <ellipse cx="39" cy="49" rx="3.5" ry="2.2" fill="#FFF" />
          <circle cx="39" cy="49" r="1.5" fill="#000" />
          <ellipse cx="61" cy="49" rx="3.5" ry="2.2" fill="#FFF" />
          <circle cx="61" cy="49" r="1.5" fill="#000" />
        </g>
      );
    case 4: // Cool Dark Sunglasses
      return (
        <g id="eyes-sunglasses">
          <path d="M31 45 L69 45 L67 56 C65 58 55 58 54 54 L50 54 L46 54 C45 58 35 58 33 56 Z" fill="#18181B" stroke="#000" strokeWidth="2.5" />
          {/* Glare */}
          <line x1="36" y1="47" x2="43" y2="53" stroke="#FFF" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="58" y1="47" x2="65" y2="53" stroke="#FFF" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      );
    case 5: // Giant Cyclops Eye
      return (
        <g id="eyes-cyclops">
          <circle cx="50" cy="50" r="9" fill="#FFF" stroke="#000" strokeWidth="2.5" />
          <circle cx="50" cy="50" r="5" fill="#8B5CF6" />
          <circle cx="50" cy="50" r="2.5" fill="#000" />
          <circle cx="48" cy="47" r="1.5" fill="#FFF" />
        </g>
      );
    case 6: // Playful Wink with Star
      return (
        <g id="eyes-wink">
          {/* Left Eye open */}
          <ellipse cx="40" cy="50" rx="4" ry="5" fill="#FFF" stroke="#000" strokeWidth="2.2" />
          <circle cx="40" cy="50" r="2.5" fill="#000" />
          {/* Right Eye wink */}
          <path d="M56 50 Q61 44 66 50" stroke="#000" strokeWidth="3" strokeLinecap="round" fill="none" />
        </g>
      );
    case 7: // Fire Eyes
    default:
      return (
        <g id="eyes-fire">
          <path d="M37 54 C35 48 40 44 42 42 C44 46 45 48 43 54 Z" fill="#F59E0B" stroke="#000" strokeWidth="1.5" />
          <path d="M57 54 C55 48 60 44 62 42 C64 46 65 48 63 54 Z" fill="#F59E0B" stroke="#000" strokeWidth="1.5" />
        </g>
      );
  }
}

function renderMouth(type: number) {
  switch (type % 8) {
    case 0: // Big Grin with Teeth
      return (
        <g id="mouth-grin">
          <path d="M41 62 Q50 72 59 62 Z" fill="#FFF" stroke="#000" strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="43" y1="64" x2="57" y2="64" stroke="#000" strokeWidth="1.5" />
        </g>
      );
    case 1: // Vampire Fangs
      return (
        <g id="mouth-fangs">
          <path d="M42 63 Q50 69 58 63" stroke="#000" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <polygon points="45,64 47,68 49,64" fill="#FFF" stroke="#000" strokeWidth="1" />
          <polygon points="51,64 53,68 55,64" fill="#FFF" stroke="#000" strokeWidth="1" />
        </g>
      );
    case 2: // Burger in Mouth
      return (
        <g id="mouth-burger">
          {/* Open mouth */}
          <ellipse cx="50" cy="65" rx="8" ry="4" fill="#881337" stroke="#000" strokeWidth="2" />
          {/* Burger bun top */}
          <ellipse cx="50" cy="63" rx="7" ry="2.5" fill="#D97706" stroke="#000" strokeWidth="1" />
          {/* Patty & lettuce */}
          <rect x="44" y="64" width="12" height="1.5" fill="#16A34A" />
          <rect x="44" y="65.5" width="12" height="1.5" fill="#78350F" />
          {/* Burger bun bottom */}
          <ellipse cx="50" cy="67.5" rx="6.5" ry="2" fill="#D97706" stroke="#000" strokeWidth="1" />
        </g>
      );
    case 3: // Puppy Tongue Out
      return (
        <g id="mouth-tongue">
          <path d="M43 63 Q50 67 57 63" stroke="#000" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <path d="M47 64 C47 71 53 71 53 64 Z" fill="#FB7185" stroke="#000" strokeWidth="2" />
          <line x1="50" y1="65" x2="50" y2="68" stroke="#E11D48" strokeWidth="1" />
        </g>
      );
    case 4: // Gap Teeth
      return (
        <g id="mouth-gap-teeth">
          <path d="M43 63 Q50 71 57 63 Z" fill="#881337" stroke="#000" strokeWidth="2" />
          <rect x="46" y="63" width="3" height="3" fill="#FFF" stroke="#000" strokeWidth="0.8" />
          <rect x="51" y="63" width="3" height="3" fill="#FFF" stroke="#000" strokeWidth="0.8" />
        </g>
      );
    case 5: // Big Open Laughter
      return (
        <g id="mouth-laugh">
          <path d="M40 61 Q50 73 60 61 Z" fill="#991B1B" stroke="#000" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M44 68 Q50 64 56 68 Z" fill="#FB7185" />
        </g>
      );
    case 6: // Whistle Lips
      return (
        <g id="mouth-whistle">
          <circle cx="50" cy="64" r="3.2" fill="#991B1B" stroke="#000" strokeWidth="2.2" />
          {/* Mini music note */}
          <path d="M57 62 L57 58 L61 57 L61 60" stroke="#000" strokeWidth="1.2" fill="none" />
          <circle cx="56" cy="62" r="1.2" fill="#000" />
        </g>
      );
    case 7: // Cute Cat Mouth ':3'
    default:
      return (
        <g id="mouth-cat">
          <path d="M43 63 Q46 66 50 63 Q54 66 57 63" stroke="#000" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </g>
      );
  }
}

function renderHat(type: number) {
  switch (type % 9) {
    case 1: // Sailor Cap
      return (
        <g id="hat-sailor">
          <ellipse cx="50" cy="30" rx="19" ry="6" fill="#FFF" stroke="#000" strokeWidth="2.8" />
          <rect x="35" y="22" width="30" height="9" rx="3" fill="#FFF" stroke="#000" strokeWidth="2.5" />
          {/* Blue ribbon & anchor */}
          <rect x="35" y="27" width="30" height="3" fill="#0284C7" />
          <circle cx="50" cy="28.5" r="1.5" fill="#FBBF24" />
        </g>
      );
    case 2: // Olympia Golden Crown
      return (
        <g id="hat-crown">
          <path
            d="M33 32 L36 17 L44 24 L50 14 L56 24 L64 17 L67 32 Z"
            fill="#FBBF24"
            stroke="#000"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          {/* Jewels */}
          <circle cx="50" cy="18" r="2" fill="#EF4444" stroke="#000" strokeWidth="1" />
          <circle cx="37" cy="20" r="1.6" fill="#3B82F6" stroke="#000" strokeWidth="1" />
          <circle cx="63" cy="20" r="1.6" fill="#3B82F6" stroke="#000" strokeWidth="1" />
          <line x1="33" y1="31" x2="67" y2="31" stroke="#D97706" strokeWidth="2" />
        </g>
      );
    case 3: // Witch Hat
      return (
        <g id="hat-witch">
          {/* Brim */}
          <ellipse cx="50" cy="32" rx="24" ry="5" fill="#4C1D95" stroke="#000" strokeWidth="2.8" />
          {/* Cone */}
          <path d="M38 31 L50 7 L62 31 Z" fill="#581C87" stroke="#000" strokeWidth="2.8" strokeLinejoin="round" />
          {/* Gold Buckle */}
          <rect x="44" y="26" width="12" height="5" fill="#F59E0B" stroke="#000" strokeWidth="1" />
          <rect x="46.5" y="27.5" width="7" height="2" fill="#581C87" />
        </g>
      );
    case 4: // Red Ribbon Bow
      return (
        <g id="hat-ribbon">
          <circle cx="50" cy="28" r="3.5" fill="#DC2626" stroke="#000" strokeWidth="2" />
          {/* Left loop */}
          <path d="M50 28 C42 20 34 26 50 28 Z" fill="#EF4444" stroke="#000" strokeWidth="2.2" />
          {/* Right loop */}
          <path d="M50 28 C58 20 66 26 50 28 Z" fill="#EF4444" stroke="#000" strokeWidth="2.2" />
        </g>
      );
    case 5: // Crimson Fez Hat
      return (
        <g id="hat-fez">
          <path d="M40 31 L43 17 L57 17 L60 31 Z" fill="#B91C1C" stroke="#000" strokeWidth="2.5" />
          {/* Tassel */}
          <line x1="50" y1="17" x2="57" y2="22" stroke="#000" strokeWidth="2" />
          <circle cx="57" cy="23" r="1.8" fill="#FBBF24" />
        </g>
      );
    case 6: // Gentleman Top Hat
      return (
        <g id="hat-tophat">
          <ellipse cx="50" cy="32" rx="20" ry="4" fill="#18181B" stroke="#000" strokeWidth="2.5" />
          <path d="M38 31 L40 14 L60 14 L62 31 Z" fill="#27272A" stroke="#000" strokeWidth="2.5" />
          <rect x="39" y="27" width="22" height="4" fill="#9333EA" />
        </g>
      );
    case 7: // Graduation Mortarboard
      return (
        <g id="hat-mortarboard">
          {/* Skullcap */}
          <path d="M41 29 C41 25 59 25 59 29 Z" fill="#18181B" stroke="#000" strokeWidth="2" />
          {/* Diamond top */}
          <polygon points="50,15 70,22 50,29 30,22" fill="#09090B" stroke="#000" strokeWidth="2.8" strokeLinejoin="round" />
          {/* Tassel */}
          <line x1="50" y1="22" x2="66" y2="26" stroke="#FBBF24" strokeWidth="1.8" />
          <circle cx="66" cy="28" r="2" fill="#F59E0B" />
        </g>
      );
    case 8: // Angelic Floating Halo
      return (
        <g id="hat-halo">
          <ellipse cx="50" cy="18" rx="16" ry="4" fill="none" stroke="#FDE047" strokeWidth="4" />
          <ellipse cx="50" cy="18" rx="16" ry="4" fill="none" stroke="#FEF08A" strokeWidth="2" />
        </g>
      );
    case 0: // No hat
    default:
      return null;
  }
}
