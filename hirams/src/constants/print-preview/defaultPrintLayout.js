/**
 * Default print layout for each printable document.
 *
 *   paperSize   → a key of PrintPreview's PAPER_SIZES  (A4 | Letter | Legal | 8.5x13)
 *   orientation → "portrait" | "landscape"
 *   margin      → a key of PrintPreview's MARGINS     (Normal | Narrow | Wide)
 *
 * Keys below are the document names used by the preview pages.
 */
export const DEFAULT_PRINT_LAYOUT = {
  // Disbursement Voucher — standard sheet, portrait.
  Voucher: {
    paperSize: "A4",
    orientation: "portrait",
    margin: "Narrow",
  },

  // Purchase Order — standard sheet, portrait.
  PO: {
    paperSize: "A4",
    orientation: "portrait",
    margin: "Narrow",
  },

  // Cheque — laid out across the width of pre-printed cheque stock.
  Cheque: {
    paperSize: "Letter",
    orientation: "landscape",
    margin: "Custom",
  },

  // BIR Form 2307 — Certificate of Creditable Tax Withheld at Source.
  // Folio (8.5×13), portrait, narrow margins. No preview ruler guides.
  // NOTE: PAPER_SIZES keys are exact — "8.5x13" (no spaces), not "8.5 x 13".
  "2307": {
    paperSize: "8.5x13",
    orientation: "portrait",
    margin: "Narrow",
  },

  // Delivery Receipt — standard sheet, portrait.
  DR: {
    paperSize: "Letter",
    orientation: "portrait",
    margin: "Normal",
  },

  // Sales Invoice — standard sheet, portrait.
  SI: {
    paperSize: "Letter",
    orientation: "portrait",
    margin: "Normal",
  },

  // Pricing — standard sheet, portrait.
  Pricing: {
    paperSize: "A4",
    orientation: "portrait",
    margin: "Narrow",
  },
};

/** Generic sheet setup, used when a caller names no document. */
export const FALLBACK_PRINT_LAYOUT = {
  paperSize: "A4",
  orientation: "portrait",
  margin: "Normal",
};

/**
 * PREVIEW-ONLY guides (they never appear in print / PDF / copied image).
 * All values are millimetres measured from the page edge. Keys are
 * `<companyId>-<docType>` — the same scheme as the blank-form overlay.
 * Each array is ORDERED: the index decides which piece of content snaps to it.
 */

/**
 * BAND guides — horizontal, from the TOP of the page.
 * [0] = top of the item/spec band (where item rows start)
 * [1] = bottom of the band (where the footer / grand totals start)
 * Only the first two values form the pagination band; extra values in other
 * arrays are NOT part of it.
 */
export const PREVIEW_RULER_GUIDES = {
  "3-DR": [104.4, 231],
  "3-SI": [104.4, 198.5],
  "2-DR": [107, 231],
  "2-SI": [104.4, 198.5],
  "1-DR": [49.5, 212.4],
  "1-SI": [49.5, 205],
};

/**
 * VERTICAL guides — from the LEFT of the page. These control the X position
 * of the columns/labels listed below. Order matters.
 *
 * NON-HIRAMS (companies 2 & 3):
 *  [0] qty + UOM group (centre of the pair)
 *  [1] item name + spec lines          [2] AO 1st dash (after qty/UOM)
 *  [3] AO name                         [4] AO number
 *  [5] AO transaction code            [6] AO next dash
 *  [7] AO last dash                   [8] date column
 *  [9] unit price (SI only)           [10] total price (SI only)
 *
 * HIRAMS (company 1):
 *  [0] qty + UOM (centre)  [1] client nickname  [2] item name + specs
 *  [3] unit price         [4] total price      [5] dashes under the date
 *  [6] date column
 */
