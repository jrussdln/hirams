// From Uiverse.io by Codecite - https://uiverse.io/Codecite/witty-falcon-85
// MIT License, Copyright (c) Codecite ( Codecite)

import React from "react";
import { Box, keyframes } from "@mui/material";
import { useLoaderColors } from "../hooks";

// ─────────────────────────────────────────────────────────────────
// KEYFRAMES — ported 1:1 from the Uiverse "ripple loader" CSS.
// ─────────────────────────────────────────────────────────────────
const ripple = keyframes`
  0% {
    top: 36px;
    left: 36px;
    width: 0;
    height: 0;
    opacity: 0;
  }

  4.9% {
    top: 36px;
    left: 36px;
    width: 0;
    height: 0;
    opacity: 0;
  }

  5% {
    top: 36px;
    left: 36px;
    width: 0;
    height: 0;
    opacity: 1;
  }

  100% {
    top: 0px;
    left: 0px;
    width: 72px;
    height: 72px;
    opacity: 0;
  }
`;

/**
 * Two expanding rings rippling out from the center.
 *
 * Source class names are only used as scoped markers (`uiverse-ripple-*`);
 * all styling is applied through `sx`.
 */
const RippleLoader = ({
  size = 80, // px
  color1,
  color2,
}) => {
  const themeColors = useLoaderColors();
  const resolved1 = color1 ?? themeColors.color1;
  const resolved2 = color2 ?? themeColors.color2;
  const ratio = size / 80;

  return (
    <Box
      role="progressbar"
      aria-label="Loading"
      className="uiverse-ripple-loader"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
        overflow: "visible",
      }}
    >
      <Box
        className="uiverse-ripple"
        sx={{
          position: "relative",
          width: "80px",
          height: "80px",
          transform: `scale(${ratio})`,
          transformOrigin: "center center",
        }}
      >
        {[0, 1].map((index) => (
          <Box
            key={index}
            className="uiverse-ripple-ring"
            sx={{
              position: "absolute",
              border: "4px solid",
              borderColor: index === 0 ? resolved1 : resolved2,
              opacity: 1,
              borderRadius: "50%",
              animation: `${ripple} 1s cubic-bezier(0, 0.2, 0.8, 1) infinite`,
              animationDelay: index === 1 ? "-0.5s" : undefined,
            }}
          />
        ))}
      </Box>
    </Box>
  );
};

export default RippleLoader;
