import React from "react";

/**
 * Neon ProgressBar: the color gets brighter toward the right end.
 * - 0 - 30%: orange
 * - 31 - 99%: cyan
 * - 100%: green
 */
const THEMES = {
  orange: { dark: "#7c3a06", main: "#ea6a0a", bright: "#ff7a00", glow: "255, 122, 0" },
  cyan: { dark: "#065f68", main: "#0ab6c4", bright: "#14fbff", glow: "20, 240, 255" },
  green: { dark: "#065a0c", main: "#0cc01a", bright: "#12ff24", glow: "18, 255, 36" },
};

function ProgressBar({ value = 0, showLabel = true, sx = {} }) {
  const safeValue = Math.max(0, Math.min(100, Number(value) || 0));
  const { dark, main, bright, glow } =
    safeValue <= 30 ? THEMES.orange : safeValue < 100 ? THEMES.cyan : THEMES.green;

  return (
    // The vertical padding leaves room for the glow.
    <div style={{ width: "100%", paddingTop: 10, paddingBottom: 10, ...sx }} className="px-3">
      <div
        className="relative w-full"
        style={{ height: 18, background: "#f3f4f6", border: "1px solid #d1d5db", borderRadius: 9999 }}
        role="progressbar"
        aria-valuenow={safeValue}
        aria-valuemin="0"
        aria-valuemax="100"
      >
        {safeValue > 0 && (
          <div
            className="absolute left-0 top-0 bottom-0 transition-all duration-500"
            style={{
              width: `${safeValue}%`,
              background: `linear-gradient(90deg, ${dark} 0%, ${main} 60%, ${bright} 100%)`,
              boxShadow: `0 0 6px rgba(${glow}, 0.5)`,
              borderRadius: 9999,
            }}
          >
            {/* Intense bloom on the right end */}
            <div
              className="absolute pointer-events-none"
              style={{
                right: -6,
                top: -4,
                bottom: -4,
                width: 32,
                background: `radial-gradient(ellipse at center, rgba(${glow}, 0.95) 0%, rgba(${glow}, 0.45) 35%, transparent 70%)`,
                filter: "blur(2px)",
                borderRadius: 9999,
              }}
            />
          </div>
        )}

        {showLabel && (
          <div
            className="absolute inset-0 flex items-center justify-center text-[0.65rem] font-bold pointer-events-none z-10"
            style={
              safeValue > 55
                ? { color: "#fff", textShadow: "0 1px 2px rgba(0,0,0,0.9)" }
                : { color: "#1f2937", textShadow: "0 0 3px #fff" }
            }
          >
            {safeValue}%
          </div>
        )}
      </div>
    </div>
  );
}

export default ProgressBar;