export const PREVIEW_RULER_GUIDES_VERTICAL = {
  "3-DR": [22.23, 36.41, 47.54, 80.47, 117.63, 143.5, 170.55, 194.54, 153.14],
  "3-SI": [
    22.23, 36.41, 47.54, 80.47, 117.63, 143.5, 170.55, 194.54, 153.14, 173, 203,
  ],
  "2-DR": [22.23, 36.41, 47.54, 80.47, 117.63, 143.5, 170.55, 194.54, 153.14],
  "2-SI": [
    22.23, 36.41, 47.54, 80.47, 117.63, 143.5, 170.55, 194.54, 153.14, 173, 203,
  ],
  "1-DR": [28.2, 33.54, 44.55],
  "1-SI": [28.2, 33.54, 44.55, 168.38, 202.24, 172.02, 178.26],
};

/**
 * TOP guides — horizontal, from the TOP of the page. They anchor whole
 * header blocks (the content follows when the line is dragged).
 * NON-HIRAMS: [0] client block (nickname/TIN/address/business style + date),
 *             [1] the AO row.
 * HIRAMS:     [0] client block only (there is no AO row on HiRams forms).
 */
export const PREVIEW_RULER_GUIDES_TOP = {
  "3-DR": [74.7, 90.9],
  "3-SI": [74.7, 90.9],
  "2-DR": [74.7, 90.9],
  "2-SI": [74.7, 90.9],
  "1-DR": [42.2],
  "1-SI": [42.2],
};

/**
 * BOTTOM guides — horizontal footer lines. One value per grand-total amount,
 * IN DISPLAY ORDER: [0] grand total, [1] VAT, [2] net of VAT, [3] sum.
 * These lines are shown ONLY on the last page (also on page 1 when there is a
 * single page). Empty for companies without a bottom footer guide.
 */
export const PREVIEW_RULER_GUIDES_BOT = {
  "3-SI": [203.44, 209.11, 214.11, 233],
  "2-SI": [203.44, 209.11, 214.11, 233],
  "1-SI": [215.45, 221.68, 226.54, 250.38],
};

/**
 * GREEN sub-guides — horizontal, one per individual client-info text row.
 * NON-HIRAMS: [0] nickname [1] TIN [2] address [3] business style.
 * HIRAMS:     [0] nickname [1] address [2] TIN.
 * Hovering one colours its matching text line green.
 */
export const TOP_SUB_RULERS_GUIDE = {
  "3-DR": [45.7, 54.6, 62.8, 71.7],
  "3-SI": [45.7, 54.6, 62.8, 71.7],
  "2-DR": [45.7, 54.6, 62.8, 71.7],
  "2-SI": [45.7, 54.6, 62.8, 71.7],
  "1-DR": [28.2, 33.5, 39.4],
  "1-SI": [28.2, 33.5, 39.4],
};
/**
 * CHEQUE-specific guides (cheques have no company id, so they are keyed by
 * document type only). Horizontal values are mm from the TOP of the page and
 * map to [0] date row, [1] payee / amount row, [2] amount-in-words row.
 * Vertical values are mm from the LEFT:
 * [0] amount (189.95)  [1] date month (155.07)
 * [2] date day (167.90) [3] date year (185.68)
 * [4] supplier / payee name + amount-in-words left edge (26.33)
 */
export const CHEQUE_SUB_RULERS_GUIDE = {
  CHEQUE: [131.52, 140, 147.73],
};
export const CHEQUE_SUB_RULERS_GUIDE_VERTICAL = {
  CHEQUE: [187.24, 153.60, 165.67, 182.77,26.33],
};
/**
 * Paged rows are confined to the vertical band between the two band guides
 * (mm from the page top). No guides → no band → the normal page-margin
 * pagination applies.
 */
export const getContentWindow = (guides) =>
  guides.length >= 2 ? { top: guides[0], bottom: guides[1] } : null;

/** @returns {number[]} top (client-info) guide positions in mm */
export const getTopRulerGuides = (documentType, companyId) => {
  if (companyId === null || companyId === undefined || companyId === "")
    return [];
  const key = `${String(companyId).trim()}-${String(documentType ?? "")
    .trim()
    .toUpperCase()}`;
  return PREVIEW_RULER_GUIDES_TOP[key] ?? [];
};

