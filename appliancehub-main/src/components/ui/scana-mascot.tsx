"use client";

import { useId } from "react";

/**
 * Scana — the brand mascot. A friendly little scanner-bot with a face plate,
 * antenna and QR-scanner corner brackets. Used as the logo mark everywhere.
 */
export function ScanaMascot({
  size = 40,
  animated = false,
  frame = true,
  className,
}: {
  size?: number;
  animated?: boolean;
  frame?: boolean;
  className?: string;
}) {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${animated ? "scana-bob" : ""} ${className ?? ""}`}
      role="img"
      aria-label="Scana"
    >
      <defs>
        <linearGradient id={`b${id}`} x1="22" y1="22" x2="98" y2="98" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#6366F1" />
          <stop offset="0.55" stopColor="#A855F7" />
          <stop offset="1" stopColor="#EC4899" />
        </linearGradient>
        <linearGradient id={`f${id}`} x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#F59E0B" />
          <stop offset="1" stopColor="#F97316" />
        </linearGradient>
      </defs>

      {frame && (
        <g stroke={`url(#f${id})`} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 28V16a10 10 0 0 1 10-10h12" />
          <path d="M92 6h12a10 10 0 0 1 10 10v12" />
          <path d="M114 92v12a10 10 0 0 1-10 10H92" />
          <path d="M28 114H16a10 10 0 0 1-10-10V92" />
        </g>
      )}

      {/* antenna */}
      <path d="M60 30V19" stroke="#6366F1" strokeWidth="4" strokeLinecap="round" />
      <circle cx="60" cy="15" r="6" fill="#FBBF24" className={animated ? "scana-glow" : undefined} />

      {/* ears */}
      <rect x="17" y="52" width="9" height="20" rx="4.5" fill="#818CF8" />
      <rect x="94" y="52" width="9" height="20" rx="4.5" fill="#F472B6" />

      {/* head */}
      <rect x="23" y="28" width="74" height="68" rx="26" fill={`url(#b${id})`} />

      {/* face plate */}
      <rect x="32" y="41" width="56" height="42" rx="18" fill="#FFFFFF" />

      {/* eyes */}
      <g className={animated ? "scana-blink" : undefined}>
        <ellipse cx="48.5" cy="59" rx="6" ry="7.5" fill="#1E1B4B" />
        <ellipse cx="71.5" cy="59" rx="6" ry="7.5" fill="#1E1B4B" />
        <circle cx="50.5" cy="56" r="2.2" fill="#FFFFFF" />
        <circle cx="73.5" cy="56" r="2.2" fill="#FFFFFF" />
      </g>

      {/* cheeks */}
      <circle cx="39.5" cy="70" r="4" fill="#F9A8D4" />
      <circle cx="80.5" cy="70" r="4" fill="#F9A8D4" />

      {/* smile */}
      <path d="M52 70.5c4.5 5 11.5 5 16 0" stroke="#1E1B4B" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}

/** Mascot + "Scana" wordmark. */
export function ScanaLogo({
  size = 34,
  textSize = 22,
  animated = false,
  className,
}: {
  size?: number;
  textSize?: number;
  animated?: boolean;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2 ${className ?? ""}`}>
      <ScanaMascot size={size} animated={animated} />
      <span
        className="scana-wordmark"
        style={{ fontSize: textSize, fontWeight: 800, letterSpacing: "-0.03em", lineHeight: 1 }}
      >
        Scana
      </span>
    </span>
  );
}
