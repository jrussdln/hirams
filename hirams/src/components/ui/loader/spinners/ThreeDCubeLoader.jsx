// From Uiverse.io by bociKond - https://uiverse.io/bociKond/wise-bat-13
// MIT License, Copyright (c) https://10015.io, bociKond (Kaloyan Todorov)

import React from "react";
import { Box, keyframes } from "@mui/material";
import { useLoaderColors } from "../hooks";

// ─────────────────────────────────────────────────────────────────
// KEYFRAMES — ported 1:1 from the Uiverse 3D cube CSS.
// ─────────────────────────────────────────────────────────────────
const cubeSpin = keyframes`
  0% {
    transform: rotate(45deg) rotateX(-25deg) rotateY(25deg);
  }

  50% {
    transform: rotate(45deg) rotateX(-385deg) rotateY(25deg);
  }

  100% {
    transform: rotate(45deg) rotateX(-385deg) rotateY(385deg);
  }
`;

const FACES = [
  { transform: "translateZ(-35.2px) rotateY(180deg)" },
  { transform: "rotateY(-270deg) translateX(50%)", origin: "top right" },
  { transform: "rotateY(270deg) translateX(-50%)", origin: "center left" },
  { transform: "rotateX(90deg) translateY(-50%)", origin: "top center" },
  { transform: "rotateX(-90deg) translateY(50%)", origin: "bottom center" },
  { transform: "translateZ(35.2px)" },
];

/**
 * Rotating 3D cube made of six translucent faces.
 *
 * Source class names are only scoped markers (`uiverse-cube3d-*`); all
 * styling lives in `sx`. Colors follow the shared loader palette.
 */
const ThreeDCubeLoader = ({ size = 70.4, color, backgroundColor }) => {
  const themeColors = useLoaderColors();
  const resolvedColor = color ?? themeColors.color1;
  const resolvedBg = backgroundColor ?? themeColors.base.violet.bg;
  const ratio = size / 70.4;

  return (
    <Box
      role="progressbar"
      aria-label="Loading"
      className="uiverse-cube3d-loader"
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
        className="uiverse-cube3d-spinner"
        sx={{
          width: "70.4px",
          height: "70.4px",
          transform: `scale(${ratio})`,
          transformOrigin: "center center",
        }}
      >
        <Box
          className="uiverse-cube3d-faces"
          sx={{
            width: "70.4px",
            height: "70.4px",
            position: "relative",
            "--clr": resolvedColor,
            "--clr-alpha": resolvedBg,
            animation: `${cubeSpin} 1.6s infinite ease`,
            transformStyle: "preserve-3d",
          }}
        >
          {FACES.map((face, index) => (
            <Box
              key={index}
              className="uiverse-cube3d-face"
              sx={{
                backgroundColor: "var(--clr-alpha)",
                height: "100%",
                width: "100%",
                position: "absolute",
                border: "3.5px solid var(--clr)",
                transform: face.transform,
                ...(face.origin ? { transformOrigin: face.origin } : {}),
              }}
            />
          ))}
        </Box>
      </Box>
    </Box>
  );
};

export default ThreeDCubeLoader;
