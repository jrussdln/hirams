import React, { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { useTheme } from "@mui/material/styles";
import {
  Box,
  Typography,
} from "@mui/material";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import { getDesignTokens } from "../../../utils/style/theme.js";
import getThemeColors from "../../../utils/style/getThemeColors.js";
import { useReactToPrint } from "react-to-print";
import ChevronLeftOutlined from "@mui/icons-material/ChevronLeftOutlined";
import ChevronRightOutlined from "@mui/icons-material/ChevronRightOutlined";
import PrintPreviewRightPanel from "./PrintPreviewRightPanel.jsx";
import PrintPreviewRulers from "./PrintPreviewRulers.jsx";
import BaseButton from "../form/BaseButton.jsx";
import UndoOutlined from "@mui/icons-material/UndoOutlined";
import RedoOutlined from "@mui/icons-material/RedoOutlined";
import RestartAltOutlined from "@mui/icons-material/RestartAltOutlined";
import MiniBaseButton from "../form/MiniBaseButton.jsx";
import { EditableCell, PrintEditableContext } from "./EditableCell.jsx";
import ModalContainer from "../../layouts/modal/ModalContainer.jsx";
import ExportSpinnerContent from "../content/ExportSpinnerContent.jsx";
import {
  PRINT_PREVIEW_CONFIRM_STYLES,
  resolveConfirmStyle,
} from "../../../utils/style/sharedConfirmStyles.jsx";
import { toCanvas } from "html-to-image";
import { jsPDF } from "jspdf";
import { getFontEmbedCSS } from "../../../utils/print/getFontEmbedCSS.js";
import { FALLBACK_PRINT_LAYOUT } from "../../../constants/print-preview/defaultPrintLayout.js";
import { DEFAULT_CUSTOM_MARGINS } from "../../../constants/print-preview/customPrintMargins.js";

export { EditableCell };

const useColors = (c) => ({
  border: c.slate.border,
  innerBg: c.slate.outerBg,
  headerBg: c.slate.itemHeaderBgSolid,
});

export const PAPER_SIZES = {
  A4: { label: "A4", wMm: 210, hMm: 297, wPx: 794, hPx: 1123 },
  Letter: { label: "Letter (8.5×11)", wMm: 216, hMm: 279, wPx: 816, hPx: 1056 },
  Legal: { label: "Legal (8.5×14)", wMm: 216, hMm: 356, wPx: 816, hPx: 1344 },
  "8.5x13": { label: "8.5 × 13", wMm: 216, hMm: 330, wPx: 816, hPx: 1248 },
};

export const MARGINS = {
  Normal: { label: "Normal (12mm)", preview: "12mm", print: "12mm" },
  Narrow: { label: "Narrow (5mm)", preview: "5mm", print: "5mm" },
  Wide: { label: "Wide (25mm)", preview: "25mm", print: "25mm" },
  Custom: { label: "Custom", preview: null, print: null },
};

const MM_TO_PX = 96 / 25.4;

// How far below the client-info text its guide line sits. Bigger = the text
// sits higher above the line; smaller = the line sits closer to the text.
const HEADER_GUIDE_GAP_PX = 75;

export default function PrintPreview({
  children,
  header = null,
  footer = null,
  defaultPaperSize = FALLBACK_PRINT_LAYOUT.paperSize,
  defaultOrientation = FALLBACK_PRINT_LAYOUT.orientation,
  defaultMargin = FALLBACK_PRINT_LAYOUT.margin,
  maxWidth = "800px",
  pdfFileName = "document",
  onControlsReady,
  showSystemGenerated = true,
  // Optional layer for the Print Preview view (e.g. a blank form template).
  // It starts hidden and is shown only while "Check Actual" is toggled on in
  // the menu. Never rendered in normal view or in the hidden print / PDF /
  // copy-image nodes, so it cannot end up in the actual printed document.
  previewOverlay = null,
  // Preview-only horizontal ruler guides (mm from page top), supplied by the
  // page via getPrintLayoutProps for company-specific forms.
  rulerGuides = [],
  // Separate top (client-info) guide, in mm from the page top. Kept apart from
  // the band guides so the band never depends on it.
  topRulerGuides = [],
  // Green per-row guides for the client-info lines (mm from page top).
  subRulerGuides = [],
  // Vertical guides (mm from page left).
  verticalRulerGuides = [],
  // Bottom/footer guides (mm from page top), one per grand-total line.
  botRulerGuides = [],
  // Cheque-only green guides: 3 horizontal rows + 2 vertical columns.
  chequeSubRulerGuides = [],
  chequeVerticalRulerGuides = [],
  // Optional company-specific band for the paged part of the document. When
  // set, `pagedChildren` is paginated between these mm positions while
  // `children` stays in normal flow above the band. Omitted → old behaviour.
  contentWindowMm = null,
  pagedChildren = null,
  // Optional content shown just below the last guide, on the final page only
  // (e.g. a Sales Invoice's grand-total block).
  bandFooter = null,
  // Optional content anchored just above the last guide on the final page
  // (e.g. the per-page subtotal summary). Both slots may be render functions
  // receiving { pageIndex, totalPages, subtotals, subtotal }.
  bandTopFooter = null,
  // When true, `children` sits directly above the top client-info guide and
  // follows it as it is dragged.
  headerFollowsContentGuide = false,
  // Optional AO row layer, anchored to the second top guide independently.
  aoRow = null,
  // One layer per green sub-guide (client-info lines), in guide order.
  subHeaderRows = [],
}) {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const base = React.useMemo(() => getThemeColors(isDark), [isDark]);
  const c = useColors(base);

  const lightBase = React.useMemo(() => getThemeColors(false), []);
  const lightTheme = React.useMemo(
    () => createTheme(getDesignTokens("light")),
    [],
  );
  const printRef = useRef(null);
  const pdfPageRefs = useRef([]);
  const previewPageRef = useRef(null);

  // Fit the preview to the space left in the window so the inner area scrolls
  const rootRef = useRef(null);
  const [rootH, setRootH] = useState(null);
  useEffect(() => {
    const fit = () => {
      const el = rootRef.current;
      if (!el) return;
      const top = el.getBoundingClientRect().top;
      setRootH(Math.max(240, window.innerHeight - top - 12)); // 12 = bottom gap, tune if needed
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  const ToolbarButton = ({ active = false, variant = "blue", ...props }) => (
    <MiniBaseButton variant={active ? variant : "neutral"} {...props} />
  );

  const [viewMode, setViewMode] = useState("normal");
  const [paperSize, setPaperSize] = useState(defaultPaperSize);
  const [orientation, setOrientation] = useState(defaultOrientation);
  const [margin, setMargin] = useState(defaultMargin);

  // `default*` props normally only seed the initial state above. If the
  // caller changes the configured layout (or a stale/invalid key is replaced,
  // e.g. "8.5 x 13" → "8.5x13"), sync the live controls so an already-mounted
  // preview picks up the new sheet instead of staying on the old fallback.
  React.useEffect(() => {
    setPaperSize(defaultPaperSize);
  }, [defaultPaperSize]);
  React.useEffect(() => {
    setOrientation(defaultOrientation);
  }, [defaultOrientation]);
  React.useEffect(() => {
    setMargin(defaultMargin);
  }, [defaultMargin]);
  const [customMargins, setCustomMargins] = useState(DEFAULT_CUSTOM_MARGINS);
  const [scale, setScale] = useState(1);
  const [panelOpen, setPanelOpen] = useState(false);
  const [portalTarget, setPortalTarget] = useState(null);
  const [colorMode, setColorMode] = useState("color");
  // "Check Actual" overlay is off until the user asks for it in the menu.
  const [checkActual, setCheckActual] = useState(false);
  const [showRuler, setShowRuler] = useState(false);
  const [hideGuideLines, setHideGuideLines] = useState(false);
  const [hoveredGuideIndex, setHoveredGuideIndex] = useState(null);

  // Guides start at the configured mm values but can be dragged in the
  // preview; the band follows the live positions. Parent re-renders produce a
  // new array with the same values, so only reset on an actual value change —
  // otherwise dragged guides would snap back when switching pages.
  const sameGuides = (a, b) =>
    a.length === b.length && a.every((v, i) => v === b[i]);

  const [guidePositions, setGuidePositions] = useState(rulerGuides);
  React.useEffect(() => {
    setGuidePositions((prev) =>
      sameGuides(prev, rulerGuides) ? prev : rulerGuides,
    );
  }, [rulerGuides]);

  // The top client-info guide is independent of the pagination band.
  const [topGuidePositions, setTopGuidePositions] = useState(topRulerGuides);
  React.useEffect(() => {
    setTopGuidePositions((prev) =>
      sameGuides(prev, topRulerGuides) ? prev : topRulerGuides,
    );
  }, [topRulerGuides]);

  const [subGuidePositions, setSubGuidePositions] = useState(subRulerGuides);
  React.useEffect(() => {
    setSubGuidePositions((prev) =>
      sameGuides(prev, subRulerGuides) ? prev : subRulerGuides,
    );
  }, [subRulerGuides]);

  const [verticalGuidePositions, setVerticalGuidePositions] = useState(
    verticalRulerGuides,
  );
  React.useEffect(() => {
    setVerticalGuidePositions((prev) =>
      sameGuides(prev, verticalRulerGuides) ? prev : verticalRulerGuides,
    );
  }, [verticalRulerGuides]);

  const [botGuidePositions, setBotGuidePositions] = useState(botRulerGuides);
  React.useEffect(() => {
    setBotGuidePositions((prev) =>
      sameGuides(prev, botRulerGuides) ? prev : botRulerGuides,
    );
  }, [botRulerGuides]);

  const [chequeHPositions, setChequeHPositions] = useState(
    chequeSubRulerGuides,
  );
  React.useEffect(() => {
    setChequeHPositions((prev) =>
      sameGuides(prev, chequeSubRulerGuides) ? prev : chequeSubRulerGuides,
    );
  }, [chequeSubRulerGuides]);

  const [chequeVPositions, setChequeVPositions] = useState(
    chequeVerticalRulerGuides,
  );
  React.useEffect(() => {
    setChequeVPositions((prev) =>
      sameGuides(prev, chequeVerticalRulerGuides)
        ? prev
        : chequeVerticalRulerGuides,
    );
  }, [chequeVerticalRulerGuides]);

  // Rulers draw all horizontal sets; updates are split back into their own states.
  const allGuidePositions = [
    ...guidePositions,
    ...topGuidePositions,
    ...subGuidePositions,
    ...botGuidePositions,
  ];
  const greenFromIndex = guidePositions.length + topGuidePositions.length;
  const botFromIndex = greenFromIndex + subGuidePositions.length;

  // Hovering a guide highlights the content it controls in the guide's colour.
  const hoveredIsGreen =
    hoveredGuideIndex !== null &&
    hoveredGuideIndex >= greenFromIndex &&
    hoveredGuideIndex < allGuidePositions.length;
  const hoverColor =
    hoveredGuideIndex === null
      ? null
      : hoveredIsGreen
        ? "#16a34a"
        : "#2563eb";
  const verticalHoverIndex = (i) => allGuidePositions.length + i;
  const topClientIndex = guidePositions.length; // first top guide (client block)
  const topAoIndex = guidePositions.length + 1; // second top guide (AO row)
  const shortGuideSet = verticalGuidePositions.length <= 7;
  const highlightFor = (...indexes) =>
    indexes.some((i) => i === hoveredGuideIndex) ? hoverColor : undefined;
  const guideTextColorVars = {
    "--qty-guide-color": highlightFor(verticalHoverIndex(0)),
    "--client-guide-color": highlightFor(verticalHoverIndex(1)),
    "--item-guide-color": highlightFor(
      verticalHoverIndex(shortGuideSet ? 2 : 1),
    ),
    "--unit-guide-color": highlightFor(
      verticalHoverIndex(shortGuideSet ? 3 : 9),
    ),
    "--total-guide-color": highlightFor(
      verticalHoverIndex(shortGuideSet ? 4 : 10),
    ),
    "--dash-guide-color":
      highlightFor(verticalHoverIndex(shortGuideSet ? 5 : 8)) ??
      highlightFor(topClientIndex),
    "--date-guide-color":
      highlightFor(verticalHoverIndex(shortGuideSet ? 6 : 8)) ??
      highlightFor(topClientIndex),
    "--ao-first-guide-color":
      highlightFor(verticalHoverIndex(0)) ?? highlightFor(topAoIndex),
    "--ao-second-guide-color":
      highlightFor(verticalHoverIndex(2)) ?? highlightFor(topAoIndex),
    "--ao-name-guide-color":
      highlightFor(verticalHoverIndex(3)) ?? highlightFor(topAoIndex),
    "--ao-number-guide-color":
      highlightFor(verticalHoverIndex(4)) ?? highlightFor(topAoIndex),
    "--ao-code-guide-color":
      highlightFor(verticalHoverIndex(5)) ?? highlightFor(topAoIndex),
    "--ao-trailing-guide-color":
      highlightFor(verticalHoverIndex(6)) ?? highlightFor(topAoIndex),
    "--ao-last-guide-color":
      highlightFor(verticalHoverIndex(7)) ?? highlightFor(topAoIndex),
  };
  // Each client-info line has its own green sub-guide.
  subGuidePositions.forEach((_, i) => {
    guideTextColorVars[`--client-line-${i}-color`] =
      highlightFor(greenFromIndex + i) ??
      highlightFor(verticalHoverIndex(1)) ??
      highlightFor(topClientIndex);
  });
  const [footerYShifts, setFooterYShifts] = useState([0, 0, 0, 0]);
  const footerYVars = {};
  const [chequeYShifts, setChequeYShifts] = useState([0, 0, 0, 0]);
  const [chequeXShifts, setChequeXShifts] = useState([0, 0]);
  const [chequeSupplierY, setChequeSupplierY] = useState(0);
  const chequeSupplierYRef = useRef(0);
  chequeSupplierYRef.current = chequeSupplierY;
  const chequeYRef = useRef(chequeYShifts);
  const chequeXRef = useRef(chequeXShifts);
  chequeYRef.current = chequeYShifts;
  chequeXRef.current = chequeXShifts;
  const chequeGuideVars = {};
  chequeYShifts.forEach((v, i) => {
    chequeGuideVars[`--cheque-row-${i}-y-shift`] = `${v}px`;
  });
  chequeXShifts.forEach((v, i) => {
    chequeGuideVars[`--cheque-col-${i}-x-shift`] = `${v}px`;
  });
  chequeGuideVars["--cheque-supplier-y-shift"] = `${chequeSupplierY}px`;
  [0, 1, 2, 3].forEach((i) => {
    footerYVars[`--footer-line-${i}-y-shift`] =
      `${footerYShifts[i] ?? 0}px`;
  });

  const handleGuidesChange = (next) => {
    const nextTop = next.slice(guidePositions.length, greenFromIndex);
    const nextSub = next.slice(greenFromIndex, botFromIndex);
    const nextBot = next.slice(botFromIndex);

    // Dragging a top guide moves the whole client-info group: every green
    // sub-guide shifts by the same amount so all its lines follow together.
    const changedTop = nextTop.findIndex(
      (mm, i) => mm !== topGuidePositions[i],
    );
    const topDelta =
      changedTop >= 0 ? nextTop[changedTop] - topGuidePositions[changedTop] : 0;

    setGuidePositions(next.slice(0, guidePositions.length));
    setTopGuidePositions(nextTop);
    setSubGuidePositions(nextSub.map((mm) => mm + topDelta));
    setBotGuidePositions(nextBot);
  };

  // Centralized "System Generated" stamp — captured once so the timestamp
  // stays stable across re-renders, page changes, printing, and PDF export.
  const [generatedAt] = useState(() => new Date().toLocaleString("en-PH"));

  const systemGeneratedStamp = showSystemGenerated && (
    <Box
      sx={{
        mt: 1,
        width: "100%",
        textAlign: "center",
        fontSize: "0.65rem",
        fontWeight: 300,
        fontStyle: "italic",
        color: "#64748B",
        lineHeight: 1.4,
      }}
    >
      System Generated at {generatedAt}
    </Box>
  );

  const [currentPage, setCurrentPage] = useState(1);
  const [slideDir, setSlideDir] = useState(0);

  const zoomIn = () => setScale((s) => Math.min(1.5, +(s + 0.1).toFixed(2)));
  const zoomOut = () => setScale((s) => Math.max(0.4, +(s - 0.1).toFixed(2)));

  const headerRef = useRef(null);
  const footerRef = useRef(null);
  const contentRef = useRef(null);
  // Pixel shift that puts the price values' right edges on their guides.
  const [priceAlign, setPriceAlign] = useState({ unit: 0, total: 0 });
  const [subtotalAlign, setSubtotalAlign] = useState(0);
  const [subtotalAmountAlign, setSubtotalAmountAlign] = useState(0);
  const [grandTotalAlign, setGrandTotalAlign] = useState(0);
  const [dateAlign, setDateAlign] = useState(0);
  const [qtyAlign, setQtyAlign] = useState(0);
  const [dashAlign, setDashAlign] = useState(0);
  const [itemAlign, setItemAlign] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [contentTotalHeight, setContentTotalHeight] = useState(0);
  // Band mode: cumulative content offsets where each page ends, snapped to
  // item boundaries so an item is never cut in half by the guide line.
  const [pageBreaks, setPageBreaks] = useState([]);
  const [pageSubtotals, setPageSubtotals] = useState([]);
  const [headerH, setHeaderH] = useState(0);
  const [footerH, setFooterH] = useState(0);

  const topBarRef = useRef(null);
  const [topBarH, setTopBarH] = useState(0);

  const size = PAPER_SIZES[paperSize] || PAPER_SIZES.A4;
  const marginPreset = MARGINS[margin];
  const isLandscape = orientation === "landscape";
  const isCustomMargin = margin === "Custom";

  // Presets are equal on every side; Custom uses the six menu fields.
  const marginValues = isCustomMargin
    ? customMargins
    : (() => {
        const mm = parseFloat(marginPreset?.print) || 0;
        return { top: mm, header: 0, left: mm, right: mm, bottom: mm, footer: 0 };
      })();
  const marginCss = `${marginValues.top}mm ${marginValues.right}mm ${marginValues.bottom}mm ${marginValues.left}mm`;
  const marginWidthMm = marginValues.left + marginValues.right;

  // Edit mode is automatic: on in print view, off in normal view
  const editingEnabled = viewMode === "print";

  const [editableValues, setEditableValues] = useState({});
  const [past, setPast] = useState([]);
  const [future, setFuture] = useState([]);

  // Undo/redo covers both editable cell values and all guide positions.
  const snapshotRef = useRef({
    editableValues,
    guidePositions,
    topGuidePositions,
    subGuidePositions,
    verticalGuidePositions,
    botGuidePositions,
    chequeHPositions,
    chequeVPositions,
  });
  snapshotRef.current = {
    editableValues,
    guidePositions,
    topGuidePositions,
    subGuidePositions,
    verticalGuidePositions,
    botGuidePositions,
    chequeHPositions,
    chequeVPositions,
  };

  const pushHistory = useCallback(() => {
    setPast((p) => [...p, snapshotRef.current]);
    setFuture([]);
  }, []);

  const applySnapshot = useCallback((s) => {
    setEditableValues(s.editableValues ?? {});
    setGuidePositions(s.guidePositions ?? rulerGuides);
    setTopGuidePositions(s.topGuidePositions ?? topRulerGuides);
    setSubGuidePositions(s.subGuidePositions ?? subRulerGuides);
    setVerticalGuidePositions(s.verticalGuidePositions ?? verticalRulerGuides);
    setBotGuidePositions(s.botGuidePositions ?? botRulerGuides);
    setChequeHPositions(s.chequeHPositions ?? chequeSubRulerGuides);
    setChequeVPositions(s.chequeVPositions ?? chequeVerticalRulerGuides);
  }, [
    rulerGuides,
    topRulerGuides,
    subRulerGuides,
    verticalRulerGuides,
    botRulerGuides,
    chequeSubRulerGuides,
    chequeVerticalRulerGuides,
  ]);

  const setEditableValue = useCallback(
    (id, val) => {
      pushHistory();
      setEditableValues((prev) => ({ ...prev, [id]: val }));
    },
    [pushHistory],
  );

  const handleUndo = useCallback(() => {
    setPast((p) => {
      if (p.length === 0) return p;
      const prevSnapshot = p[p.length - 1];
      setFuture((f) => [snapshotRef.current, ...f]);
      applySnapshot(prevSnapshot);
      return p.slice(0, -1);
    });
  }, [applySnapshot]);

  const handleRedo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const nextSnapshot = f[0];
      setPast((p) => [...p, snapshotRef.current]);
      applySnapshot(nextSnapshot);
      return f.slice(1);
    });
  }, [applySnapshot]);
  const historyControlsDisabled = viewMode !== "print" && !editingEnabled;
  const [dismissedBanner, setDismissedBanner] = useState(null);

  const handleResetPage = useCallback(() => {
    setEditableValues({});
    setGuidePositions(rulerGuides);
    setTopGuidePositions(topRulerGuides);
    setSubGuidePositions(subRulerGuides);
    setVerticalGuidePositions(verticalRulerGuides);
    setBotGuidePositions(botRulerGuides);
    setChequeHPositions(chequeSubRulerGuides);
    setChequeVPositions(chequeVerticalRulerGuides);
    setPast([]);
    setFuture([]);
  }, [
    rulerGuides,
    topRulerGuides,
    subRulerGuides,
    verticalRulerGuides,
    botRulerGuides,
    chequeSubRulerGuides,
    chequeVerticalRulerGuides,
  ]);

  const PAGE_W = isLandscape ? size.hPx : size.wPx;
  const PAGE_H = isLandscape ? size.wPx : size.hPx;
  const PRINT_W_MM = isLandscape ? size.hMm : size.wMm;
  const PRINT_H_MM = isLandscape ? size.wMm : size.hMm;
  const [dragEnabled, setDragEnabled] = useState(false);

  // Band mode — only paged rows are confined to the guide window; everything
  // else (the regular `children`) stays in normal flow at the top of the page.
  const bandMode = Boolean(contentWindowMm && pagedChildren);
  const activeGuides =
    bandMode && guidePositions.length >= 2 ? guidePositions : rulerGuides;
  const activeWindow =
    activeGuides.length >= 2
      ? { top: activeGuides[0], bottom: activeGuides[1] }
      : contentWindowMm;
  // The separate top guide anchors the non-paged client-info block.
  const headerGuideMm = topGuidePositions.length ? topGuidePositions[0] : null;
  const aoGuideMm =
    topGuidePositions.length >= 2 ? topGuidePositions[1] : null;
  // The quantity/UOM columns follow the 20mm guide; item name, specs and
  // client text follow the 36.41mm guide.
  const guideShiftPx = (index) =>
    verticalGuidePositions.length > index && verticalRulerGuides.length > index
      ? (verticalGuidePositions[index] - verticalRulerGuides[index]) * MM_TO_PX
      : 0;
  // The first AO dash still follows the 20mm guide by delta.
  const qtyGuideDeltaPx = guideShiftPx(0);
  const clientXShiftPx = guideShiftPx(1); // 33.54mm


  // Each AO field follows its own vertical guide.
  const aoFieldShiftVars = {
    "--ao-second-x-shift": `${guideShiftPx(2)}px`, // 47.54mm
    "--ao-name-x-shift": `${guideShiftPx(3)}px`, // 80.47mm
    "--ao-number-x-shift": `${guideShiftPx(4)}px`, // 117.63mm
    "--ao-code-x-shift": `${guideShiftPx(5)}px`, // 143.5mm
    "--ao-trailing-x-shift": `${guideShiftPx(6)}px`, // 170.55mm
    "--ao-last-x-shift": `${guideShiftPx(7)}px`, // 194.54mm
  };
  const bandTopPx = bandMode && activeWindow ? activeWindow.top * MM_TO_PX : 0;
  const bandBottomPx =
    bandMode && activeWindow ? activeWindow.bottom * MM_TO_PX : PAGE_H;
  const bandHeightPx = Math.max(1, bandBottomPx - bandTopPx);

  // Width of the band, inset by the page margins. Matches the padded content
  // above it so columns line up across pages.
  const bandLeftPx = marginValues.left * MM_TO_PX;
  const bandRightPx = marginValues.right * MM_TO_PX;
  const bandWidthPx = Math.max(1, PAGE_W - bandLeftPx - bandRightPx);

  // Snap the unit-price / total amounts so their right edges sit on the
  // configured vertical guides (the line hugs the last digit of the number).
  React.useLayoutEffect(() => {
    const page = previewPageRef.current;
    const content = contentRef.current;
    if (!page || !content || !bandMode || viewMode !== "print") return;

    // Non-HiRams keeps its long guide list; HiRams has a short one where the
    // price guides are at indexes 3 and 4 (168.38mm / 202.24mm).
    const shortGuides = verticalGuidePositions.length < 9;
    const unitPriceGuideMm =
      verticalGuidePositions[shortGuides ? 3 : 9];
    const totalPriceGuideMm =
      verticalGuidePositions[shortGuides ? 4 : 10];

    const measure = (selector, guideMm, key) => {
      if (guideMm === undefined) return priceAlign[key];
      const el = content.querySelector(selector);
      if (!el) return priceAlign[key];
      const pageRect = page.getBoundingClientRect();
      const rect = el.getBoundingClientRect();
      const rightPx = (rect.right - pageRect.left) / scale;
      const baseRightPx = rightPx - priceAlign[key];
      return guideMm * MM_TO_PX - baseRightPx;
    };

    const next = {
      unit: measure("[data-unit-price]", unitPriceGuideMm, "unit"),
      total: measure("[data-total-price]", totalPriceGuideMm, "total"),
    };
    if (
      Math.abs(next.unit - priceAlign.unit) > 0.5 ||
      Math.abs(next.total - priceAlign.total) > 0.5
    ) {
      setPriceAlign(next);
    }

    // Elements that hug a guide: subtotal label → unit-price guide, subtotal
    // amount and grand totals → total-price guide.
    const alignToGuide = (selector, guideMm, current, setter) => {
      if (guideMm === undefined) return;
      const el = page.querySelector(selector);
      if (!el) return;
      const pageRect = page.getBoundingClientRect();
      const rect = el.getBoundingClientRect();
      const rightPx = (rect.right - pageRect.left) / scale;
      const baseRightPx = rightPx - current;
      const nextValue = guideMm * MM_TO_PX - baseRightPx;
      if (Math.abs(nextValue - current) > 0.5) setter(nextValue);
    };

    alignToGuide(
      "[data-subtotal-label]",
      unitPriceGuideMm,
      subtotalAlign,
      setSubtotalAlign,
    );
    alignToGuide(
      "[data-subtotal-amount]",
      totalPriceGuideMm,
      subtotalAmountAlign,
      setSubtotalAmountAlign,
    );
    alignToGuide(
      "[data-grand-total]",
      totalPriceGuideMm,
      grandTotalAlign,
      setGrandTotalAlign,
    );

    // The date column starts just to the right of its own guide line.
    const dateGuideMm =
      verticalGuidePositions[shortGuides ? 6 : 8]; // 178.26mm (Hirams) / 153.14mm
    const dateCol = page.querySelector("[data-date-col]");
    if (dateGuideMm !== undefined && dateCol) {
      const pageRect = page.getBoundingClientRect();
      const rect = dateCol.getBoundingClientRect();
      const leftPx = (rect.left - pageRect.left) / scale;
      const baseLeftPx = leftPx - dateAlign;
      const nextDate = dateGuideMm * MM_TO_PX - baseLeftPx;
      if (Math.abs(nextDate - dateAlign) > 0.5) setDateAlign(nextDate);
    }

    // The two dashes under the date follow their own guide (172.02mm).
    const dashGuideMm = shortGuides
      ? verticalGuidePositions[5]
      : dateGuideMm;
    const dashCol = page.querySelector("[data-dash-col]");
    if (dashGuideMm !== undefined && dashCol) {
      const pageRect = page.getBoundingClientRect();
      const rect = dashCol.getBoundingClientRect();
      const leftPx = (rect.left - pageRect.left) / scale;
      const baseLeftPx = leftPx - dashAlign;
      const nextDash = dashGuideMm * MM_TO_PX - baseLeftPx;
      if (Math.abs(nextDash - dashAlign) > 0.5) setDashAlign(nextDash);
    }

    // Item name / specs start just to the right of their guide line.
    const itemGuideMm =
      verticalGuidePositions[shortGuideSet ? 2 : 1];
    const itemName = page.querySelector("[data-item-name]");
    if (itemGuideMm !== undefined && itemName) {
      const pageRect = page.getBoundingClientRect();
      const rect = itemName.getBoundingClientRect();
      // Align the visible text (past the cell's left padding), not the box edge.
      const padLeft =
        parseFloat(window.getComputedStyle(itemName).paddingLeft) || 0;
      const leftPx = (rect.left - pageRect.left) / scale + padLeft;
      const baseLeftPx = leftPx - itemAlign;
      const nextItem = itemGuideMm * MM_TO_PX - baseLeftPx;
      if (Math.abs(nextItem - itemAlign) > 0.5) setItemAlign(nextItem);
    }

    // Grand-total lines snap to the bottom guides.
    if (botGuidePositions.length) {
      const pageRect = page.getBoundingClientRect();
      const nextShifts = [...footerYShifts];
      let changed = false;
      for (let i = 0; i < botGuidePositions.length; i++) {
        const el = page.querySelector(`[data-footer-amount="${i}"]`);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        const centerPx =
          (rect.top + rect.height / 2 - pageRect.top) / scale;
        const baseCenterPx = centerPx - (footerYShifts[i] ?? 0);
        const nextY = botGuidePositions[i] * MM_TO_PX - baseCenterPx;
        if (Math.abs(nextY - (footerYShifts[i] ?? 0)) > 0.5) {
          nextShifts[i] = nextY;
          changed = true;
        }
      }
      if (changed) setFooterYShifts(nextShifts);
    }

    // The guide runs through the centre of the qty + UOM group.
    const qtyGuideMm = verticalGuidePositions[0];
    const qtyGroup = page.querySelector("[data-qty-group]");
    if (qtyGuideMm !== undefined && qtyGroup) {
      const pageRect = page.getBoundingClientRect();
      const rect = qtyGroup.getBoundingClientRect();
      const centerPx =
        (rect.left + rect.width / 2 - pageRect.left) / scale;
      const baseCenterPx = centerPx - qtyAlign;
      const nextQty = qtyGuideMm * MM_TO_PX - baseCenterPx;
      if (Math.abs(nextQty - qtyAlign) > 0.5) setQtyAlign(nextQty);
    }
  }, [
    bandMode,
    viewMode,
    scale,
    verticalGuidePositions,
    priceAlign,
    subtotalAlign,
    subtotalAmountAlign,
    grandTotalAlign,
    dateAlign,
    qtyAlign,
    dashAlign,
    itemAlign,
    footerYShifts,
    botGuidePositions,
  ]);

  // Cheque has no pagination band, so its row/column snapping runs on its own.
  React.useLayoutEffect(() => {
    const page = previewPageRef.current;
    if (!page || viewMode !== "print" || !chequeHPositions.length) return;

    const pageRect = page.getBoundingClientRect();
    const yRef = chequeYRef.current;
    const nextY = [...yRef];
    let changed = false;
    for (let i = 0; i < chequeHPositions.length; i++) {
      if (i === 1) {
        // The amount is the anchor: keep its whole cell centred on the guide
        // so wrapping the supplier never moves the amount off centre.
        const amountEl = page.querySelector(
          '[data-cheque-row="1"][data-cheque-col="0"]',
        );
        if (amountEl) {
          const r = amountEl.getBoundingClientRect();
          const centerPx = (r.top + r.height / 2 - pageRect.top) / scale;
          const shift =
            chequeHPositions[1] * MM_TO_PX - (centerPx - (yRef[1] ?? 0));
          if (Math.abs(shift - (yRef[1] ?? 0)) > 0.5) {
            nextY[1] = shift;
            changed = true;
          }
        }
        // The supplier gets its own extra offset so its LAST wrapped line
        // lands on the same guide.
        const supplierEl = page.querySelector(
          '[data-cheque-anchor="last-line"]',
        );
        if (supplierEl) {
          const r = supplierEl.getBoundingClientRect();
          const style = window.getComputedStyle(supplierEl);
          const lineHeightPx =
            parseFloat(style.lineHeight) ||
            (parseFloat(style.fontSize) || 16) * 1.2;
          // Measure the LAST RENDERED TEXT LINE, not the cell's bottom edge.
          // The cell carries padding and `vertical-align: bottom`, so
          // `bottom - lineHeight/2` sits several pixels off the visible line
          // and leaves the payee name hanging below the guide.
          let lastLineRect = null;
          const walker = document.createTreeWalker(
            supplierEl,
            NodeFilter.SHOW_TEXT,
          );
          let textNode;
          while ((textNode = walker.nextNode())) {
            if (!textNode.textContent.trim()) continue;
            const range = document.createRange();
            range.selectNodeContents(textNode);
            const rects = Array.from(range.getClientRects());
            if (rects.length) lastLineRect = rects[rects.length - 1];
          }
          const lastLineCenter = lastLineRect
            ? (lastLineRect.top + lastLineRect.height / 2 - pageRect.top) /
              scale
            : (r.bottom - lineHeightPx / 2 - pageRect.top) / scale;
          // lastLineCenter already includes the currently applied shared shift
          // and supplier offset — remove both before solving for the new one.
          const extra =
            chequeHPositions[1] * MM_TO_PX -
            lastLineCenter +
            (yRef[1] ?? 0) +
            chequeSupplierYRef.current -
            (nextY[1] ?? yRef[1] ?? 0);
          if (Math.abs(extra - chequeSupplierYRef.current) > 0.5) {
            chequeSupplierYRef.current = extra;
            setChequeSupplierY(extra);
          }
        }
        continue;
      }

      const el = page.querySelector(`[data-cheque-row="${i}"]`);
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      const measuredPx = (rect.top + rect.height / 2 - pageRect.top) / scale;
      const baseCenterPx = measuredPx - (yRef[i] ?? 0);
      const shift = chequeHPositions[i] * MM_TO_PX - baseCenterPx;
      if (Math.abs(shift - (yRef[i] ?? 0)) > 0.5) {
        nextY[i] = shift;
        changed = true;
      }
    }
    if (changed) {
      chequeYRef.current = nextY;
      setChequeYShifts(nextY);
    }

    // Vertical: [0] amount → right edge; [1] month, [2] day, [3] year → centre;
    // [4] supplier name + amount-in-words → left edge.
    const xRef = chequeXRef.current;
    const nextX = [...xRef];
    let changedX = false;
    for (let i = 0; i < chequeVPositions.length; i++) {
      const el = page.querySelector(`[data-cheque-col="${i}"]`);
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      const measuredPx =
        i === 0
          ? // Snap the TEXT edge, not the padded cell edge, so the guide
            // hugs the last digit with no gap.
            (rect.right -
              (parseFloat(window.getComputedStyle(el).paddingRight) || 0) -
              pageRect.left) /
            scale
          : i === 4
            ? (rect.left - pageRect.left) / scale
            : (rect.left + rect.width / 2 - pageRect.left) / scale;
      const basePx = measuredPx - (xRef[i] ?? 0);
      const shift = chequeVPositions[i] * MM_TO_PX - basePx;
      if (Math.abs(shift - (xRef[i] ?? 0)) > 0.5) {
        nextX[i] = shift;
        changedX = true;
      }
    }
    if (changedX) {
      chequeXRef.current = nextX;
      setChequeXShifts(nextX);
    }
  }, [
    viewMode,
    scale,
    chequeHPositions,
    chequeVPositions,
    editableValues,
  ]);

  // In band mode the break points are measured item boundaries; elsewhere the
  // legacy fixed-height slicing is used.
  const pageOffset = (pageIndex) =>
    bandMode
      ? (pageBreaks[pageIndex] ?? pageIndex * bandHeightPx)
      : pageIndex * usablePageHeight;

  const sliceHeightForPage = (pageIndex) =>
    bandMode
      ? Math.max(
          0,
          (pageBreaks[pageIndex + 1] ?? contentTotalHeight) -
            pageOffset(pageIndex),
        )
      : Math.min(
          usablePageHeight,
          Math.max(0, contentTotalHeight - pageIndex * usablePageHeight),
        );

  const slotProps = (pageIndex) => ({
    pageIndex,
    totalPages,
    subtotals: pageSubtotals,
    subtotal: pageSubtotals[pageIndex] ?? 0,
  });
  const renderSlot = (slot, pageIndex) =>
    typeof slot === "function" ? slot(slotProps(pageIndex)) : slot;

  const syncPageStyleTag = () => {
    let styleTag = document.getElementById("rtp-dynamic-page-style");
    if (!styleTag) {
      styleTag = document.createElement("style");
      styleTag.id = "rtp-dynamic-page-style";
      document.head.appendChild(styleTag);
    }
    styleTag.innerHTML = `
@page {
  size: ${PRINT_W_MM}mm ${PRINT_H_MM}mm;
  margin: ${bandMode ? "0" : marginCss};
}
    `;
  };

  useEffect(() => {
    syncPageStyleTag();
  }, [PRINT_W_MM, PRINT_H_MM, marginCss, bandMode]);

  useEffect(() => {
    const outerScroll = scrollAreaRef.current?.closest(".overflow-auto");
    if (outerScroll) {
      const prev = outerScroll.style.overflow;
      outerScroll.style.overflow = "hidden";
      return () => {
        outerScroll.style.overflow = prev;
      };
    }
  }, []);

  useEffect(() => {
    const target = document.querySelector(".hirams-content-row");
    setPortalTarget(target);
  }, []);

  useEffect(() => {
    if (onControlsReady) {
      onControlsReady({
        viewMode,
        setViewMode,
        panelOpen,
        setPanelOpen,
        editingEnabled,
        // Live sheet setup picked in the right-panel menu. Pages that must
        // fit exactly one page (e.g. BIR Form 2307) read these to size their
        // content to the CHOSEN paper/orientation/margin instead of assuming
        // the configured default — otherwise changing the picker never
        // re-trims them and they spill onto page 2.
        paperSize,
        orientation,
        margin,
        customMargins,
        marginValues,
      });
    }
    // Depend on the margin primitives, not the `marginValues` object:
    // presets rebuild that object on every render, which would otherwise
    // re-fire this callback (and the parent's state update) forever.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    viewMode,
    panelOpen,
    editingEnabled,
    onControlsReady,
    paperSize,
    orientation,
    margin,
    customMargins,
    marginValues.top,
    marginValues.bottom,
    marginValues.left,
    marginValues.right,
    marginValues.header,
    marginValues.footer,
  ]);

  useEffect(() => {
    const onClosePrint = () => setPanelOpen(false);
    const onOpenNotif = () => setPanelOpen(false);
    window.addEventListener("close_print_preview_panel", onClosePrint);
    window.addEventListener("open_notifications_panel", onOpenNotif);
    return () => {
      window.removeEventListener("close_print_preview_panel", onClosePrint);
      window.removeEventListener("open_notifications_panel", onOpenNotif);
    };
  }, []);

  useEffect(() => {
    if (viewMode === "print") {
      setPanelOpen(true);
    } else {
      setPanelOpen(false);
    }
  }, [viewMode]);

  useEffect(() => {
    if (panelOpen) {
      window.dispatchEvent(new CustomEvent("open_print_preview_panel"));
      window.dispatchEvent(new CustomEvent("close_notifications_panel"));
    } else {
      window.dispatchEvent(new CustomEvent("close_print_preview_panel"));
    }
  }, [panelOpen]);

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    pageStyle: `
      @page {
        size: ${PRINT_W_MM}mm ${PRINT_H_MM}mm;
        margin: ${bandMode ? "0" : marginCss};
      }
      html, body { margin: 0 !important; padding: 0 !important; }
      * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; color-adjust: exact !important; }
      table { border-collapse: collapse !important; }
      tr { page-break-inside: avoid; break-inside: avoid; }
      .print-editable-add-icon { display: none !important; }
    `,
    onBeforePrint: () => {
      const images = printRef.current?.querySelectorAll("img") ?? [];
      return Promise.all(
        Array.from(images).map((img) =>
          img.complete
            ? Promise.resolve()
            : new Promise((resolve) => {
                img.onload = resolve;
                img.onerror = resolve;
              }),
        ),
      );
    },
  });

  const pdfConfirmStyle = React.useMemo(
    () => resolveConfirmStyle(PRINT_PREVIEW_CONFIRM_STYLES.save_pdf, isDark),
    [isDark],
  );
  const [pdfConfirmOpen, setPdfConfirmOpen] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  // The EXPORT ANIMATION (the graduated progress + green tick the Excel
  // exporter used to play) — it takes over once the Save-as-PDF
  // confirmation is answered Yes, and drops after the download resolves.
  const [exportAnimOpen, setExportAnimOpen] = useState(false);
  const [exportAnimDone, setExportAnimDone] = useState(false);

  // ── Copy as Image ── captures the full document as a PNG and writes it to
  // the clipboard (falls back to downloading the .png when the async
  // clipboard API isn't available).
  const [copyBusy, setCopyBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const copiedTimerRef = useRef(null);

  const handleCopyImage = useCallback(async () => {
    if (copyBusy || copied) return;
    const node = printRef.current;
    if (!node) return;
    setCopyBusy(true);
    try {
      // The hidden print node has NO padding (printer margins come from
      // @page), so capturing it directly yields an image cropped flush to
      // the content. Build a temporary off-screen wrapper padded with the
      // current margins so the copied image has breathing room.
      // NOTE: the fixed off-screen positioning must live on a HOLDING
      // parent — html-to-image copies the captured node's own computed
      // styles into its clone, and a fixed/negative-offset node renders
      // far outside the capture canvas, producing a blank white image.
      const holdingBox = document.createElement("div");
      holdingBox.style.position = "fixed";
      holdingBox.style.left = "-10000px";
      holdingBox.style.top = "0";
      holdingBox.style.width = `${PRINT_W_MM + marginWidthMm}mm`;

      const wrapper = document.createElement("div");
      wrapper.style.width = "100%";
      wrapper.style.padding = marginCss;
      wrapper.style.boxSizing = "border-box";
      wrapper.style.background = "#ffffff";
      wrapper.style.color = "#1E293B";
      // Cloned children don't inherit custom properties from printRef, so
      // re-declare the guide offsets on the capture wrapper.
      Object.entries({ ...footerYVars, ...chequeGuideVars }).forEach(
        ([key, value]) => wrapper.style.setProperty(key, value),
      );
      Array.from(node.childNodes).forEach((child) =>
        wrapper.appendChild(child.cloneNode(true)),
      );
      holdingBox.appendChild(wrapper);
      document.body.appendChild(holdingBox);

      let canvas;
      try {
        canvas = await toCanvas(wrapper, {
          pixelRatio: 2,
          backgroundColor: "#ffffff",
          fontEmbedCSS: await getFontEmbedCSS(),
          filter: (domNode) =>
            !(domNode.tagName === "IMG" && domNode.naturalWidth === 0),
          onImageErrorHandler: () => undefined,
        });
      } finally {
        holdingBox.remove();
      }
      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, "image/png"),
      );
      if (!blob) throw new Error("Failed to encode PNG");

      let copiedToClipboard = false;
      if (
        typeof navigator !== "undefined" &&
        navigator.clipboard?.write &&
        typeof window !== "undefined" &&
        typeof ClipboardItem !== "undefined"
      ) {
        try {
          await navigator.clipboard.write([
            new ClipboardItem({ "image/png": blob }),
          ]);
          copiedToClipboard = true;
        } catch (clipboardErr) {
          console.warn(
            "Clipboard image write failed, falling back to download:",
            clipboardErr,
          );
        }
      }

      if (!copiedToClipboard) {
        // Fallback: download the image instead of silently failing.
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${pdfFileName}.png`;
        a.click();
        URL.revokeObjectURL(url);
      }

      setCopied(true);
      clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy document as image:", err);
    } finally {
      setCopyBusy(false);
    }
  }, [copyBusy, copied, pdfFileName, marginCss, marginWidthMm, PRINT_W_MM, footerYVars, chequeGuideVars]);

  const handleGeneratePdf = useCallback(async () => {
    const nodes = pdfPageRefs.current.slice(0, totalPages).filter(Boolean);
    if (pdfBusy || nodes.length === 0) return;
    setPdfBusy(true);
    // The confirmation has been answered — hand the show over to the
    // export animation and drop the dialog behind it.
    setPdfConfirmOpen(false);
    setExportAnimOpen(true);
    setExportAnimDone(false);
    try {
      const captureOptions = {
        pixelRatio: 2,
        backgroundColor: "#ffffff",
        fontEmbedCSS: await getFontEmbedCSS(),
        filter: (domNode) =>
          !(domNode.tagName === "IMG" && domNode.naturalWidth === 0),
        onImageErrorHandler: () => undefined,
      };

      const images = nodes.flatMap((n) =>
        Array.from(n.querySelectorAll("img")),
      );
      await Promise.all(
        images.map((img) =>
          img.complete
            ? Promise.resolve()
            : new Promise((resolve) => {
                img.onload = resolve;
                img.onerror = resolve;
              }),
        ),
      );

      const pdf = new jsPDF({
        orientation: isLandscape ? "l" : "p",
        unit: "mm",
        format: [PRINT_W_MM, PRINT_H_MM],
      });

      for (let i = 0; i < nodes.length; i++) {
        if (i > 0)
          pdf.addPage([PRINT_W_MM, PRINT_H_MM], isLandscape ? "l" : "p");
        const pageCanvas = await toCanvas(nodes[i], captureOptions);
        pdf.addImage(
          pageCanvas.toDataURL("image/png"),
          "PNG",
          0,
          0,
          PRINT_W_MM,
          PRINT_H_MM,
        );
      }
      pdf.save(`${pdfFileName}.pdf`);
      // Success: snap the animation to 100% + green tick, hold it briefly,
      // then drop the overlay to the document.
      setExportAnimDone(true);
      setTimeout(() => {
        setExportAnimOpen(false);
        setExportAnimDone(false);
      }, 1600);
    } catch (err) {
      console.error("Failed to generate PDF:", err);
      // Failure: no fake ticks / checkmark — close the overlay straight
      // away so the user is back on the document.
      setExportAnimOpen(false);
      setExportAnimDone(false);
    } finally {
      setPdfBusy(false);
    }
  }, [pdfBusy, totalPages, isLandscape, PRINT_W_MM, PRINT_H_MM, pdfFileName]);

  const marginTopPx = marginValues.top * MM_TO_PX;
  const marginBottomPx = marginValues.bottom * MM_TO_PX;
  const headerGapPx = header ? marginValues.header * MM_TO_PX : 0;
  const footerGapPx = footer ? marginValues.footer * MM_TO_PX : 0;
  const usablePageHeight = bandMode
    ? bandHeightPx
    : Math.max(
        1,
        PAGE_H -
          marginTopPx -
          marginBottomPx -
          headerGapPx -
          footerGapPx -
          headerH -
          footerH,
      );

  useEffect(() => {
    const el = topBarRef.current;
    if (!el) return;
    const measure = () => setTopBarH(el.offsetHeight);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [viewMode]);

  useEffect(() => {
    if (viewMode !== "print") return;
    const measure = () => {
      setHeaderH(headerRef.current ? headerRef.current.offsetHeight : 0);
      setFooterH(footerRef.current ? footerRef.current.offsetHeight : 0);
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (headerRef.current) ro.observe(headerRef.current);
    if (footerRef.current) ro.observe(footerRef.current);
    return () => ro.disconnect();
  }, [viewMode, header, footer, paperSize, orientation, margin]);

  useEffect(() => {
    if (viewMode !== "print") {
      setTotalPages(1);
      setContentTotalHeight(0);
      return;
    }
    const node = contentRef.current;
    if (!node) return;

    const recompute = () => {
      const contentHeight = node.scrollHeight;
      setContentTotalHeight(contentHeight);

      if (!bandMode) {
        setPageBreaks([]);
        setPageSubtotals([]);
        setTotalPages(Math.max(1, Math.ceil(contentHeight / usablePageHeight)));
        return;
      }

      // Break points must land on whole-item boundaries so an item's spec /
      // serial lines are never split across pages. Each preview marks the
      // LAST row of an item's block with `data-print-item-end`; the bottom of
      // that row is a real boundary. This is stronger than using the next
      // item's main-row top: it cannot drift when rows wrap differently.
      //
      // getBoundingClientRect() is affected by the `scale()` on the page
      // wrapper while scrollHeight/offsetHeight are not, so convert measured
      // rect offsets back to unscaled layout pixels before comparing them
      // with bandHeightPx (which is mm -> px, unscaled).
      const nodeRect = node.getBoundingClientRect();
      const scaleFactor = node.offsetHeight
        ? nodeRect.height / node.offsetHeight
        : 1;
      const nodeTop = nodeRect.top;
      const toLocalY = (rectY) => (rectY - nodeTop) / scaleFactor;

      const itemRows = Array.from(node.querySelectorAll("[data-print-item]"));
      const rowTops = itemRows.map((row) =>
        toLocalY(row.getBoundingClientRect().top),
      );
      const endRows = Array.from(
        node.querySelectorAll("[data-print-item-end]"),
      );
      // Every item has an end marker; fall back to main-row boundaries if an
      // older caller hasn't been updated to emit the marker yet.
      const endOffsets = endRows.length
        ? endRows.map((row) => toLocalY(row.getBoundingClientRect().bottom))
        : rowTops.slice(1);
      // contentHeight is the final boundary (it also covers the trailing
      // "nothing follows" row). Dropping the last end marker avoids spawning
      // a spurious extra page that contains only that trailing row.
      const candidates = endOffsets.slice(0, -1).concat(contentHeight);

      const breaks = [0];
      let start = 0;
      while (start < contentHeight - 1) {
        let end = start;
        for (const candidate of candidates) {
          if (candidate - start > bandHeightPx + 0.5) break;
          if (candidate > end) end = candidate;
        }
        if (end <= start) {
          // No whole item fits (a single item is taller than the band).
          // Move that entire item to this page instead of slicing its specs.
          end =
            candidates.find((candidate) => candidate > start + 0.5) ??
            contentHeight;
        }
        breaks.push(end);
        start = end;
      }
      // Sum each item's data-print-amount within its page range.
      const subtotals = breaks.slice(0, -1).map((pageStart, pageIndex) => {
        const pageEnd = breaks[pageIndex + 1];
        return itemRows.reduce((sum, row, rowIndex) => {
          const top = rowTops[rowIndex];
          if (top >= pageStart - 0.5 && top < pageEnd - 0.5) {
            return sum + (Number(row.getAttribute("data-print-amount")) || 0);
          }
          return sum;
        }, 0);
      });

      setPageBreaks(breaks);
      setPageSubtotals(subtotals);
      setTotalPages(Math.max(1, breaks.length - 1));
    };

    recompute();

    const observer = new ResizeObserver(recompute);
    observer.observe(node);
    return () => observer.disconnect();
  }, [viewMode, usablePageHeight, bandMode, bandHeightPx]);

  useEffect(() => {
    setCurrentPage(1);
  }, [paperSize, orientation, margin, viewMode]);

  useEffect(() => {
    setCurrentPage((p) => Math.min(p, totalPages));
  }, [totalPages]);

  useEffect(() => {
    if (slideDir === 0) return;
    const t = setTimeout(() => setSlideDir(0), 220);
    return () => clearTimeout(t);
  }, [slideDir, currentPage]);

  const goToPage = (next) => {
    if (next < 1 || next > totalPages || next === currentPage) return;
    setSlideDir(next > currentPage ? 1 : -1);
    setCurrentPage(next);
  };

  const scrollAreaRef = useRef(null);
  useEffect(() => {
    const el = scrollAreaRef.current;
    if (!el) return;

    const onWheel = (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      if (e.deltaY < 0) {
        setScale((s) => Math.min(1.5, +(s + 0.05).toFixed(2)));
      } else {
        setScale((s) => Math.max(0.4, +(s - 0.05).toFixed(2)));
      }
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const dragState = useRef({
    dragging: false,
    startX: 0,
    startY: 0,
    scrollLeft: 0,
    scrollTop: 0,
  });
  const [isDragging, setIsDragging] = useState(false);

  const startDrag = (clientX, clientY) => {
    const el = scrollAreaRef.current;
    if (!el) return;
    dragState.current = {
      dragging: true,
      startX: clientX,
      startY: clientY,
      scrollLeft: el.scrollLeft,
      scrollTop: el.scrollTop,
    };
    setIsDragging(true);
  };

  const moveDrag = (clientX, clientY) => {
    const el = scrollAreaRef.current;
    if (!el || !dragState.current.dragging) return;
    const dx = clientX - dragState.current.startX;
    const dy = clientY - dragState.current.startY;
    el.scrollLeft = dragState.current.scrollLeft - dx;
    el.scrollTop = dragState.current.scrollTop - dy;
  };

  const endDrag = () => {
    dragState.current.dragging = false;
    setIsDragging(false);
  };
  const handleMouseDown = (e) => {
    if (!dragEnabled) return;
    startDrag(e.clientX, e.clientY);
  };
  const handleMouseMove = (e) => {
    if (!dragState.current.dragging) return;
    moveDrag(e.clientX, e.clientY);
  };
  const handleTouchStart = (e) => {
    if (!dragEnabled) return;
    const t = e.touches[0];
    startDrag(t.clientX, t.clientY);
  };
  const handleTouchMove = (e) => {
    if (!dragState.current.dragging) return;
    const t = e.touches[0];
    moveDrag(t.clientX, t.clientY);
  };
  useEffect(() => {
    const onMouseMove = (e) => {
      if (!dragState.current.dragging) return;
      moveDrag(e.clientX, e.clientY);
    };
    const onTouchMove = (e) => {
      if (!dragState.current.dragging) return;
      const t = e.touches[0];
      moveDrag(t.clientX, t.clientY);
    };
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("mouseup", endDrag);
    window.addEventListener("touchend", endDrag);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("mouseup", endDrag);
      window.removeEventListener("touchend", endDrag);
    };
  }, []);

  return (
    <PrintEditableContext.Provider
      value={{
        values: editableValues,
        setValue: setEditableValue,
        editingEnabled,
      }}
    >
      <Box
        ref={rootRef}
        sx={{
          display: "flex",
          flexDirection: "row",
          height: rootH ? `${rootH}px` : "100%",
          minHeight: 0,
          alignItems: "stretch",
          mx: "-12px",
          mt: "-12px",
          mb: 0,
          overflow: "hidden",
          position: "relative",
        }}
      >
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            flex: 1,
            minWidth: 0,
            minHeight: 0,
            height: "100%",
            overflow: "hidden",
          }}
        >
          <Box
            ref={scrollAreaRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              pt: viewMode === "normal" ? 3 : 0,
              pb: 3,
              px: 2,
              bgcolor: c.innerBg,
              overflow: "auto",
              flex: 1,
              minHeight: 0,
              cursor: dragEnabled
                ? isDragging
                  ? "grabbing"
                  : "grab"
                : "default",
              userSelect: isDragging ? "none" : "auto",
            }}
          >
            <style>{`
              @keyframes pageSlideNext { from { transform: translateX(40px); opacity: 0.4; } to { transform: translateX(0); opacity: 1; } }
              @keyframes pageSlidePrev { from { transform: translateX(-40px); opacity: 0.4; } to { transform: translateX(0); opacity: 1; } }
              .print-editable-cell:hover .print-editable-add-icon { opacity: 1 !important; }
            `}</style>

            {/* Content header (toolbar) — print view only */}
            {viewMode === "print" && (
              <Box
                ref={topBarRef}
                onMouseDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                sx={{
                  position: "sticky",
                  top: 0,
                  zIndex: 10,
                  alignSelf: "stretch",
                  mx: -2,
                  height: 72,
                  boxSizing: "border-box",
                  bgcolor: c.headerBg,
                  borderBottom: `1px solid ${c.border}`,
                  mb: 3,
                  cursor: "default",
                }}
              >
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: "1fr auto 1fr",
                    alignItems: "center",
                    gap: 1,
                    px: 2,
                    height: "100%",
                  }}
                >
                  {/* LEFT */}
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 0.5,
                      justifySelf: "start",
                    }}
                  >
                    {editingEnabled && (
                      <>
                        <ToolbarButton
                          icon={<UndoOutlined />}
                          label="Undo"
                          tooltip="Undo"
                          onClick={handleUndo}
                          disabled={
                            historyControlsDisabled || past.length === 0
                          }
                        />
                        <ToolbarButton
                          icon={<RedoOutlined />}
                          label="Redo"
                          tooltip="Redo"
                          onClick={handleRedo}
                          disabled={
                            historyControlsDisabled || future.length === 0
                          }
                        />
                      </>
                    )}
                  </Box>

                  {/* CENTER */}
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 0.75,
                    }}
                  >
                    {viewMode === "print" && (
                      <>
                        <BaseButton
                          icon={<ChevronLeftOutlined fontSize="small" />}
                          onClick={() => goToPage(currentPage - 1)}
                          actionColor="default"
                          tooltip="Previous page"
                          disabled={currentPage <= 1}
                        />
                        <Box
                          sx={{
                            fontSize: "0.7rem",
                            fontWeight: 600,
                            color: base.gray.textSecondary,
                            minWidth: 90,
                            textAlign: "center",
                            py: 0.75,
                          }}
                        >
                          Page {currentPage} of {totalPages}
                        </Box>
                        <BaseButton
                          icon={<ChevronRightOutlined fontSize="small" />}
                          onClick={() => goToPage(currentPage + 1)}
                          actionColor="default"
                          tooltip="Next page"
                          disabled={currentPage >= totalPages}
                        />
                      </>
                    )}
                  </Box>

                  {/* RIGHT */}
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 0.5,
                      justifySelf: "end",
                    }}
                  >
                    {editingEnabled && (
                      <ToolbarButton
                        icon={<RestartAltOutlined />}
                        label="Reset"
                        tooltip="Reset"
                        onClick={handleResetPage}
                        disabled={historyControlsDisabled}
                      />
                    )}
                  </Box>
                </Box>
              </Box>
            )}

            {viewMode === "normal" && (
              <ThemeProvider theme={lightTheme}>
                <Box
                  sx={{
                    width: "100%",
                    maxWidth,
                    mx: "auto",
                    bgcolor: "#ffffff",
                    color: lightBase.print.text,
                    colorScheme: "light",
                    border: `1px dashed ${lightBase.slate.totalBorder}`,
                    boxShadow: `0 2px 8px ${lightBase.shadow.low}`,
                    p: 3,
                    boxSizing: "border-box",
                    transform: `scale(${scale})`,
                    transformOrigin: "top center",
                    transition: "transform 0.15s ease",
                  }}
                >
                  {header}
                  {subHeaderRows}
                  {aoRow}
                  {children}
                  {pagedChildren}
                  {bandFooter && renderSlot(bandFooter, null)}
                  {footer}
                  {systemGeneratedStamp}
                </Box>
              </ThemeProvider>
            )}

            {viewMode === "print" && (
              <ThemeProvider theme={lightTheme}>
                <Box
                  ref={previewPageRef}
                  sx={{
                    width: PAGE_W,
                    minHeight: PAGE_H,
                    bgcolor: "#ffffff",
                    color: lightBase.print.text,
                    colorScheme: "light",
                    boxShadow: `0 2px 8px ${lightBase.shadow.low}`,
                    border: `1px solid ${lightBase.slate.totalBorder}`,
                    transform: `scale(${scale})`,
                    transformOrigin: "top center",
                    transition: "transform 0.15s ease",
                    flexShrink: 0,
                    boxSizing: "border-box",
                    position: "relative",
                    ...guideTextColorVars,
                    ...footerYVars,
                    ...chequeGuideVars,
                    animation:
                      slideDir === 1
                        ? "pageSlideNext 0.2s ease"
                        : slideDir === -1
                          ? "pageSlidePrev 0.2s ease"
                          : "none",
                  }}
                >
                  {showRuler && (
                    <PrintPreviewRulers
                      widthPx={PAGE_W}
                      heightPx={PAGE_H}
                      widthMm={PRINT_W_MM}
                      heightMm={PRINT_H_MM}
                      guidesMm={allGuidePositions}
                      greenFromIndex={greenFromIndex}
                      botFromIndex={botFromIndex}
                      showBotGuides={currentPage === totalPages}
                      verticalGuidesMm={verticalGuidePositions}
                      onVerticalGuidesChange={setVerticalGuidePositions}
                      onGuidesChange={handleGuidesChange}
                      extraHorizontalGuidesMm={chequeHPositions}
                      onExtraHorizontalChange={setChequeHPositions}
                      extraVerticalGuidesMm={chequeVPositions}
                      onExtraVerticalChange={setChequeVPositions}
                      onDragStart={pushHistory}
                      onGuideHover={setHoveredGuideIndex}
                      hideGuideLines={hideGuideLines}
                      scale={scale}
                    />
                  )}
                  {previewOverlay && checkActual && (
                    <Box
                      sx={{
                        position: "absolute",
                        inset: 0,
                        zIndex: 0,
                        overflow: "hidden",
                        pointerEvents: "none",
                      }}
                    >
                      {previewOverlay}
                    </Box>
                  )}
                  <Box
                    sx={{
                      position: "relative",
                      zIndex: 1,
                      padding: marginCss,
                      boxSizing: "border-box",
                      display: "flex",
                      flexDirection: "column",
                    }}
                  >
                    <Box
                      ref={headerRef}
                      sx={{ mt: header ? `${marginValues.header}mm` : 0 }}
                    >
                      {header}
                    </Box>

                    {bandMode ? (
                      <>
                        {/* Non-paged header portion — repeated on every page.
                            HiRams anchors it just above the first guide so it
                            follows the guide when the user drags it. */}
                        {headerFollowsContentGuide && headerGuideMm !== null ? (
                          <Box
                            sx={{
                              position: "absolute",
                              top: headerGuideMm * MM_TO_PX,
                              left: bandLeftPx,
                              width: bandWidthPx,
                              transform: `translateY(calc(-100% + ${HEADER_GUIDE_GAP_PX}px))`,
                              zIndex: 1,
                            }}
                          >
                            {children}
                          </Box>
                        ) : (
                          <Box>{children}</Box>
                        )}

                        {/* AO row, anchored to the second top guide */}
                        {aoRow && aoGuideMm !== null && (
                          <Box
                            sx={{
                              position: "absolute",
                              top: aoGuideMm * MM_TO_PX,
                              left: bandLeftPx,
                              width: bandWidthPx,
                              transform: "translateY(-50%)",
                              "--qty-x-shift": `${qtyAlign}px`,
                              "--qty-guide-delta": `${qtyGuideDeltaPx}px`,
                              ...aoFieldShiftVars,
                              zIndex: 1,
                            }}
                          >
                            {aoRow}
                          </Box>
                        )}

                        {/* Client-info lines, each on its green sub-guide */}
                        {subHeaderRows.map(
                          (row, i) =>
                            row && subGuidePositions[i] !== undefined ? (
                              <Box
                                key={i}
                                sx={{
                                  position: "absolute",
                                  top: subGuidePositions[i] * MM_TO_PX,
                                  left: bandLeftPx,
                                  width: bandWidthPx,
                                  transform: "translateY(-50%)",
                                  "--client-x-shift": `${clientXShiftPx}px`,
                                  "--date-x-shift": `${dateAlign}px`,
                                  "--dash-x-shift": `${dashAlign}px`,
                                  zIndex: 1,
                                }}
                              >
                                {row}
                              </Box>
                            ) : null,
                        )}

                        {/* Paged rows, confined to the guide window */}
                        <Box
                          sx={{
                            position: "absolute",
                            top: bandTopPx,
                            left: bandLeftPx,
                            width: bandWidthPx,
                            height: sliceHeightForPage(currentPage - 1),
                            overflow: "hidden",
                            zIndex: 1,
                            "--qty-x-shift": `${qtyAlign}px`,
                            "--item-x-shift": `${itemAlign}px`,
                            "--qty-guide-delta": `${qtyGuideDeltaPx}px`,
                            "--unit-price-x-shift": `${priceAlign.unit}px`,
                            "--total-price-x-shift": `${priceAlign.total}px`,
                          }}
                        >
                          <Box
                            ref={contentRef}
                            sx={{
                              transform: `translateY(-${pageOffset(currentPage - 1)}px)`,
                            }}
                          >
                            {pagedChildren}
                          </Box>
                        </Box>

                        {/* Summary just above the last guide — final page only */}
                        {bandTopFooter && currentPage === totalPages && (
                          <Box
                            sx={{
                              position: "absolute",
                              top: bandBottomPx - 2,
                              left: bandLeftPx,
                              width: bandWidthPx,
                              transform: "translateY(-100%)",
                              "--subtotal-x-shift": `${subtotalAlign}px`,
                              "--subtotal-amount-x-shift": `${subtotalAmountAlign}px`,
                              "--grand-total-x-shift": `${grandTotalAlign}px`,
                              zIndex: 1,
                            }}
                          >
                            {renderSlot(bandTopFooter, currentPage - 1)}
                          </Box>
                        )}

                        {/* Below-guide footer: per-page subtotal, or grand totals on last page */}
                        {bandFooter && (
                          <Box
                            sx={{
                              position: "absolute",
                              top: bandBottomPx + 5,
                              left: bandLeftPx,
                              width: bandWidthPx,
                              "--subtotal-x-shift": `${subtotalAlign}px`,
                              "--subtotal-amount-x-shift": `${subtotalAmountAlign}px`,
                              "--grand-total-x-shift": `${grandTotalAlign}px`,
                              zIndex: 1,
                            }}
                          >
                            {renderSlot(bandFooter, currentPage - 1)}
                          </Box>
                        )}
                      </>
                    ) : (
                      <Box
                        sx={{
                          height: sliceHeightForPage(currentPage - 1),
                          overflow: "hidden",
                          position: "relative",
                          "--qty-x-shift": `${qtyAlign}px`,
                          "--item-x-shift": `${itemAlign}px`,
                            "--qty-guide-delta": `${qtyGuideDeltaPx}px`,
                          "--unit-price-x-shift": `${priceAlign.unit}px`,
                          "--total-price-x-shift": `${priceAlign.total}px`,
                        }}
                      >
                        <Box
                          ref={contentRef}
                          sx={{
                            transform: `translateY(-${(currentPage - 1) * usablePageHeight}px)`,
                          }}
                        >
                          {children}
                        </Box>
                      </Box>
                    )}

                    <Box
                      ref={footerRef}
                      sx={{
                        mb: footer ? `${marginValues.footer}mm` : 0,
                        "--grand-total-x-shift": `${grandTotalAlign}px`,
                      }}
                    >
                      {footer}
                    </Box>
                    {systemGeneratedStamp}
                  </Box>
                </Box>
              </ThemeProvider>
            )}
          </Box>
        </Box>

        <Box
          sx={{
            position: "fixed",
            top: 0,
            left: "-10000px",
            width: `${PRINT_W_MM}mm`,
          }}
        >
          <ThemeProvider theme={lightTheme}>
            <div
              ref={printRef}
              style={{
                width: `${PRINT_W_MM}mm`,
                filter: colorMode === "grayscale" ? "grayscale(1)" : "none",
                background: "#ffffff",
                color: "#1E293B",
                colorScheme: "light",
                // Guide drags are measured on the preview page and published
                // as CSS variables. The print node is a SEPARATE tree, so it
                // must carry the same variables or every shift falls back to
                // 0px and printed output ignores the dragged guides.
                ...footerYVars,
                ...chequeGuideVars,
              }}
            >
              <div
                style={{
                  marginTop: header ? `${marginValues.header}mm` : undefined,
                }}
              >
                {header}
              </div>
              {bandMode ? (
                Array.from({ length: totalPages }, (_, i) => (
                  <div
                    key={i}
                    style={{
                      position: "relative",
                      width: `${PRINT_W_MM}mm`,
                      height: `${PRINT_H_MM}mm`,
                      boxSizing: "border-box",
                      overflow: "hidden",
                      breakAfter: i < totalPages - 1 ? "page" : "auto",
                      pageBreakAfter: i < totalPages - 1 ? "always" : "auto",
                    }}
                  >
                    {/* Non-paged header portion — repeated on every page */}
                    <div
                      style={{
                        position: "absolute",
                        top: `${
                          headerFollowsContentGuide && headerGuideMm !== null
                            ? headerGuideMm
                            : marginValues.top
                        }mm`,
                        left: `${marginValues.left}mm`,
                        right: `${marginValues.right}mm`,
                        transform:
                          headerFollowsContentGuide && headerGuideMm !== null
                            ? `translateY(calc(-100% + ${HEADER_GUIDE_GAP_PX}px))`
                            : undefined,
                      }}
                    >
                      {children}
                    </div>
                    {aoRow && aoGuideMm !== null && (
                      <div
                        style={{
                          position: "absolute",
                          top: `${aoGuideMm}mm`,
                          left: `${marginValues.left}mm`,
                          right: `${marginValues.right}mm`,
                          transform: "translateY(-50%)",
                          "--qty-x-shift": `${qtyAlign}px`,
                          "--qty-guide-delta": `${qtyGuideDeltaPx}px`,
                          ...aoFieldShiftVars,
                        }}
                      >
                        {aoRow}
                      </div>
                    )}
                    {subHeaderRows.map(
                      (row, idx) =>
                        row && subGuidePositions[idx] !== undefined ? (
                          <div
                            key={idx}
                            style={{
                              position: "absolute",
                              top: `${subGuidePositions[idx]}mm`,
                              left: `${marginValues.left}mm`,
                              right: `${marginValues.right}mm`,
                              transform: "translateY(-50%)",
                              "--client-x-shift": `${clientXShiftPx}px`,
                              "--date-x-shift": `${dateAlign}px`,
                                  "--dash-x-shift": `${dashAlign}px`,
                            }}
                          >
                            {row}
                          </div>
                        ) : null,
                    )}
                    {/* Paged rows inside the guide window */}
                    <div
                      style={{
                        position: "absolute",
                        top: `${activeWindow.top}mm`,
                        left: `${marginValues.left}mm`,
                        right: `${marginValues.right}mm`,
                        height: sliceHeightForPage(i),
                        overflow: "hidden",
                        "--qty-x-shift": `${qtyAlign}px`,
                        "--item-x-shift": `${itemAlign}px`,
                            "--qty-guide-delta": `${qtyGuideDeltaPx}px`,
                        "--unit-price-x-shift": `${priceAlign.unit}px`,
                        "--total-price-x-shift": `${priceAlign.total}px`,
                      }}
                    >
                      <div
                        style={{
                          transform: `translateY(-${pageOffset(i)}px)`,
                        }}
                      >
                        {pagedChildren}
                      </div>
                    </div>
                    {bandTopFooter && i === totalPages - 1 && (
                      <div
                        style={{
                          position: "absolute",
                          top: `calc(${activeWindow.bottom}mm - 2px)`,
                          left: `${marginValues.left}mm`,
                          right: `${marginValues.right}mm`,
                          transform: "translateY(-100%)",
                          "--subtotal-x-shift": `${subtotalAlign}px`,
                              "--subtotal-amount-x-shift": `${subtotalAmountAlign}px`,
                              "--grand-total-x-shift": `${grandTotalAlign}px`,
                        }}
                      >
                        {renderSlot(bandTopFooter, i)}
                      </div>
                    )}
                    {bandFooter && (
                      <div
                        style={{
                          position: "absolute",
                          top: `calc(${activeWindow.bottom}mm + 5px)`,
                          left: `${marginValues.left}mm`,
                          right: `${marginValues.right}mm`,
                          "--subtotal-x-shift": `${subtotalAlign}px`,
                              "--subtotal-amount-x-shift": `${subtotalAmountAlign}px`,
                              "--grand-total-x-shift": `${grandTotalAlign}px`,
                        }}
                      >
                        {renderSlot(bandFooter, i)}
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <>
                  {children}
                  <div
                    style={{
                      marginBottom: footer
                        ? `${marginValues.footer}mm`
                        : undefined,
                      "--grand-total-x-shift": `${grandTotalAlign}px`,
                    }}
                  >
                    {footer}
                  </div>
                  {systemGeneratedStamp}
                </>
              )}
            </div>
          </ThemeProvider>
        </Box>
        {/* The hidden PDF pages must stay mounted while they are being
            captured — the confirmation dialog (and now the export
            animation that follows it) keeps them alive; unmounting
            mid-capture produces detached nodes and invalid PNGs. */}
        {(pdfConfirmOpen || pdfBusy || exportAnimOpen) && (
          <Box
            sx={{
              position: "fixed",
              top: 0,
              left: "-10000px",
              width: `${PRINT_W_MM}mm`,
            }}
          >
            <ThemeProvider theme={lightTheme}>
              {Array.from({ length: totalPages }, (_, i) => i).map((i) => {
                const sliceH = sliceHeightForPage(i);
                return (
                  <div
                    key={i}
                    ref={(el) => {
                      pdfPageRefs.current[i] = el;
                    }}
                    style={{
                      width: `${PRINT_W_MM}mm`,
                      height: `${PRINT_H_MM}mm`,
                      boxSizing: "border-box",
                      padding: bandMode ? 0 : marginCss,
                      position: bandMode ? "relative" : undefined,
                      filter:
                        colorMode === "grayscale" ? "grayscale(1)" : "none",
                      background: "#ffffff",
                      color: "#1E293B",
                      colorScheme: "light",
                      display: "flex",
                      flexDirection: "column",
                      // Same guide-driven offsets as the preview page — the
                      // PDF capture tree is separate from it.
                      ...footerYVars,
                      ...chequeGuideVars,
                    }}
                  >
                    <div
                      style={{
                        marginTop: header ? `${marginValues.header}mm` : undefined,
                      }}
                    >
                      {header}
                    </div>
                    {bandMode ? (
                      <>
                        <div
                          style={{
                            position: "absolute",
                            top: `${
                              headerFollowsContentGuide && headerGuideMm !== null
                                ? headerGuideMm
                                : marginValues.top
                            }mm`,
                            left: `${marginValues.left}mm`,
                            right: `${marginValues.right}mm`,
                            transform:
                              headerFollowsContentGuide && headerGuideMm !== null
                                ? `translateY(calc(-100% + ${HEADER_GUIDE_GAP_PX}px))`
                                : undefined,
                          }}
                        >
                          {children}
                        </div>
                        {aoRow && aoGuideMm !== null && (
                          <div
                            style={{
                              position: "absolute",
                              top: `${aoGuideMm}mm`,
                              left: `${marginValues.left}mm`,
                              right: `${marginValues.right}mm`,
                              transform: "translateY(-50%)",
                              "--client-x-shift": `${clientXShiftPx}px`,
                              "--date-x-shift": `${dateAlign}px`,
                                  "--dash-x-shift": `${dashAlign}px`,
                              "--qty-x-shift": `${qtyAlign}px`,
                              "--qty-guide-delta": `${qtyGuideDeltaPx}px`,
                              ...aoFieldShiftVars,
                            }}
                          >
                            {aoRow}
                          </div>
                        )}
                        {subHeaderRows.map(
                          (row, idx) =>
                            row && subGuidePositions[idx] !== undefined ? (
                              <div
                                key={idx}
                                style={{
                                  position: "absolute",
                                  top: `${subGuidePositions[idx]}mm`,
                                  left: `${marginValues.left}mm`,
                                  right: `${marginValues.right}mm`,
                                  transform: "translateY(-50%)",
                                }}
                              >
                                {row}
                              </div>
                            ) : null,
                        )}
                        <div
                          style={{
                            position: "absolute",
                            top: `${activeWindow.top}mm`,
                            left: `${marginValues.left}mm`,
                            right: `${marginValues.right}mm`,
                            height: sliceH,
                            overflow: "hidden",
                            "--qty-x-shift": `${qtyAlign}px`,
                            "--item-x-shift": `${itemAlign}px`,
                            "--qty-guide-delta": `${qtyGuideDeltaPx}px`,
                            "--unit-price-x-shift": `${priceAlign.unit}px`,
                            "--total-price-x-shift": `${priceAlign.total}px`,
                          }}
                        >
                          <div
                            style={{
                              transform: `translateY(-${pageOffset(i)}px)`,
                            }}
                          >
                            {pagedChildren}
                          </div>
                        </div>
                        {bandTopFooter && i === totalPages - 1 && (
                          <div
                            style={{
                              position: "absolute",
                              top: `calc(${activeWindow.bottom}mm - 2px)`,
                              left: `${marginValues.left}mm`,
                              right: `${marginValues.right}mm`,
                              transform: "translateY(-100%)",
                              "--subtotal-x-shift": `${subtotalAlign}px`,
                              "--subtotal-amount-x-shift": `${subtotalAmountAlign}px`,
                              "--grand-total-x-shift": `${grandTotalAlign}px`,
                            }}
                          >
                            {renderSlot(bandTopFooter, i)}
                          </div>
                        )}
                        {bandFooter && (
                          <div
                            style={{
                              position: "absolute",
                              top: `calc(${activeWindow.bottom}mm + 5px)`,
                              left: `${marginValues.left}mm`,
                              right: `${marginValues.right}mm`,
                              "--subtotal-x-shift": `${subtotalAlign}px`,
                              "--subtotal-amount-x-shift": `${subtotalAmountAlign}px`,
                              "--grand-total-x-shift": `${grandTotalAlign}px`,
                            }}
                          >
                            {renderSlot(bandFooter, i)}
                          </div>
                        )}
                      </>
                    ) : (
                      <div
                        style={{
                          height: sliceH,
                          overflow: "hidden",
                          position: "relative",
                        }}
                      >
                        <div
                          style={{
                            transform: `translateY(-${i * usablePageHeight}px)`,
                          }}
                        >
                          {children}
                        </div>
                      </div>
                    )}
                    {!bandMode && (
                      <div
                        style={{
                          marginBottom: footer
                            ? `${marginValues.footer}mm`
                            : undefined,
                          "--grand-total-x-shift": `${grandTotalAlign}px`,
                        }}
                      >
                        {footer}
                      </div>
                    )}
                    {!bandMode && showSystemGenerated && (
                      <div
                        style={{
                          marginTop: 4,
                          width: "100%",
                          textAlign: "center",
                          fontSize: "8.5px",
                          fontWeight: 300,
                          fontStyle: "italic",
                          color: "#64748B",
                          lineHeight: 1.4,
                        }}
                      >
                        System Generated at {generatedAt}
                      </div>
                    )}
                  </div>
                );
              })}
            </ThemeProvider>
          </Box>
        )}
      </Box>

      {(() => {
        const panel = (
          <PrintPreviewRightPanel
            open={panelOpen}
            onClose={() => {
              setPanelOpen(false);
              setViewMode("normal");
            }}
            paperSize={paperSize}
            setPaperSize={setPaperSize}
            paperSizes={PAPER_SIZES}
            orientation={orientation}
            setOrientation={setOrientation}
            margin={margin}
            setMargin={setMargin}
            margins={MARGINS}
            customMargins={customMargins}
            setCustomMargins={setCustomMargins}
            colorMode={colorMode}
            setColorMode={setColorMode}
            showCheckActual={Boolean(previewOverlay)}
            checkActual={checkActual}
            setCheckActual={setCheckActual}
            showRuler={showRuler}
            setShowRuler={setShowRuler}
            hideGuideLines={hideGuideLines}
            setHideGuideLines={setHideGuideLines}
            dragEnabled={dragEnabled}
            onToggleDrag={() => setDragEnabled((v) => !v)}
            onPrint={() => {
              if (viewMode !== "print") setViewMode("print");
              // Refresh the main document's @page rule before printing so
              // browser-native Ctrl+P and copied-global styles use the same
              // margins as the preview menu.
              syncPageStyleTag();
              handlePrint();
            }}
            onSavePdf={() => {
              if (viewMode !== "print") setViewMode("print");
              setPdfConfirmOpen(true);
            }}
            pdfBusy={pdfBusy}
            pdfFileName={pdfFileName}
            onCopyImage={handleCopyImage}
            copyBusy={copyBusy}
            copied={copied}
            scale={scale}
            onZoomChange={setScale}
            onZoomIn={zoomIn}
            onZoomOut={zoomOut}
          />
        );
        return portalTarget ? createPortal(panel, portalTarget) : panel;
      })()}

      {pdfConfirmOpen && pdfConfirmStyle && (
        <ModalContainer
          open={pdfConfirmOpen}
          handleClose={() => {
            if (!pdfBusy) setPdfConfirmOpen(false);
          }}
          contentOnly
          disableBackdropClick
          width={{ xs: "90%", sm: 480 }}
        >
          <Box
            sx={{
              borderRadius: 3,
              overflow: "hidden",
              bgcolor: base.slate.outerBg,
              border: `1px solid ${base.slate.border}`,
            }}
          >
            <Box
              sx={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                background: pdfConfirmStyle.bg,
                px: 3,
                py: 4,
                gap: 2,
                animation: "fadeSlideIn 0.18s ease",
                "@keyframes fadeSlideIn": {
                  from: { opacity: 0, transform: "scale(0.97)" },
                  to: { opacity: 1, transform: "scale(1)" },
                },
              }}
            >
              <Box
                sx={{
                  width: 56,
                  height: 56,
                  borderRadius: "16px",
                  background: base.slate.outerBg,
                  border: `1.5px solid ${pdfConfirmStyle.border}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: `0 4px 16px ${pdfConfirmStyle.dotColor}22`,
                }}
              >
                <pdfConfirmStyle.Icon
                  sx={{ fontSize: "1.4rem", color: pdfConfirmStyle.iconColor }}
                />
              </Box>

              <Box sx={{ textAlign: "center" }}>
                <Typography
                  sx={{
                    fontSize: "0.95rem",
                    fontWeight: 800,
                    color: pdfConfirmStyle.color,
                    lineHeight: 1.3,
                    mb: 0.75,
                  }}
                >
                  {pdfConfirmStyle.title}
                </Typography>
                <Typography
                  sx={{
                    fontSize: "0.7rem",
                    color: base.gray.textSecondary,
                    lineHeight: 1.6,
                    maxWidth: 260,
                    mx: "auto",
                  }}
                >
                  {pdfConfirmStyle.desc}
                </Typography>
              </Box>

              <Box
                sx={{
                  display: "flex",
                  gap: 1,
                  width: "100%",
                  maxWidth: 320,
                }}
              >
                <Box
                  onClick={handleGeneratePdf}
                  sx={{
                    flex: 1,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    py: 0.875,
                    borderRadius: "8px",
                    background: pdfConfirmStyle.confirmBg,
                    cursor: pdfBusy ? "wait" : "pointer",
                    opacity: pdfBusy ? 0.7 : 1,
                    transition: "all 0.15s ease",
                    boxShadow: `0 2px 8px ${pdfConfirmStyle.dotColor}44`,
                    "&:hover": {
                      opacity: pdfBusy ? 0.7 : 0.9,
                      transform: pdfBusy ? "none" : "translateY(-0.5px)",
                    },
                    "&:active": {
                      opacity: pdfBusy ? 0.7 : 0.85,
                      transform: "translateY(0)",
                    },
                  }}
                >
                  <Typography
                    sx={{
                      fontSize: "0.72rem",
                      fontWeight: 700,
                      color: base.gray.textOnFill,
                    }}
                  >
                    {pdfBusy ? "Generating…" : pdfConfirmStyle.confirmLabel}
                  </Typography>
                </Box>

                <Box
                  onClick={() => {
                    if (!pdfBusy) setPdfConfirmOpen(false);
                  }}
                  sx={{
                    flex: 1,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    py: 0.875,
                    borderRadius: "8px",
                    background: base.slate.btnBg,
                    border: `0.5px solid ${base.slate.btnBorder}`,
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                    "&:hover": {
                      background: base.slate.btnHoverBg,
                      borderColor: base.slate.border,
                    },
                    "&:active": { opacity: 0.8 },
                  }}
                >
                  <Typography
                    sx={{
                      fontSize: "0.72rem",
                      fontWeight: 700,
                      color: base.slate.btnText,
                    }}
                  >
                    No, cancel
                  </Typography>
                </Box>
              </Box>
            </Box>
          </Box>
        </ModalContainer>
      )}

      {/* THE EXPORT ANIMATION — the same graduated progress + green tick
          the Excel exporter plays. It takes over from the confirmation
          once it is answered Yes, mirrors the PDF generation, and drops
          itself a beat after the file lands. */}
      <ExportSpinnerContent
        open={exportAnimOpen}
        done={exportAnimDone}
        fileName={`${pdfFileName}.pdf`}
      />
    </PrintEditableContext.Provider>
  );
}
