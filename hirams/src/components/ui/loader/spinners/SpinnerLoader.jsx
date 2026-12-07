// From Uiverse.io by SelfMadeSystem - https://uiverse.io/SelfMadeSystem/jolly-pig-52
// MIT License, Copyright (c) SelfMadeSystem (SelfMadeSystem)

import React from "react";
import { Box, keyframes } from "@mui/material";
import { useLoaderColors } from "../hooks";

// ─────────────────────────────────────────────────────────────────
// KEYFRAMES — ported 1:1 from the Uiverse Material v3 spinner CSS.
// ─────────────────────────────────────────────────────────────────
const spin = keyframes`
  0% {
    rotate: 0deg;
  }

  100% {
    rotate: 360deg;
  }
`;

const activeAnimation = keyframes`
  0% { stroke-dasharray: 0 0 0 360 0 360; }
  12.5% { stroke-dasharray: 0 0 270 90 270 90; }
  25% { stroke-dasharray: 0 270 0 360 0 360; }
  37.5% { stroke-dasharray: 0 270 270 90 270 90; }
  50% { stroke-dasharray: 0 540 0 360 0 360; }
  50.001% { stroke-dasharray: 0 180 0 360 0 360; }
  62.5% { stroke-dasharray: 0 180 270 90 270 90; }
  75% { stroke-dasharray: 0 450 0 360 0 360; }
  87.5% { stroke-dasharray: 0 450 270 90 270 90; }
  87.501% { stroke-dasharray: 0 90 270 90 270 90; }
  100% { stroke-dasharray: 0 360 1 360 0 360; }
`;

const trackAnimation = keyframes`
  0% { stroke-dasharray: 0 20 320 40 320 40; }
  12.5% { stroke-dasharray: 0 290 50 310 50 310; }
  25% { stroke-dasharray: 0 290 320 40 320 40; }
  37.5% { stroke-dasharray: 0 560 50 310 50 310; }
  37.501% { stroke-dasharray: 0 200 50 310 50 310; }
  50% { stroke-dasharray: 0 200 320 40 320 40; }
  62.5% { stroke-dasharray: 0 470 50 310 50 310; }
  62.501% { stroke-dasharray: 0 110 50 310 50 310; }
  75% { stroke-dasharray: 0 110 320 40 320 40; }
  87.5% { stroke-dasharray: 0 380 50 310 50 310; }
  100% { stroke-dasharray: 0 380 320 40 320 40; }
`;

/**
 * Material v3 style spinner: a rotating track and active arc driven by
 * stroke-dasharray steps.
 *
 * Source class names are only scoped markers (`uiverse-material-*`); styling
 * lives entirely in `sx`, so no generic selectors are added globally.
 */
const SpinnerLoader = ({
  size = 48, // px, source width
  activeColor,
  trackColor,
}) => {
  const { color1, color2 } = useLoaderColors();
  const resolvedActive = activeColor ?? color1;
  const resolvedTrack = trackColor ?? color2;
  const circleSx = {
    fill: "transparent",
    strokeWidth: 32,
    strokeLinecap: "round",
    strokeDashoffset: 360,
  };

  return (
    <Box
      component="svg"
      viewBox="0 0 384 384"
      xmlns="http://www.w3.org/2000/svg"
      role="progressbar"
      aria-label="Loading"
      className="uiverse-material-spinner"
      sx={{
        display: "block",
        width: size,
        height: size,
        overflow: "visible",
        transform: "rotate(-90deg)",
        transformOrigin: "center",
        "--active": resolvedActive,
        "--track": resolvedTrack,
        "--duration": "8s",
        animation: `${spin} 2s linear infinite`,
      }}
    >
      <Box
        component="circle"
        className="uiverse-material-active"
        pathLength={360}
        cx={192}
        cy={192}
        r={176}
        sx={{
          ...circleSx,
          stroke: "var(--active)",
          animation: `${activeAnimation} var(--duration) ease-in-out infinite`,
        }}
      />
      <Box
        component="circle"
        className="uiverse-material-track"
        pathLength={360}
        cx={192}
        cy={192}
        r={176}
        sx={{
          ...circleSx,
          stroke: "var(--track)",
          animation: `${trackAnimation} var(--duration) ease-in-out infinite`,
        }}
      />
    </Box>
  );
};

export default SpinnerLoader;
