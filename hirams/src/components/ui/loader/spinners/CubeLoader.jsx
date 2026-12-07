// From Uiverse.io by reglobby - https://uiverse.io/reglobby/big-lionfish-7
// MIT License, Copyright (c) reglobby (murphyy)

import React, { useId } from "react";
import { Box, keyframes } from "@mui/material";
import { useLoaderColors } from "../hooks";

// ─────────────────────────────────────────────────────────────────
// KEYFRAMES — ported 1:1 from the Uiverse "big-lionfish-7" CSS.
// ─────────────────────────────────────────────────────────────────
const pl1a = keyframes`
  from {
    transform: rotate(0);
  }

  80%, to {
    animation-timing-function: steps(1, start);
    transform: rotate(90deg);
  }
`;

const pl1b = keyframes`
  from {
    animation-timing-function: cubic-bezier(0.33, 0, 0.67, 0);
    width: 40px;
    height: 40px;
  }

  20% {
    animation-timing-function: steps(1, start);
    width: 40px;
    height: 0;
  }

  60% {
    animation-timing-function: cubic-bezier(0.65, 0, 0.35, 1);
    width: 0;
    height: 40px;
  }

  80%, to {
    width: 40px;
    height: 40px;
  }
`;

const pl1c = keyframes`
  from {
    animation-timing-function: cubic-bezier(0.33, 0, 0.67, 0);
    width: 40px;
    height: 40px;
    transform: translate(0, 48px);
  }

  20% {
    animation-timing-function: cubic-bezier(0.33, 1, 0.67, 1);
    width: 40px;
    height: 88px;
    transform: translate(0, 0);
  }

  40% {
    animation-timing-function: cubic-bezier(0.33, 0, 0.67, 0);
    width: 40px;
    height: 40px;
    transform: translate(0, 0);
  }

  60% {
    animation-timing-function: cubic-bezier(0.33, 1, 0.67, 1);
    width: 88px;
    height: 40px;
    transform: translate(0, 0);
  }

  80%, to {
    width: 40px;
    height: 40px;
    transform: translate(48px, 0);
  }
`;

const spin = (name) =>
  `${name} 1.5s cubic-bezier(0.65, 0, 0.35, 1) infinite`;

const rotorSx = {
  transformOrigin: "64px 64px",
  animation: spin(pl1a),
};

// The two rects inside each rect-group animate independently (pl1-b / pl1-c).
const Rects = () => (
  <>
    <Box
      component="rect"
      x={0}
      y={0}
      width={40}
      height={40}
      rx={8}
      ry={8}
      className="uiverse-lionfish-rect"
      sx={{ animation: spin(pl1b) }}
    />
    <Box
      component="rect"
      x={0}
      y={0}
      transform="translate(0,48)"
      width={40}
      height={40}
      rx={8}
      ry={8}
      className="uiverse-lionfish-rect"
      sx={{ animation: spin(pl1c) }}
    />
  </>
);

const Rotor = ({ fill, mask }) => (
  <g
    fill={fill}
    mask={mask ? `url(#${mask})` : undefined}
    className="uiverse-lionfish-layer"
  >
    <Box component="g" className="uiverse-lionfish-g" sx={rotorSx}>
      <g transform="translate(20,20) rotate(0,44,44)">
        <g className="uiverse-lionfish-rect-group">
          <Rects />
        </g>
        <g transform="rotate(180,44,44)" className="uiverse-lionfish-rect-group">
          <Rects />
        </g>
      </g>
    </Box>
  </g>
);

/**
 * Rotating-square loader.
 *
 * The source's generic class names (`.pl1`, `.pl1__g`, `.pl1__rect`) are only
 * used as scoped marker class names here — all styling lives in `sx`, so
 * nothing is added to the global stylesheet. Gradient/mask IDs are made
 * unique per instance with useId to avoid SVG id collisions.
 */
const CubeLoader = ({
  size = 40, // px; source is 128px (8em) square
  primaryColor, // first rotor — defaults to DotSpinner's violet
  accentColor, // masked second rotor — defaults to DotSpinner's cyan
}) => {
  const uid = useId().replace(/:/g, "");
  const gradId = `uiverse-lionfish-grad-${uid}`;
  const maskId = `uiverse-lionfish-mask-${uid}`;

  const { color1, color2 } = useLoaderColors();
  const resolvedPrimary = primaryColor ?? color1;
  const resolvedAccent = accentColor ?? color2;

  return (
    <Box
      component="svg"
      viewBox="0 0 128 128"
      width={size}
      height={size}
      role="progressbar"
      aria-label="Loading"
      className="uiverse-lionfish-svg"
      sx={{
        display: "block",
        width: size,
        height: size,
      }}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#000" />
          <stop offset="100%" stopColor="#fff" />
        </linearGradient>
        <mask id={maskId}>
          <rect
            x={0}
            y={0}
            width={128}
            height={128}
            fill={`url(#${gradId})`}
          />
        </mask>
      </defs>

      <Rotor fill={resolvedPrimary} />
      <Rotor fill={resolvedAccent} mask={maskId} />
    </Box>
  );
};

export default CubeLoader;
