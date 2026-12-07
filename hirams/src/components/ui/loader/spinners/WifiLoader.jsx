// From Uiverse.io by mobinkakei - https://uiverse.io/mobinkakei/pink-deer-76
// MIT License, Copyright (c) mobinkakei (Mobeen)

import React, { useMemo } from "react";
import { Box, keyframes } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import getThemeColors from "../../../../utils/style/getThemeColors";

// ─────────────────────────────────────────────────────────────────
// INLINE COLOR MAP — per-file useColors pattern (PROMPT 1)
// ─────────────────────────────────────────────────────────────────
const useColors = (c) => ({
  front: c.violet.text,
  back: c.slate.mutedColor,
});

// ─────────────────────────────────────────────────────────────────
// KEYFRAMES — ported 1:1 from the Uiverse "wifi-loader" CSS
// ─────────────────────────────────────────────────────────────────
const circleOuter = keyframes`
  0% { stroke-dashoffset: 25; }
  25% { stroke-dashoffset: 0; }
  65% { stroke-dashoffset: 301; }
  80% { stroke-dashoffset: 276; }
  100% { stroke-dashoffset: 276; }
`;

const circleMiddle = keyframes`
  0% { stroke-dashoffset: 17; }
  25% { stroke-dashoffset: 0; }
  65% { stroke-dashoffset: 204; }
  80% { stroke-dashoffset: 187; }
  100% { stroke-dashoffset: 187; }
`;

const circleInner = keyframes`
  0% { stroke-dashoffset: 9; }
  25% { stroke-dashoffset: 0; }
  65% { stroke-dashoffset: 106; }
  80% { stroke-dashoffset: 97; }
  100% { stroke-dashoffset: 97; }
`;

const WifiLoader = ({
  size = 20, // px, overall box; rings scale with it (20px box ≈ 27px outer ring, same as DotSpinner's dot/box loaders)
  frontColor, // maps to --front-color (defaults to theme violet)
  backColor, // maps to --back-color (defaults to theme muted/neutral)
}) => {
  // Source geometry is based on a 64px box (86 / 60 / 34px rings). Scale every
  // ring by the same ratio so the loader can be dropped into small buttons.
  const ratio = size / 64;
  const ringSize = (base) => `${base * ratio}px`;

  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const base = useMemo(() => getThemeColors(isDark), [isDark]);
  const colors = useColors(base);

  const resolvedFront = frontColor ?? colors.front;
  const resolvedBack = backColor ?? colors.back;

  const circleSx = {
    fill: "none",
    strokeWidth: "6px",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    transform: "rotate(-100deg)",
    transformOrigin: "center",
  };

  return (
    <Box
      sx={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
        borderRadius: `${50 * ratio}px`,
        position: "relative",
      }}
    >
      {/* Outer ring — 86x86 */}
      <Box
        component="svg"
        viewBox="0 0 86 86"
        sx={{
          position: "absolute",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: ringSize(86),
          width: ringSize(86),
        }}
      >
        <Box
          component="circle"
          cx="43"
          cy="43"
          r="40"
          sx={{
            ...circleSx,
            stroke: resolvedBack,
            strokeDasharray: "62.75 188.25",
            animation: `${circleOuter} 1.8s ease infinite 0.3s`,
          }}
        />
        <Box
          component="circle"
          cx="43"
          cy="43"
          r="40"
          sx={{
            ...circleSx,
            stroke: resolvedFront,
            strokeDasharray: "62.75 188.25",
            animation: `${circleOuter} 1.8s ease infinite 0.15s`,
          }}
        />
      </Box>

      {/* Middle ring — 60x60 */}
      <Box
        component="svg"
        viewBox="0 0 60 60"
        sx={{
          position: "absolute",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: ringSize(60),
          width: ringSize(60),
        }}
      >
        <Box
          component="circle"
          cx="30"
          cy="30"
          r="27"
          sx={{
            ...circleSx,
            stroke: resolvedBack,
            strokeDasharray: "42.5 127.5",
            animation: `${circleMiddle} 1.8s ease infinite 0.25s`,
          }}
        />
        <Box
          component="circle"
          cx="30"
          cy="30"
          r="27"
          sx={{
            ...circleSx,
            stroke: resolvedFront,
            strokeDasharray: "42.5 127.5",
            animation: `${circleMiddle} 1.8s ease infinite 0.1s`,
          }}
        />
      </Box>

      {/* Inner ring — 34x34 */}
      <Box
        component="svg"
        viewBox="0 0 34 34"
        sx={{
          position: "absolute",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: ringSize(34),
          width: ringSize(34),
        }}
      >
        <Box
          component="circle"
          cx="17"
          cy="17"
          r="14"
          sx={{
            ...circleSx,
            stroke: resolvedBack,
            strokeDasharray: "22 66",
            animation: `${circleInner} 1.8s ease infinite 0.2s`,
          }}
        />
        <Box
          component="circle"
          cx="17"
          cy="17"
          r="14"
          sx={{
            ...circleSx,
            stroke: resolvedFront,
            strokeDasharray: "22 66",
            animation: `${circleInner} 1.8s ease infinite 0.05s`,
          }}
        />
      </Box>
    </Box>
  );
};

export default WifiLoader;
