import React, { useEffect, useRef } from "react";

/**
 * HalftoneWaveBackground
 * 
 * A high-performance, zero-dependency React component that renders an animated,
 * high-DPI responsive 3D halftone wave ribbon effect on an HTML5 Canvas.
 * 
 * Features:
 * - Pure HTML5 Canvas 2D context using a single path/fill batch call per frame.
 * - Dual flowing sine wave ribbons with variable thickness and smooth edge tapering.
 * - Subtle vertical undulation and smooth drift animation.
 * - Respects `prefers-reduced-motion`.
 * - SSR-safe for Next.js / Vite.
 */
export default function HalftoneWaveBackground({
  dotColor = "#1f4fe0",
  background = "#ffffff",
  spacing = 8,
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId;
    let width = window.innerWidth;
    let height = window.innerHeight;

    // Check for prefers-reduced-motion
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let prefersReducedMotion = mediaQuery.matches;
    const handleMotionChange = (e) => {
      prefersReducedMotion = e.matches;
    };
    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener("change", handleMotionChange);
    } else {
      mediaQuery.addListener(handleMotionChange);
    }

    // Handle high-DPI screens (cap at 2 for performance)
    const updateSize = () => {
      if (!canvas) return;
      width = window.innerWidth;
      height = window.innerHeight;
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
      const elapsed = (currentTime - startTime) * 0.001; // seconds
      const time = prefersReducedMotion ? 0 : elapsed;

      // Clear canvas
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, width, height);

      // Grid generation setup
      const cols = Math.floor(width / spacing) + 2;
      const rows = Math.floor(height / spacing) + 2;

      ctx.fillStyle = dotColor;
      ctx.beginPath();

      for (let r = 0; r < rows; r++) {
        const yBase = r * spacing;
        for (let c = 0; c < cols; c++) {
          const xBase = c * spacing;

          // Normalized coordinates (0 to 1)
          const nx = xBase / width;

          // -----------------------------------------------------------------
          // Ribbon 1: ~38% screen height
          // -----------------------------------------------------------------
          const ribbon1CenterY = height * 0.38;
          const ribbon1Thickness =
            (height * 0.14) +
            Math.sin(nx * Math.PI * 2 + time * 0.6) * (height * 0.05) +
            Math.cos(nx * Math.PI * 4 - time * 0.4) * (height * 0.03);

          const ribbon1WaveY =
            ribbon1CenterY +
            Math.sin(nx * Math.PI * 2.5 + time * 0.5) * (height * 0.08) +
            Math.cos(nx * Math.PI * 1.5 - time * 0.3) * (height * 0.04);

          const dist1 = Math.abs(yBase - ribbon1WaveY);
          const influence1 = Math.max(0, 1 - dist1 / Math.max(20, ribbon1Thickness));

          // -----------------------------------------------------------------
          // Ribbon 2: ~66% screen height
          // -----------------------------------------------------------------
          const ribbon2CenterY = height * 0.66;
          const ribbon2Thickness =
            (height * 0.16) +
            Math.cos(nx * Math.PI * 2 - time * 0.5) * (height * 0.06) +
            Math.sin(nx * Math.PI * 3 + time * 0.4) * (height * 0.03);

          const ribbon2WaveY =
            ribbon2CenterY +
            Math.cos(nx * Math.PI * 2.2 - time * 0.4) * (height * 0.09) +
            Math.sin(nx * Math.PI * 1.8 + time * 0.3) * (height * 0.04);

          const dist2 = Math.abs(yBase - ribbon2WaveY);
          const influence2 = Math.max(0, 1 - dist2 / Math.max(20, ribbon2Thickness));

          // Combine influences
          const totalInfluence = Math.max(influence1, influence2);

          if (totalInfluence > 0) {
            // Subtle vertical undulation across the surface
            const undulation = Math.sin(nx * 15 + r * 0.5 + time * 1.5) * 1.5;
            const drawX = xBase;
            const drawY = yBase + undulation;

            // Dot sizing and alpha fading towards edges
            const maxRadius = spacing * 0.42;
            const radius = maxRadius * Math.pow(totalInfluence, 1.2);

            if (radius > 0.6) {
              ctx.moveTo(drawX + radius, drawY);
              ctx.arc(drawX, drawY, radius, 0, Math.PI * 2);
            }
          }
        }
      }

      ctx.fill();
      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", updateSize);
      if (mediaQuery.removeEventListener) {
        mediaQuery.removeEventListener("change", handleMotionChange);
      } else {
        mediaQuery.removeListener(handleMotionChange);
      }
    };
  }, [dotColor, background, spacing]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 0,
        pointerEvents: "none",
        display: "block",
      }}
    />
  );
}
