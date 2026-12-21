import React, { useEffect, useRef } from "react";
import { Box, Paper, Typography, useTheme } from "@mui/material";
import getThemeColors from "../../../utils/style/getThemeColors";

// ── Component-specific color map: ONLY tokens this component uses ──
const useColors = (c) => ({
  pageBg: c.system.shellBg,
  paperBg: c.slate.innerBg,
  textPrimary: c.gray.textPrimary,
  textSecondary: c.gray.textSecondary,
  hairline: c.slate.divider,
  accent: c.navy.authAccent,
  cardShadow: c.shadow.strong,
  glassBorder: c.decor.cardBorder,
});

/**
 * HalftoneSquaresCanvas
 * Renders a clean, professional static Image 1 style halftone squares background
 * with a subtle breathing gradient glow and smooth size expansion on mouse hover.
 * No distorted waves or misplaced offsets.
 */
function HalftoneSquaresCanvas() {
  const canvasRef = useRef(null);
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId;
    let width = canvas.parentElement?.clientWidth || window.innerWidth;
    let height = canvas.parentElement?.clientHeight || window.innerHeight;

    // Mouse tracking for interactive shine on hover
    const mouse = { x: -1000, y: -1000, targetX: -1000, targetY: -1000, active: false };

    const handleMouseMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      mouse.targetX = e.clientX - rect.left;
      mouse.targetY = e.clientY - rect.top;
      mouse.active = true;
    };

    const handleMouseLeave = () => {
      mouse.targetX = -1000;
      mouse.targetY = -1000;
      mouse.active = false;
    };

    window.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseleave", handleMouseLeave);

    const updateSize = () => {
      if (!canvas || !canvas.parentElement) return;
      width = canvas.parentElement.clientWidth || window.innerWidth;
      height = canvas.parentElement.clientHeight || window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    updateSize();
    window.addEventListener("resize", updateSize);

    let startTime = performance.now();

    const render = (currentTime) => {
      const elapsed = (currentTime - startTime) * 0.00025; // extremely slow, premium breathing speed

      // Smooth lerp mouse position
      mouse.x += (mouse.targetX - mouse.x) * 0.12;
      mouse.y += (mouse.targetY - mouse.y) * 0.12;

      ctx.clearRect(0, 0, width, height);

      // Soft ambient background blue glow that slowly shifts
      const glowX = width * (0.5 + Math.sin(elapsed * 1.5) * 0.1);
      const glowY = height * (0.5 + Math.cos(elapsed * 1.2) * 0.1);
      const grad = ctx.createRadialGradient(glowX, glowY, 0, glowX, glowY, width * 0.75);
      grad.addColorStop(0, isDark ? "rgba(37, 99, 235, 0.12)" : "rgba(37, 99, 235, 0.06)");
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      const spacing = 16;
      const cols = Math.floor(width / spacing) + 2;
      const rows = Math.floor(height / spacing) + 2;

      const baseColorR = isDark ? 147 : 37;
      const baseColorG = isDark ? 197 : 99;
      const baseColorB = isDark ? 253 : 235;
      const fixedAlpha = isDark ? 0.12 : 0.08;

      ctx.fillStyle = `rgba(${baseColorR}, ${baseColorG}, ${baseColorB}, ${fixedAlpha})`;

      // Clean, symmetrical gradient fade matching Image 1
      for (let r = 0; r < rows; r++) {
        const yBase = r * spacing;
        for (let c = 0; c < cols; c++) {
          const xBase = c * spacing;
          
          const nx = xBase / width;
          const ny = yBase / height;
          
          // Clean radial/diagonal vignette like reference Image 1 (fading smoothly toward edges)
          const distX = nx - 0.5;
          const distY = ny - 0.5;
          const centerDist = Math.sqrt(distX * distX + distY * distY);
          const vignette = Math.max(0, 1 - centerDist * 1.4);

          // Subtle organic modulation
          const modulation = 0.7 + 0.3 * Math.sin(nx * Math.PI * 4 + elapsed * 1.5) * Math.cos(ny * Math.PI * 3 - elapsed * 1.2);
          const intensity = vignette * modulation;

          if (intensity > 0.05) {
            let maxSize = spacing * 0.6;
            let size = maxSize * Math.pow(intensity, 1.1);

            // Calculate distance to mouse cursor for size-only shine effect
            const dx = xBase - mouse.x;
            const dy = yBase - mouse.y;
            const distToMouse = Math.sqrt(dx * dx + dy * dy);
            const shineRadius = 150;

            if (distToMouse < shineRadius && mouse.active) {
              const factor = 1 - distToMouse / shineRadius;
              size *= (1 + factor * 0.6); // size expansion only, color never changes
            }

            if (size > 0.6) {
              const drawX = xBase - size / 2;
              const drawY = yBase - size / 2;
              ctx.fillRect(drawX, drawY, size, size);
            }
          }
        }
      }

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", updateSize);
      window.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [isDark]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: 0,
        opacity: 0.6,
      }}
    />
  );
}

