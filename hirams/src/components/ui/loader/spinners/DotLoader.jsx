// Ported 1:1 from the original DotSpinner `.loader` CSS.

import React from "react";
import { Box, keyframes } from "@mui/material";
import { useLoaderColors } from "../hooks";

// ─────────────────────────────────────────────────────────────────
// KEYFRAMES
// ─────────────────────────────────────────────────────────────────
const rotate = keyframes`
  0% { transform: rotate(0deg) scale(0.8); }
  50% { transform: rotate(360deg) scale(1.2); }
  100% { transform: rotate(720deg) scale(0.8); }
`;

const ball1 = keyframes`
  0% { box-shadow: calc(30 * var(--size)) 0 0 var(--color-2); }
  50% {
    box-shadow: 0 0 0 var(--color-2);
    margin-bottom: 0;
    transform: translate(calc(15 * var(--size)), calc(15 * var(--size)));
  }
  100% {
    box-shadow: calc(30 * var(--size)) 0 0 var(--color-2);
    margin-bottom: calc(10 * var(--size));
  }
`;

const ball2 = keyframes`
  0% { box-shadow: calc(30 * var(--size)) 0 0 var(--color-1); }
  50% {
    box-shadow: 0 0 0 var(--color-1);
    margin-top: calc(-20 * var(--size));
    transform: translate(calc(15 * var(--size)), calc(15 * var(--size)));
  }
  100% { box-shadow: calc(30 * var(--size)) 0 0 var(--color-1); margin-top: 0; }
`;

// The box variant uses the exact same motion as the ball variant
// (rotate / box1 / box2 in the source CSS == rotate / ball1 / ball2 here).
// Only the shape differs: squares instead of circles, handled via `borderRadius`.
const box1 = ball1;
const box2 = ball2;

/**
 * Two-ball loader that orbits while swapping colors.
 *
 * @param {number} scale  multiplier for --size (1 = original CSS size)
 * @param {string} color1 maps to --color-1 (defaults to theme violet)
 * @param {string} color2 maps to --color-2 (defaults to theme cyan)
 * @param {"dot"|"box"} shape  circles ("dot") or squares ("box")
 */
const DotLoader = ({
  scale = 0.55,
  color1,
  color2,
  shape = "dot",
}) => {
  const themeColors = useLoaderColors();

  const resolvedColor1 = color1 ?? themeColors.color1;
  const resolvedColor2 = color2 ?? themeColors.color2;
  const isBox = shape === "box";
  const spin1 = isBox ? box1 : ball1;
  const spin2 = isBox ? box2 : ball2;

  return (
    <Box
      sx={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Box
        style={{
          "--color-1": resolvedColor1,
          "--color-2": resolvedColor2,
          "--size": `${scale}px`,
        }}
        sx={{
          animation: `${rotate} 1s infinite`,
          height: "calc(50 * var(--size))",
          width: "calc(50 * var(--size))",
          position: "relative",
          "&::before, &::after": {
            content: '""',
            display: "block",
            borderRadius: isBox ? "0" : "50%",
            height: "calc(20 * var(--size))",
            width: "calc(20 * var(--size))",
          },
          "&::before": {
            animation: `${spin1} 1s infinite`,
            backgroundColor: "var(--color-1)",
            boxShadow: "calc(30 * var(--size)) 0 0 var(--color-2)",
            marginBottom: "calc(10 * var(--size))",
          },
          "&::after": {
            animation: `${spin2} 1s infinite`,
            backgroundColor: "var(--color-2)",
            boxShadow: "calc(30 * var(--size)) 0 0 var(--color-1)",
          },
        }}
      />
    </Box>
  );
};

export default DotLoader;