/** @returns {number[]} green per-row guide positions in mm */
export const getTopSubRulerGuides = (documentType, companyId) => {
  if (companyId === null || companyId === undefined || companyId === "")
    return [];
  const key = `${String(companyId).trim()}-${String(documentType ?? "")
    .trim()
    .toUpperCase()}`;
  return TOP_SUB_RULERS_GUIDE[key] ?? [];
};

/** @returns {number[]} vertical guide positions in mm from the page left */
export const getVerticalRulerGuides = (documentType, companyId) => {
  if (companyId === null || companyId === undefined || companyId === "")
    return [];
  const key = `${String(companyId).trim()}-${String(documentType ?? "")
    .trim()
    .toUpperCase()}`;
  return PREVIEW_RULER_GUIDES_VERTICAL[key] ?? [];
};

/** @returns {number[]} bottom (footer) guide positions in mm */
export const getBottomRulerGuides = (documentType, companyId) => {
  if (companyId === null || companyId === undefined || companyId === "")
    return [];
  const key = `${String(companyId).trim()}-${String(documentType ?? "")
    .trim()
    .toUpperCase()}`;
  return PREVIEW_RULER_GUIDES_BOT[key] ?? [];
};

/** @returns {number[]} cheque horizontal row guides in mm */
export const getChequeSubRulerGuides = (documentType) =>
  String(documentType ?? "")
    .trim()
    .toUpperCase() === "CHEQUE"
    ? (CHEQUE_SUB_RULERS_GUIDE.CHEQUE ?? [])
    : [];

/** @returns {number[]} cheque vertical column guides in mm */
export const getChequeVerticalRulerGuides = (documentType) =>
  String(documentType ?? "")
    .trim()
    .toUpperCase() === "CHEQUE"
    ? (CHEQUE_SUB_RULERS_GUIDE_VERTICAL.CHEQUE ?? [])
    : [];

/** @returns {number[]} guide positions in mm (empty when none are configured) */
export const getRulerGuides = (documentType, companyId) => {
  if (companyId === null || companyId === undefined || companyId === "")
    return [];
  const key = `${String(companyId).trim()}-${String(documentType ?? "")
    .trim()
    .toUpperCase()}`;
  return PREVIEW_RULER_GUIDES[key] ?? [];
};

/**
 * The `default*` props PrintPreview takes, plus the company-specific ruler
 * guides, for one document type. An unknown type falls back to the generic
 * sheet setup.
 *
 *   <PrintPreview {...getPrintLayoutProps("SI")} ... />
 */
export const getPrintLayoutProps = (documentType, companyId) => {
  const layout = DEFAULT_PRINT_LAYOUT[documentType] ?? FALLBACK_PRINT_LAYOUT;
  const rulerGuides = getRulerGuides(documentType, companyId);
  const topRulerGuides = getTopRulerGuides(documentType, companyId);
  const subRulerGuides = getTopSubRulerGuides(documentType, companyId);
  const verticalRulerGuides = getVerticalRulerGuides(documentType, companyId);
  const botRulerGuides = getBottomRulerGuides(documentType, companyId);
  const chequeSubRulerGuides = getChequeSubRulerGuides(documentType);
  const chequeVerticalRulerGuides = getChequeVerticalRulerGuides(documentType);

  return {
    defaultPaperSize: layout.paperSize,
    defaultOrientation: layout.orientation,
    defaultMargin: layout.margin,
    rulerGuides,
    topRulerGuides,
    subRulerGuides,
    verticalRulerGuides,
    botRulerGuides,
    chequeSubRulerGuides,
    chequeVerticalRulerGuides,
    contentWindowMm: getContentWindow(rulerGuides),
  };
};

export default DEFAULT_PRINT_LAYOUT;
