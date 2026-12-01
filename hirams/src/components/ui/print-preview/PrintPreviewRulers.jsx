import React, { useRef, useState } from "react";
import { Box, useTheme } from "@mui/material";
import getThemeColors from "../../../utils/style/getThemeColors.js";

const MM_TO_PX = 96 / 25.4;
const RULER_THICKNESS = 14; // px, outside the paper edge
const LABEL_STEP_MM = 10;
const MIN_GUIDE_GAP_MM = 5;

/**
 * Horizontal + vertical measuring rulers pinned to the top and left edges of
 * the printed page. Rendered inside the visible Print Preview page only, so
 * they are never part of the actual print / PDF / copied image.
 *
 * The blue guides are draggable: their initial positions come from config,
 * but the user can slide them up/down in the preview to fine-tune the band.
 */
export default function PrintPreviewRulers({
  widthPx,
  heightPx,
  widthMm,
  heightMm,
  guidesMm = [],
  onGuidesChange,
  verticalGuidesMm = [],
  onVerticalGuidesChange,
  onDragStart,
  onGuideHover,
  hideGuideLines = false,
  scale = 1,
  // Guide indexes from here on are drawn green (per-row client-info guides).
  greenFromIndex = Infinity,
  // Bottom/footer guides are only shown on the final page.
  botFromIndex = Infinity,
  showBotGuides = true,
  // Extra green guides (used by the cheque preview: 3 horizontal rows,
  // 2 vertical columns).
  extraHorizontalGuidesMm = [],
  onExtraHorizontalChange,
  extraVerticalGuidesMm = [],
  onExtraVerticalChange,
}) {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const colors = getThemeColors(isDark);

  const minor = isDark ? "#475569" : "#cbd5e1";
  const major = isDark ? "#94a3b8" : "#64748b";
  const label = isDark ? "#94a3b8" : "#64748b";
  const bg = colors.slate.innerBg;
  const border = colors.slate.border;

  const minorPx = MM_TO_PX;
  const majorPx = LABEL_STEP_MM * MM_TO_PX;
  const hLabels = Math.floor(widthMm / LABEL_STEP_MM);
  const vLabels = Math.floor(heightMm / LABEL_STEP_MM);

  const dragRef = useRef(null);
  // Guides stay hidden until the user hovers or drags one.
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const [draggedIndex, setDraggedIndex] = useState(null);

  const verticalDragRef = useRef(null);
  const [hoveredVerticalIndex, setHoveredVerticalIndex] = useState(null);
  const [draggedVerticalIndex, setDraggedVerticalIndex] = useState(null);

  const startVerticalDrag = (event, index) => {
    if (!onVerticalGuidesChange) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    verticalDragRef.current = {
      index,
      startX: event.clientX,
      startMm: verticalGuidesMm[index],
    };
    onDragStart?.();
    onGuideHover?.(guidesMm.length + index);
    setDraggedVerticalIndex(index);
  };

  const moveVerticalDrag = (event) => {
    const drag = verticalDragRef.current;
    if (!drag) return;
    event.stopPropagation();
    const deltaMm = (event.clientX - drag.startX) / (MM_TO_PX * scale);
    const nextMm = Math.max(
      0,
      Math.min(widthMm, Math.round((drag.startMm + deltaMm) * 100) / 100),
    );
    if (nextMm === verticalGuidesMm[drag.index]) return;
    const next = [...verticalGuidesMm];
    next[drag.index] = nextMm;
    onVerticalGuidesChange(next);
  };

  const endVerticalDrag = (event) => {
    if (!verticalDragRef.current) return;
    event.stopPropagation();
    verticalDragRef.current = null;
    setDraggedVerticalIndex(null);
    try {
      event.currentTarget.releasePointerCapture?.(event.pointerId);
    } catch {
      // pointer capture may already be gone — nothing to release
    }
  };

  const extraHDragRef = useRef(null);
  const extraVDragRef = useRef(null);
  const [hoveredExtraH, setHoveredExtraH] = useState(null);
  const [hoveredExtraV, setHoveredExtraV] = useState(null);
  const [draggedExtraH, setDraggedExtraH] = useState(null);
  const [draggedExtraV, setDraggedExtraV] = useState(null);

  const startExtraHDrag = (event, index) => {
    if (!onExtraHorizontalChange) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    extraHDragRef.current = {
      index,
      startY: event.clientY,
      startMm: extraHorizontalGuidesMm[index],
    };
    onDragStart?.();
    setDraggedExtraH(index);
  };

  const moveExtraHDrag = (event) => {
    const drag = extraHDragRef.current;
    if (!drag) return;
    event.stopPropagation();
    const deltaMm = (event.clientY - drag.startY) / (MM_TO_PX * scale);
    const nextMm = Math.max(
      0,
      Math.min(heightMm, Math.round((drag.startMm + deltaMm) * 100) / 100),
    );
    if (nextMm === extraHorizontalGuidesMm[drag.index]) return;
    const next = [...extraHorizontalGuidesMm];
    next[drag.index] = nextMm;
    onExtraHorizontalChange(next);
  };

  const endExtraHDrag = (event) => {
    if (!extraHDragRef.current) return;
    event.stopPropagation();
    extraHDragRef.current = null;
    setDraggedExtraH(null);
    try {
      event.currentTarget.releasePointerCapture?.(event.pointerId);
    } catch {
      // pointer capture may already be gone
    }
  };

  const startExtraVDrag = (event, index) => {
    if (!onExtraVerticalChange) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    extraVDragRef.current = {
      index,
      startX: event.clientX,
      startMm: extraVerticalGuidesMm[index],
    };
    onDragStart?.();
    setDraggedExtraV(index);
  };

  const moveExtraVDrag = (event) => {
    const drag = extraVDragRef.current;
    if (!drag) return;
    event.stopPropagation();
    const deltaMm = (event.clientX - drag.startX) / (MM_TO_PX * scale);
    const nextMm = Math.max(
      0,
      Math.min(widthMm, Math.round((drag.startMm + deltaMm) * 100) / 100),
    );
    if (nextMm === extraVerticalGuidesMm[drag.index]) return;
    const next = [...extraVerticalGuidesMm];
    next[drag.index] = nextMm;
    onExtraVerticalChange(next);
  };

  const endExtraVDrag = (event) => {
    if (!extraVDragRef.current) return;
    event.stopPropagation();
    extraVDragRef.current = null;
    setDraggedExtraV(null);
    try {
      event.currentTarget.releasePointerCapture?.(event.pointerId);
    } catch {
      // pointer capture may already be gone
    }
  };

  const startDrag = (event, index) => {
    if (!onGuidesChange) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    dragRef.current = {
      index,
      startY: event.clientY,
      startMm: guidesMm[index],
    };
    onDragStart?.();
    onGuideHover?.(index);
    setDraggedIndex(index);
  };

  const moveDrag = (event) => {
    const drag = dragRef.current;
    if (!drag) return;
    event.stopPropagation();

    // The page is scaled with a CSS transform, so screen pixels → mm must
    // account for the current zoom level.
    const deltaMm = (event.clientY - drag.startY) / (MM_TO_PX * scale);
    // Only the first two guides form the ordered pagination band. Any extra
    // guides (e.g. the client-info anchor) move independently across the page.
    const isBandGuide = drag.index < 2;
    const lower =
      isBandGuide && drag.index > 0
        ? guidesMm[drag.index - 1] + MIN_GUIDE_GAP_MM
        : 0;
    const upper =
      isBandGuide && drag.index < 1
        ? guidesMm[drag.index + 1] - MIN_GUIDE_GAP_MM
        : heightMm;
    const nextMm = Math.max(
      lower,
      Math.min(upper, drag.startMm + deltaMm),
    );
    const rounded = Math.round(nextMm * 100) / 100;
    if (rounded === guidesMm[drag.index]) return;

    const next = [...guidesMm];
    next[drag.index] = rounded;
    onGuidesChange(next);
  };

  const endDrag = (event) => {
    if (!dragRef.current) return;
    event.stopPropagation();
    dragRef.current = null;
    setDraggedIndex(null);
    try {
      event.currentTarget.releasePointerCapture?.(event.pointerId);
    } catch {
      // pointer capture may already be gone — nothing to release
    }
  };

  return (
    <Box aria-hidden="true" sx={{ pointerEvents: "none" }}>
      {/* HORIZONTAL — sits just above the paper */}
      <Box
        sx={{
          position: "absolute",
          left: 0,
          top: -RULER_THICKNESS,
          width: widthPx,
          height: RULER_THICKNESS,
          bgcolor: bg,
          borderBottom: `1px solid ${border}`,
          backgroundImage: `repeating-linear-gradient(to right, ${minor} 0 1px, transparent 1px ${minorPx}px), repeating-linear-gradient(to right, ${major} 0 1px, transparent 1px ${majorPx}px)`,
          backgroundSize: `100% 5px, 100% 9px`,
          backgroundPosition: "bottom left, bottom left",
          backgroundRepeat: "no-repeat",
        }}
      >
        {Array.from({ length: hLabels + 1 }, (_, i) => (
          <Box
            key={i}
            sx={{
              position: "absolute",
              left: i * majorPx + 2,
              top: 0,
              fontSize: 8,
              lineHeight: 1.2,
              color: label,
            }}
          >
            {i * LABEL_STEP_MM}
          </Box>
        ))}
      </Box>

      {/* VERTICAL — sits just left of the paper */}
      <Box
        sx={{
          position: "absolute",
          top: 0,
          left: -RULER_THICKNESS,
          width: RULER_THICKNESS,
          height: heightPx,
          bgcolor: bg,
          borderRight: `1px solid ${border}`,
          backgroundImage: `repeating-linear-gradient(to bottom, ${minor} 0 1px, transparent 1px ${minorPx}px), repeating-linear-gradient(to bottom, ${major} 0 1px, transparent 1px ${majorPx}px)`,
          backgroundSize: `5px 100%, 9px 100%`,
          backgroundPosition: "left top, left top",
          backgroundRepeat: "no-repeat",
        }}
      >
        {Array.from({ length: vLabels + 1 }, (_, i) => (
          <Box
            key={i}
            sx={{
              position: "absolute",
              top: i * majorPx + 1,
              left: 1,
              fontSize: 8,
              lineHeight: 1,
              color: label,
            }}
          >
            {i * LABEL_STEP_MM}
          </Box>
        ))}
      </Box>

      {/* HORIZONTAL GUIDES — draggable up/down; start at the configured mm */}
      {!hideGuideLines &&
        guidesMm.map((mm, index) => {
        // Bottom guides only appear on the final page (also page 1 when
        // there is only one page).
        if (index >= botFromIndex && !showBotGuides) return null;
        const guideColor = index >= greenFromIndex ? "#16a34a" : "#2563eb";
        return (
        <Box
          key={index}
          sx={{
            position: "absolute",
            top: mm * MM_TO_PX,
            left: 0,
            width: widthPx,
            borderTop: `1px dashed ${guideColor}`,
            zIndex: 3,
          }}
        >
          <Box
            sx={{
              position: "absolute",
              left: 2,
              top: -13,
              px: 0.5,
              bgcolor: bg,
              fontSize: 8,
              lineHeight: 1.3,
              color: guideColor,
              opacity:
                hoveredIndex === index || draggedIndex === index ? 1 : 0,
              transition: "opacity 0.12s ease",
            }}
          >
            {mm.toFixed(2)} mm
          </Box>

          {/* Grab zone (the visible line itself is only 1px tall) */}
          <Box
            title="Drag to adjust guide"
            onPointerDown={(event) => startDrag(event, index)}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onPointerEnter={() => {
              setHoveredIndex(index);
              onGuideHover?.(index);
            }}
            onPointerLeave={() => {
              setHoveredIndex(null);
              onGuideHover?.(null);
            }}
            onMouseDown={(event) => event.stopPropagation()}
            onTouchStart={(event) => event.stopPropagation()}
            sx={{
              position: "absolute",
              left: 0,
              top: -4,
              width: widthPx,
              height: 9,
              cursor: "ns-resize",
              pointerEvents: "auto",
              zIndex: 1,
            }}
          />
        </Box>
        );
      })}

      {/* EXTRA CHEQUE GUIDES — green, draggable row / column guides */}
      {!hideGuideLines &&
        extraHorizontalGuidesMm.map((mm, index) => (
          <Box
            key={`ch-${index}`}
            sx={{
              position: "absolute",
              top: mm * MM_TO_PX,
              left: 0,
              width: widthPx,
              borderTop: "1px dashed #16a34a",
              zIndex: 3,
            }}
          >
            <Box
              sx={{
                position: "absolute",
                left: 2,
                top: -13,
                px: 0.5,
                bgcolor: bg,
                fontSize: 8,
                lineHeight: 1.3,
                color: "#16a34a",
                opacity:
                  hoveredExtraH === index || draggedExtraH === index ? 1 : 0,
                transition: "opacity 0.12s ease",
              }}
            >
              {mm.toFixed(2)} mm
            </Box>
            <Box
              title="Drag to adjust cheque row guide"
              onPointerDown={(e) => startExtraHDrag(e, index)}
              onPointerMove={moveExtraHDrag}
              onPointerUp={endExtraHDrag}
              onPointerCancel={endExtraHDrag}
              onPointerEnter={() => setHoveredExtraH(index)}
              onPointerLeave={() => setHoveredExtraH(null)}
              onMouseDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              sx={{
                position: "absolute",
                left: 0,
                top: -4,
                width: widthPx,
                height: 9,
                cursor: "ns-resize",
                pointerEvents: "auto",
                zIndex: 1,
              }}
            />
          </Box>
        ))}

      {!hideGuideLines &&
        extraVerticalGuidesMm.map((mm, index) => (
          <Box
            key={`cv-${index}`}
            sx={{
              position: "absolute",
              left: mm * MM_TO_PX,
              top: 0,
              height: heightPx,
              borderLeft: "1px dashed #16a34a",
              zIndex: 3,
            }}
          >
            <Box
              sx={{
                position: "absolute",
                left: 2,
                top: 2,
                px: 0.5,
                bgcolor: bg,
                fontSize: 8,
                lineHeight: 1.3,
                color: "#16a34a",
                opacity:
                  hoveredExtraV === index || draggedExtraV === index ? 1 : 0,
                transition: "opacity 0.12s ease",
              }}
            >
              {mm.toFixed(2)} mm
            </Box>
            <Box
              title="Drag to adjust cheque column guide"
              onPointerDown={(e) => startExtraVDrag(e, index)}
              onPointerMove={moveExtraVDrag}
              onPointerUp={endExtraVDrag}
              onPointerCancel={endExtraVDrag}
              onPointerEnter={() => setHoveredExtraV(index)}
              onPointerLeave={() => setHoveredExtraV(null)}
              onMouseDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              sx={{
                position: "absolute",
                top: 0,
                left: -4,
                width: 9,
                height: heightPx,
                cursor: "ew-resize",
                pointerEvents: "auto",
                zIndex: 1,
              }}
            />
          </Box>
        ))}

      {/* VERTICAL GUIDES — draggable left/right */}
      {!hideGuideLines &&
        verticalGuidesMm.map((mm, index) => (
        <Box
          key={`v-${index}`}
          sx={{
            position: "absolute",
            left: mm * MM_TO_PX,
            top: 0,
            height: heightPx,
            borderLeft: "1px dashed #2563eb",
            zIndex: 3,
          }}
        >
          <Box
            sx={{
              position: "absolute",
              left: 2,
              top: 2,
              px: 0.5,
              bgcolor: bg,
              fontSize: 8,
              lineHeight: 1.3,
              color: "#2563eb",
              opacity:
                hoveredVerticalIndex === index ||
                draggedVerticalIndex === index
                  ? 1
                  : 0,
              transition: "opacity 0.12s ease",
            }}
          >
            {mm.toFixed(2)} mm
          </Box>

          <Box
            title="Drag to adjust vertical guide"
            onPointerDown={(event) => startVerticalDrag(event, index)}
            onPointerMove={moveVerticalDrag}
            onPointerUp={endVerticalDrag}
            onPointerCancel={endVerticalDrag}
            onPointerEnter={() => {
              setHoveredVerticalIndex(index);
              onGuideHover?.(guidesMm.length + index);
            }}
            onPointerLeave={() => {
              setHoveredVerticalIndex(null);
              onGuideHover?.(null);
            }}
            onMouseDown={(event) => event.stopPropagation()}
            onTouchStart={(event) => event.stopPropagation()}
            sx={{
              position: "absolute",
              top: 0,
              left: -4,
              width: 9,
              height: heightPx,
              cursor: "ew-resize",
              pointerEvents: "auto",
              zIndex: 1,
            }}
          />
        </Box>
      ))}
    </Box>
  );
}
