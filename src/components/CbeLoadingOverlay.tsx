import React from 'react';

interface CbeLoadingOverlayProps {
  visible: boolean;
}

export const CbeLoadingOverlay: React.FC<CbeLoadingOverlayProps> = ({ visible }) => {
  if (!visible) return null;

  return (
    <div
      className="absolute inset-0 z-50 bg-black/40 flex items-center justify-center pointer-events-auto select-none animate-in fade-in duration-150"
      aria-busy="true"
      aria-label="Loading"
    >
      <svg
        viewBox="0 0 64 64"
        className="w-14 h-14 animate-spin drop-shadow-md"
        fill="none"
      >
        <defs>
          <linearGradient id="cbeRingGradA" x1="32" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#eff6ff" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#93c5fd" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#2563eb" stopOpacity="1" />
          </linearGradient>
          <linearGradient id="cbeRingGradB" x1="58" y1="32" x2="6" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2563eb" stopOpacity="1" />
            <stop offset="65%" stopColor="#1e3a8a" stopOpacity="1" />
            <stop offset="100%" stopColor="#1e3a8a" stopOpacity="0.05" />
          </linearGradient>
        </defs>

        {/* Subtle circular track */}
        <circle
          cx="32"
          cy="32"
          r="25"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="5"
        />

        {/* Top-to-bottom bright blue arc */}
        <path
          d="M 32 7 A 25 25 0 0 1 57 32"
          stroke="url(#cbeRingGradA)"
          strokeWidth="5"
          strokeLinecap="round"
        />

        {/* Deep royal/indigo sweeping tail */}
        <path
          d="M 57 32 A 25 25 0 1 1 15 14"
          stroke="url(#cbeRingGradB)"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};