const AuthLayout = ({
  title,
  children,
  width = 420,
  maxWidth = "100%",
}) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const base = React.useMemo(() => getThemeColors(isDark), [isDark]);
  const colors = React.useMemo(() => useColors(base), [base]);

  return (
    <Box
      sx={{
        minHeight: "100dvh",
        display: "flex",
        justifyContent: "center",
        alignItems: { xs: "flex-start", sm: "center" },
        bgcolor: colors.pageBg,
        position: "relative",
        overflow: "hidden",
        p: { xs: 0, sm: 3 },
      }}
    >
      {/* ── Professional Image 1 Halftone Squares Background ──────── */}
      <HalftoneSquaresCanvas />

      <Paper
        elevation={0}
        sx={{
          width: { xs: "100%", sm: width },
          maxWidth: { xs: "100%", sm: maxWidth },
          borderRadius: { xs: 0, sm: 4 },
          textAlign: "left",
          overflow: "hidden",
          position: "relative",
          zIndex: 1,
          bgcolor: isDark ? "rgba(15, 23, 42, 0.85)" : "rgba(255, 255, 255, 0.9)",
          backdropFilter: "blur(24px)",
          WebkitBackdropFilter: "blur(24px)",
          minHeight: { xs: "100dvh", sm: "unset" },
          border: { xs: "none", sm: `1px solid ${isDark ? "rgba(96, 165, 250, 0.25)" : colors.glassBorder}` },
          boxShadow: {
            xs: "none",
            sm: isDark
              ? "0 10px 30px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(96, 165, 250, 0.15) inset"
              : `0 10px 30px rgba(0, 0, 0, 0.06), 0 0 0 1px ${colors.hairline} inset`,
          },
          pb: { xs: "env(safe-area-inset-bottom)", sm: 0 },
          display: "flex",
          flexDirection: "column",
        }}
      >
        <Box
          sx={{
            p: { xs: 3, sm: 4.5 },
            pt: { xs: 4, sm: 5.5 },
            flex: 1,
            display: "flex",
            flexDirection: "column",
          }}
        >
          <Box sx={{ mb: 3 }}>
            <Typography
              variant="h5"
              sx={{
                fontWeight: 800,
                color: colors.textPrimary,
                fontSize: { xs: "1.25rem", sm: "1.45rem" },
                letterSpacing: "-0.01em",
                lineHeight: 1.25,
              }}
            >
              {title}
            </Typography>
            <Box
              sx={{
                mt: 1.2,
                width: 42,
                height: 4,
                borderRadius: 2,
                bgcolor: colors.accent,
                boxShadow: `0 0 12px ${colors.accent}`,
              }}
            />
          </Box>

          <Box sx={{ flex: 1, display: "flex", flexDirection: "column" }}>
            {children}
          </Box>

          <Box
            sx={{
              mt: 3.5,
              pt: 2,
              textAlign: "center",
              borderTop: `1px solid ${colors.hairline}`,
            }}
          >
            <Typography
              variant="caption"
              sx={{ display: "block", color: colors.textSecondary, fontWeight: 500 }}
            >
              &copy; {new Date().getFullYear()} HiRAMS Inc. All rights reserved.
            </Typography>
          </Box>
        </Box>
      </Paper>
    </Box>
  );
};

export default AuthLayout;