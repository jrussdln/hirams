// From Uiverse.io by vinodjangid07 - https://uiverse.io/vinodjangid07/heavy-cheetah-84
// MIT License, Copyright (c) vinodjangid07 (Vinod Jangid)

import React from "react";
import { Box, keyframes } from "@mui/material";
import { useLoaderColors } from "../hooks";

// ─────────────────────────────────────────────────────────────────
// KEYFRAMES — ported 1:1 from the Uiverse "searching loader" CSS.
// ─────────────────────────────────────────────────────────────────
const barShift = keyframes`
  0% {
    background-position: left;
  }
  100% {
    background-position: right;
  }
`;

const searchMove = keyframes`
  0% {
    transform: translateX(0%) rotate(70deg);
  }

  100% {
    transform: translateX(100px) rotate(10deg);
  }
`;

const barSx = (from, to) => ({
  display: "block",
  width: "100%",
  height: "8px",
  background: `linear-gradient(to right, ${from}, ${to}, ${from})`,
  backgroundSize: "200% 100%",
  borderRadius: "10px",
  animation: `${barShift} ease-in-out 3s infinite alternate-reverse`,
});

/**
 * Searching loader — shimmering bars with a magnifying glass sweeping over
 * them.
 *
 * Source class names are only used as scoped markers (`uiverse-search-*`);
 * all styling is applied through `sx`, so nothing reaches the global sheet.
 */
const SearchingLoader = ({ size = 130, color1, color2 }) => {
  const themeColors = useLoaderColors();
  const resolved1 = color1 ?? themeColors.color1;
  const resolved2 = color2 ?? themeColors.color2;
  const ratio = size / 130;

  return (
    <Box
      role="progressbar"
      aria-label="Searching"
      className="uiverse-search-loader"
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size * 0.95,
        overflow: "visible",
      }}
    >
      <Box
        className="uiverse-search-mini-container"
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
          width: "130px",
          height: "fit-content",
          transform: `scale(${ratio})`,
          transformOrigin: "center center",
          backgroundPosition: "left",
        }}
      >
        <Box
          className="uiverse-search-bar-container"
          sx={{
            width: "100%",
            height: "fit-content",
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            justifyContent: "center",
            gap: "10px",
            backgroundPosition: "left",
          }}
        >
          <Box
            component="span"
            className="uiverse-search-bar"
            sx={barSx(resolved1, resolved2)}
          />
          <Box
            component="span"
            className="uiverse-search-bar uiverse-search-bar2"
            sx={{ ...barSx(resolved1, resolved2), width: "50%" }}
          />
        </Box>

        <Box
          component="svg"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 101 114"
          className="uiverse-search-icon"
          sx={{
            position: "absolute",
            left: "-25px",
            marginTop: "18px",
            zIndex: 2,
            width: "70%",
            animation: `${searchMove} ease-in-out 3s infinite alternate-reverse`,
            "& circle, & line": {
              stroke: resolved1,
            },
            "& circle": {
              fill: themeColors.base.violet.bg,
            },
          }}
        >
          <circle
            strokeWidth="7"
            stroke={resolved1}
            transform="rotate(36.0692 46.1726 46.1727)"
            r="29.5497"
            cy="46.1727"
            cx="46.1726"
          />
          <line
            strokeWidth="7"
            stroke={resolved1}
            y2="111.784"
            x2="97.7088"
            y1="67.7837"
            x1="61.7089"
          />
        </Box>
      </Box>
    </Box>
  );
};

export default SearchingLoader;
