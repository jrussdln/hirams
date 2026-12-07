import React, { useState, useEffect } from "react";
import { Box, keyframes, Typography } from "@mui/material";
import { useLoaderColors, LOADER_PRESETS } from "./hooks";
import {
  WifiLoader,
  CubeLoader,
  DotLoader,
  SearchingLoader,
  RippleLoader,
  SpinnerLoader,
  ThreeDCubeLoader,
} from "./spinners";

// ─────────────────────────────────────────────────────────────────
// DEFAULT SPINNER FLAG
// "cubes" → Uiverse rotating-square loader (default)
// "search" → Uiverse searching loader (bars + magnifier)
// "ripple" → Uiverse expanding ripple rings
// "material" → Uiverse Material v3 spinner
// "cube3d" → Uiverse rotating 3D cube
// "wifi"  → Uiverse wifi rings | "dot" → circular balls | "box" → square boxes
// Any caller can override it per-instance with the `spinner` prop.
// ─────────────────────────────────────────────────────────────────
const defaultSpinner = "cubes";

// ── Label keyframes ──────────────────────────────────────────────
const fadeInUp = keyframes`
  0% { opacity: 0; transform: translateY(9px); }
  18% { opacity: 1; transform: translateY(0); }
  80% { opacity: 1; transform: translateY(0); }
  100% { opacity: 0; transform: translateY(-8px); }
`;

const shimmer = keyframes`
  0% { background-position: -200% center; }
  100% { background-position: 200% center; }
`;

const MESSAGES = [
  "Please wait…",
  // "Hang tight!",
  // "Almost there…",
  // "On the go…",
  // "Loading magic ✨",
  // "Just a moment…",
  "Fetching data…",
  // "Working on it…",
  // "Stay with us…",
  // "Nearly done…",
];

/**
 * Single spinner entry point. Pick a preset with `variant` ("default",
 * "sidebar", "modal", "page", …) or override any prop per instance.
 * Presets live in loaderPresets.js.
 */
const Loader = ({
  variant = "default",
  ...props
}) => {
  const preset = LOADER_PRESETS[variant] ?? LOADER_PRESETS.default;

  // Only explicit props override the preset; undefined keeps the preset value.
  const overrides = Object.fromEntries(
    Object.entries(props).filter(([, value]) => value !== undefined),
  );

  const {
    scale = 0.55, // multiplier for --size (1 = original CSS size; smaller = smaller loader)
    color1, // maps to --color-1 (defaults to theme violet)
    color2, // maps to --color-2 (defaults to theme cyan)
    message = false,
    messageCycle = true,
    messageInterval = 2200,
    loadingMessage = null,
    spinner = defaultSpinner, // "cubes" | "search" | "ripple" | "material" | "cube3d" | "wifi" | "dot" | "box"
  } = { ...preset, ...overrides };

  const themeColors = useLoaderColors();

  const resolvedColor1 = color1 ?? themeColors.color1;
  const resolvedColor2 = color2 ?? themeColors.color2;
  const isWifi = spinner === "wifi";
  const isCubes = spinner === "cubes";
  const isSearching = spinner === "search";
  const isRipple = spinner === "ripple";
  const isMaterial = spinner === "material";
  const isCube3D = spinner === "cube3d";
  const searchSize = 95 * scale;
  const rippleSize = 80 * scale;
  const materialSize = 48 * scale;
  const cube3dSize = 70.4 * scale;
  // Keep the wifi rings the same on-screen size as the dot/box loaders
  // (50 * scale px across): the wifi outer ring is 86/64 of its box.
  const wifiSize = Math.round((50 * scale * 64) / 86);
  // Landscape cube strip is a little wider than the round spinners.
  const cubesSize = 64 * scale;
  const isBox = spinner === "box";

  // Shimmer gradient uses the same two colors driving the balls
  const shimmerFrom = resolvedColor1;
  const shimmerAccent = resolvedColor2;

  const [msgIndex, setMsgIndex] = useState(0);
  const [msgKey, setMsgKey] = useState(0);

  useEffect(() => {
    if (!messageCycle || !message) return;
    const id = setInterval(() => {
      setMsgIndex((prev) => (prev + 1) % MESSAGES.length);
      setMsgKey((k) => k + 1);
    }, messageInterval);
    return () => clearInterval(id);
  }, [messageCycle, message, messageInterval]);

  return (
    <Box
      sx={{
        display: "inline-flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 1.5,
      }}
    >
      {/* Loader — rotating squares (default), search, ripple, material, cube3d, wifi, balls or squares */}
      {isCubes ? (
        <CubeLoader size={cubesSize} />
      ) : isSearching ? (
        <SearchingLoader size={searchSize} />
      ) : isRipple ? (
        <RippleLoader size={rippleSize} />
      ) : isMaterial ? (
        <SpinnerLoader size={materialSize} />
      ) : isCube3D ? (
        <ThreeDCubeLoader size={cube3dSize} />
      ) : isWifi ? (
        <WifiLoader
          size={wifiSize}
          frontColor={resolvedColor1}
          backColor={resolvedColor2}
        />
      ) : (
        <DotLoader
          scale={scale}
          color1={resolvedColor1}
          color2={resolvedColor2}
          shape={isBox ? "box" : "dot"}
        />
      )}

      {/* Label — shimmer-gradient message, cycles through MESSAGES */}
      {message && (
        <Box
          sx={{
            width: "100%",
            maxWidth: 220,
            textAlign: "center",
            overflow: "visible",
          }}
        >
          <Typography
            key={msgKey}
            variant="caption"
            sx={{
              display: "block",
              fontSize: "0.7rem",
              fontWeight: 600,
              letterSpacing: "0.07em",
              textTransform: "uppercase",
              background: `linear-gradient(90deg, ${shimmerFrom} 0%, ${shimmerAccent} 50%, ${shimmerFrom} 100%)`,
              backgroundSize: "200% auto",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
              animation: messageCycle
                ? `${fadeInUp} ${messageInterval}ms ease forwards, ${shimmer} 2.4s linear infinite`
                : `${shimmer} 2.4s linear infinite`,
              whiteSpace: "pre-wrap",
              wordBreak: "break-word",
              overflowWrap: "break-word",
              lineHeight: 1.6,
              width: "100%",
            }}
          >
            {loadingMessage ?? MESSAGES[msgIndex]}
          </Typography>
        </Box>
      )}
    </Box>
  );
};

export default Loader;
