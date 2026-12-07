import React from "react";
import { useNavigate } from "react-router-dom";
import PageLayout from "../../../../../components/layouts/page/content-page/index.jsx";
import BaseButton from "../../../../../components/ui/form/BaseButton.jsx";
import icons from "../../../../../utils/style/iconFormatStyles.jsx";
import PrintPreview from "../../../../../components/ui/print-preview/PrintPreview.jsx";
import EditableCell from "../../../../../components/ui/print-preview/EditableCell.jsx";
import PreviewFormOverlay from "../../../../../components/ui/print-preview/PreviewFormOverlay.jsx";
import { getPrintLayoutProps } from "../../../../../constants/print-preview/defaultPrintLayout.js";
import PrintPreviewPageFooter from "../../../../../components/ui/print-preview/PrintPreviewPageFooter.jsx";
import getThemeColors from "../../../../../utils/style/getThemeColors.js";

// Body ink of the printed document. Read once at module scope: it is PAPER,
// so it is the same colour in both themes (print.ink).
const DOC_INK = getThemeColors(false).print.ink;
import { fmtPHP, fmtQty } from "../../../../../utils/formatters/formatter.js";

const cellSx = {
  border: "none",
  px: 1,
  py: 0.3,
  fontSize: "0.85rem",
  verticalAlign: "top",
  color: DOC_INK,
  fontFamily: "Calibri, Arial, sans-serif",
};

// ---- ADJUST THIS: vertical breathing room between an item row and its
// spec / serial lines. Lower = spec text sits closer to the item name. ----
const ITEM_ROW_HEIGHT = 18;
const ITEM_ROW_BOTTOM_PADDING = 0;
const SPEC_LINE_TOP_PADDING = 0;

const itemRowCellSx = {
  ...cellSx,
  paddingBottom: ITEM_ROW_BOTTOM_PADDING,
};

// Specs/serials are secondary lines — smaller ink and tighter leading than
// the main item row (same as the DR preview).
const specLineCellSx = {
  ...cellSx,
  fontSize: "0.7rem",
  lineHeight: 1.1,
  paddingTop: SPEC_LINE_TOP_PADDING,
  paddingBottom: 0.1,
};

// ---- ADJUST THIS to move the whole Client Info block (Name/TIN/Address/Style) ----
const CLIENT_INFO_BLOCK_OFFSET = {
  top: 82,
  bottom: 0,
  left: 48,
  right: 0,
};

// ---- ADJUST THIS: HiRams' client block sits higher on its pre-printed form ----
// Space above the client nickname. Lower = closer to the top.
const HIRAMS_CLIENT_INFO_BLOCK_OFFSET = { top: 18 };

// ---- ADJUST THIS: space below the 2nd guide line before HiRams' totals ----
const HIRAMS_TOTALS_TOP_GAP = 20;

// A little more breathing room between the first three totals, and a larger
// drop before the final total, on HiRams' form.
const HIRAMS_TOTALS_LINE_GAP = 4;
const HIRAMS_LAST_TOTAL_GAP = 63;

// ---- ADJUST THIS for extra spacing on each individual line inside the block ----
const CLIENT_INFO_LINE_PADDING = {
  top: 10,
  bottom: 0,
  left: 0,
  right: 0,
};

// ---- ADJUST THIS (non-HiRams only): how far right the client block sits ----
const NON_HIRAMS_CLIENT_INFO_LEFT = 60;
const CLIENT_INFO_RIGHT_GAP = 24;
// Negative moves the date / dash column left toward the client text.
const CLIENT_INFO_RIGHT_SHIFT = -96;
const HIRAMS_DATE_RIGHT_SHIFT = -60;
const HIRAMS_DASH_LEFT_SHIFT = 72;

// ---- ADJUST THIS (non-HiRams only): extra space above the Business Style
// line (e.g. "Government") so it drops a little below the address ----
const BUSINESS_STYLE_EXTRA_TOP = 8;

// ---- ADJUST THIS to move the whole AO row (Contact Person / Number / Code) ----
const AO_ROW_OFFSET = {
  top: 19,
  bottom: 0,
  left: 0,
  right: 160,
};
// Each value in the AO row is anchored at its own fixed position, so changing
// one field never moves the others.
const AO_FIELD_LEFT = {
  firstDash: -12,
  secondDash: 96,
  name: 168,
  number: 360,
  code: 448,
  trailingDash: 560,
  lastDash: 652,
};

const aoFieldSx = (left) => ({
  position: "absolute",
  left,
  top: 0,
  textAlign: "center",
  whiteSpace: "nowrap",
});

// Each AO field follows its own vertical guide.
const aoFirstDashSx = {
  ...aoFieldSx(AO_FIELD_LEFT.firstDash),
  transform: "translateX(var(--qty-guide-delta, 0px))", // 20mm
  color: "var(--ao-first-guide-color, inherit)",
};
const aoSecondDashSx = {
  ...aoFieldSx(AO_FIELD_LEFT.secondDash),
  transform: "translateX(var(--ao-second-x-shift, 0px))", // 47.54mm
  color: "var(--ao-second-guide-color, inherit)",
};
const aoNameSx = {
  ...aoFieldSx(AO_FIELD_LEFT.name),
  fontWeight: 600,
  textTransform: "uppercase",
  transform: "translateX(var(--ao-name-x-shift, 0px))", // 80.47mm
  color: "var(--ao-name-guide-color, inherit)",
};
const aoNumberSx = {
  ...aoFieldSx(AO_FIELD_LEFT.number),
  transform: "translateX(var(--ao-number-x-shift, 0px))", // 117.63mm
  color: "var(--ao-number-guide-color, inherit)",
};
const aoCodeSx = {
  ...aoFieldSx(AO_FIELD_LEFT.code),
  transform: "translateX(var(--ao-code-x-shift, 0px))", // 143.5mm
  color: "var(--ao-code-guide-color, inherit)",
};
const aoTrailingDashSx = {
  ...aoFieldSx(AO_FIELD_LEFT.trailingDash),
  transform: "translateX(var(--ao-trailing-x-shift, 0px))", // 170.55mm
  color: "var(--ao-trailing-guide-color, inherit)",
};
const aoLastDashSx = {
  ...aoFieldSx(AO_FIELD_LEFT.lastDash),
  transform: "translateX(var(--ao-last-x-shift, 0px))", // 194.54mm
  color: "var(--ao-last-guide-color, inherit)",
};

// ---- ADJUST THIS to move the Qty / UOM / Name / Unit Price / Total row ----
const ITEM_ROW_OFFSET = {
  top: 10,
  bottom: 0,
  left: -50,
  right: -24,
};

// ---- These define the qty/UOM column widths so specs & serials line up with the item name ----
const ITEM_COLUMNS = {
  qtyWidth: 40,
  uomWidth: 60,
  unitPriceWidth: 70,
  totalPriceWidth: 80,
  gap: 8,
};

// ---- ADJUST THIS: gap between the qty and UOM values only ----
const QTY_UOM_GAP = 0;

// ---- ADJUST THIS: extra space to the left of the item name and its spec /
// serial lines, so they don't sit flush against the UOM column. Applied to
// both so the spec / serial lines stay aligned under the item name. ----
const ITEM_NAME_LEFT_SPACE = 12;

// ---- ADJUST THIS: cap the spec / serial text width so long lines wrap well
// before the price columns instead of stretching across the whole cell. ----
const SPEC_TEXT_MAX_WIDTH = 300;

// ---- ADJUST THIS: cap the item name width the same way. An auto right margin
// absorbs the leftover space so the price columns stay at the right edge. ----
const ITEM_NAME_MAX_WIDTH = 300;

// ---- ADJUST THIS: tighter leading for item names that wrap to 2+ lines ----
const ITEM_NAME_LINE_HEIGHT = 1.05;

// ---- ADJUST THIS: gap between Unit Cost and Total. Bigger = Unit Cost sits
// further left; the Total column stays pinned to the right edge. ----
const UNIT_COST_RIGHT_GAP = 48;

// HiRams' pre-printed form has a wider QUANTITY column, so its qty number
// sits further right. HIRAMS_ITEM_ROW_LEFT_SHIFT moves the WHOLE item row
// (quantity, UOM, name and specs) left; negative = further left.
const HIRAMS_QTY_WIDTH = 64;
const HIRAMS_ITEM_ROW_LEFT_SHIFT = -10;
// Total horizontal space the name is indented by, within the item row.
const NAME_INDENT =
  ITEM_COLUMNS.qtyWidth +
  ITEM_COLUMNS.gap +
  ITEM_COLUMNS.uomWidth +
  ITEM_COLUMNS.gap;

// ---- ADJUST THIS to move the footer block (Grand Total + signature lines) ----
// Footer is pinned to the bottom of the printed page automatically via
// position: "absolute" on FOOTER_WRAPPER_SX below — these offsets just
// nudge it from that pinned position.
const FOOTER_OFFSET = {
  bottom: 24, // distance from the bottom edge of the page
  left: 32,
  right: 8,
};

// ---- ADJUST THIS to set the page's minimum height, so the footer stays pinned
// to the bottom of the page even when there are only a few items ----
const PAGE_MIN_HEIGHT = 890; // ~A4 height in px at 96dpi; use ~1056 for Letter size

const clientInfoCellSx = {
  ...cellSx,
  paddingTop: CLIENT_INFO_LINE_PADDING.top,
  paddingBottom: CLIENT_INFO_LINE_PADDING.bottom,
  paddingLeft: CLIENT_INFO_LINE_PADDING.left,
  paddingRight: CLIENT_INFO_LINE_PADDING.right,
};

// HiRams' SOLD TO box uses tighter line spacing. Padding (not a negative
// margin) keeps ADDRESS and TIN in sequence instead of stacking on each other.
const hiramsSubLineCellSx = {
  ...clientInfoCellSx,
  paddingTop: 0,
};

const clientInfoBlockWrapperSx = {
  marginTop: CLIENT_INFO_BLOCK_OFFSET.top,
  marginBottom: CLIENT_INFO_BLOCK_OFFSET.bottom,
  marginLeft: CLIENT_INFO_BLOCK_OFFSET.left,
  marginRight: CLIENT_INFO_BLOCK_OFFSET.right,
};

// Non-HiRams forms push the whole SOLD TO block further right; HiRams keeps
// the original left offset above.
const nonHiramsClientInfoBlockWrapperSx = {
  ...clientInfoBlockWrapperSx,
  marginLeft: NON_HIRAMS_CLIENT_INFO_LEFT,
  display: "flex",
  alignItems: "flex-start",
  gap: CLIENT_INFO_RIGHT_GAP,
};

const businessStyleCellSx = {
  ...clientInfoCellSx,
  paddingTop: CLIENT_INFO_LINE_PADDING.top + BUSINESS_STYLE_EXTRA_TOP,
};

const hiramsClientInfoBlockWrapperSx = {
  ...clientInfoBlockWrapperSx,
  marginTop: HIRAMS_CLIENT_INFO_BLOCK_OFFSET.top,
  display: "flex",
  alignItems: "flex-start",
  gap: CLIENT_INFO_RIGHT_GAP,
};

const aoRowWrapperSx = {
  position: "relative",
  height: 22,
  marginTop: AO_ROW_OFFSET.top,
  marginBottom: AO_ROW_OFFSET.bottom,
  marginLeft: AO_ROW_OFFSET.left,
  marginRight: AO_ROW_OFFSET.right,
};

const itemRowWrapperSx = {
  display: "flex",
  alignItems: "flex-start",
  gap: ITEM_COLUMNS.gap,
  marginTop: ITEM_ROW_OFFSET.top,
  marginBottom: ITEM_ROW_OFFSET.bottom,
  marginLeft: ITEM_ROW_OFFSET.left,
  marginRight: ITEM_ROW_OFFSET.right,
};

// Specs/serials share the same left offset as the item row, plus the
// name's indent, so their text starts directly under the item name.
const itemSubLineWrapperSx = {
  display: "flex",
  alignItems: "flex-start",
  marginLeft: ITEM_ROW_OFFSET.left,
  marginRight: ITEM_ROW_OFFSET.right,
};

const itemSubLineSpacerSx = {
  flexShrink: 0,
  width: NAME_INDENT,
};

// Spec / serial text must stay inside its own 3-column cell. As a flex item
// it needs minWidth: 0 (otherwise it refuses to shrink below its longest
// word), and overflowWrap lets even long unbroken serials wrap instead of
// spilling into the price columns.
const itemSubLineTextSx = {
  flex: 1,
  minWidth: 0,
  maxWidth: SPEC_TEXT_MAX_WIDTH,
  overflowWrap: "anywhere",
};

// The page container needs position: relative so the footer (position:
// absolute) anchors to the printed page instead of the viewport, and a
// real minHeight (not "100%") so the footer stays pinned to the true
// bottom of the page even when there's only 1-2 items.
const PAGE_CONTAINER_SX = {
  padding: "24px 32px",
  boxSizing: "border-box",
  position: "relative",
  minHeight: PAGE_MIN_HEIGHT,
};

// In band mode the non-paged header uses a plain wrapper (no min-height) and
// the item rows get only horizontal padding inside the guide band.
const HEADER_WRAPPER_SX = { padding: "24px 32px", boxSizing: "border-box" };
const PAGED_WRAPPER_SX = { padding: "0 32px", boxSizing: "border-box" };

const FOOTER_WRAPPER_SX = {
  marginTop: 4,
  marginLeft: FOOTER_OFFSET.left,
  marginRight: FOOTER_OFFSET.right,
  fontFamily: "Calibri, Arial, sans-serif",
  fontSize: "0.8rem",
  color: DOC_INK,
};

const TABLE_STYLE = {
  width: "100%",
  borderCollapse: "collapse",
  tableLayout: "fixed",
};

const COLGROUP = (
  <colgroup>
    <col style={{ width: "10%" }} />
    <col style={{ width: "40%" }} />
    <col style={{ width: "16%" }} />
    <col style={{ width: "17%" }} />
    <col style={{ width: "17%" }} />
  </colgroup>
);

function Footer({ grandTotal, isHirams = false }) {
  const vatAmount = (grandTotal / 1.12) * 0.12;
  const netOfVat = grandTotal / 1.12;
  const sum = vatAmount + netOfVat;

  return (
    <div
      data-grand-total
      style={{
        ...FOOTER_WRAPPER_SX,
        transform: "translateX(var(--grand-total-x-shift, 0px))",
        color: "var(--total-guide-color, inherit)",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-end",
          gap: isHirams ? HIRAMS_TOTALS_LINE_GAP : 1,
        }}
      >
        <div
          data-footer-amount="0"
          style={{
            fontWeight: 800,
            minWidth: 80,
            textAlign: "right",
            transform: "translateY(var(--footer-line-0-y-shift, 0px))",
          }}
        >
          <EditableCell.Inline
            id="si-total-0"
            initialValue={fmtPHP(grandTotal)}
          />
        </div>
        <div
          data-footer-amount="1"
          style={{
            fontWeight: 800,
            minWidth: 80,
            textAlign: "right",
            transform: "translateY(var(--footer-line-1-y-shift, 0px))",
          }}
        >
          <EditableCell.Inline
            id="si-total-1"
            initialValue={fmtPHP(vatAmount)}
          />
        </div>
        <div
          data-footer-amount="2"
          style={{
            fontWeight: 800,
            minWidth: 80,
            textAlign: "right",
            transform: "translateY(var(--footer-line-2-y-shift, 0px))",
          }}
        >
          <EditableCell.Inline
            id="si-total-2"
            initialValue={fmtPHP(netOfVat)}
          />
        </div>

        <div style={{ height: isHirams ? HIRAMS_LAST_TOTAL_GAP : 50 }} />

        <div
          data-footer-amount="3"
          style={{
            fontWeight: 800,
            minWidth: 80,
            textAlign: "right",
            transform: "translateY(var(--footer-line-3-y-shift, 0px))",
          }}
        >
          <EditableCell.Inline id="si-total-3" initialValue={fmtPHP(sum)} />
        </div>
      </div>
    </div>
  );
}

// Per-page subtotal line. The amount sits in the same right-aligned column as
// the item total amounts (the footer wrapper already matches that right edge).
const SUBTOTAL_LINE_SX = {
  display: "flex",
  alignItems: "flex-end",
  justifyContent: "flex-end",
  gap: 8,
  marginRight: 30,
  fontFamily: "Calibri, Arial, sans-serif",
  fontSize: "0.8rem",
  color: DOC_INK,
};

function SubtotalLine({ pageNumber, amount }) {
  return (
    <div style={SUBTOTAL_LINE_SX}>
      <div
        data-subtotal-label
        style={{
          transform: "translateX(var(--subtotal-x-shift, 0px))",
          color: "var(--unit-guide-color, inherit)",
        }}
      >
        <EditableCell.Inline
          id={`si-subtotal-label-${pageNumber}`}
          initialValue={`Sub-Total Page ${pageNumber}`}
          wide
        />
      </div>
      <div
        data-subtotal-amount
        style={{
          width: ITEM_COLUMNS.totalPriceWidth,
          textAlign: "right",
          fontWeight: 800,
          transform: `translateX(calc(20px + var(--subtotal-amount-x-shift, 0px)))`,
          color: "var(--total-guide-color, inherit)",
        }}
      >
        <EditableCell.Inline
          id={`si-subtotal-amount-${pageNumber}`}
          initialValue={fmtPHP(amount)}
          wide
        />
      </div>
    </div>
  );
}

function SubtotalsList({ subtotals = [] }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-end",
        gap: 2,
      }}
    >
      {subtotals.map((amount, i) => (
        <SubtotalLine key={i} pageNumber={i + 1} amount={amount} />
      ))}
    </div>
  );
}

export default function PreviewSIView({
  clientName,
  clientTIN,
  clientAddress,
  clientBusinessStyle,
  isHirams,
  contactPerson,
  contactNumber,
  code,
  items,
  grandTotal,
  companyId,
  pdfFileName,
}) {
  const navigate = useNavigate();
  const [printControls, setPrintControls] = React.useState(null);
  const todayValue = new Date().toLocaleDateString("en-US");

  const layoutProps = getPrintLayoutProps("SI", companyId);
  const banded = Boolean(layoutProps.contentWindowMm);
  const hasTopGuides = Boolean(layoutProps.topRulerGuides?.length);
  const hasSubGuides = Boolean(layoutProps.subRulerGuides?.length);

  // HiRams item layout: the wider qty column is kept, and the whole row
  // (quantity, UOM, name and specs) is nudged left by one shared offset.
  const qtyWidth = isHirams ? HIRAMS_QTY_WIDTH : ITEM_COLUMNS.qtyWidth;
  const rowLeft =
    ITEM_ROW_OFFSET.left + (isHirams ? HIRAMS_ITEM_ROW_LEFT_SHIFT : 0);
  const itemRowSx = { ...itemRowWrapperSx, marginLeft: rowLeft };
  const nameIndent =
    qtyWidth + ITEM_COLUMNS.gap + ITEM_COLUMNS.uomWidth + ITEM_COLUMNS.gap;
  const subLineWrapperSx = {
    ...itemSubLineWrapperSx,
    marginLeft: rowLeft,
    // Keep the spec / serial block within its cell instead of using the
    // item row's negative right margin (which reaches into the price columns).
    marginRight: 0,
    color: "var(--item-guide-color, inherit)",
    transform: "translateX(var(--item-x-shift, 0px))",
  };
  const subLineSpacerSx = { ...itemSubLineSpacerSx, width: nameIndent };

  // Four grand-total amounts. Below the 2nd guide on the final page, same as
  // every other company.
  const renderTotals = () => (
    <div style={isHirams ? { marginTop: HIRAMS_TOTALS_TOP_GAP } : undefined}>
      <Footer grandTotal={grandTotal} isHirams={isHirams} />
    </div>
  );

  // Below the guide: each non-final page shows only its own subtotal; the
  // final page keeps the four grand-total amounts unchanged.
  const renderBandFooter = ({ pageIndex, totalPages, subtotals }) => {
    if (pageIndex === null || pageIndex === undefined || totalPages <= 1) {
      return renderTotals();
    }
    if (pageIndex < totalPages - 1) {
      return (
        <SubtotalLine
          pageNumber={pageIndex + 1}
          amount={subtotals[pageIndex] ?? 0}
        />
      );
    }
    return renderTotals();
  };

  // Just above the guide on the final page: every page's subtotal, listed.
  const renderBandTopFooter = ({ pageIndex, totalPages, subtotals }) => {
    if (totalPages <= 1 || pageIndex !== totalPages - 1) return null;
    return <SubtotalsList subtotals={subtotals} />;
  };

  // Client info / contact row stay in normal flow above the guide band.
  const headerRows = (
    <table style={TABLE_STYLE}>
      {COLGROUP}
      <tbody>
        {!(banded && hasTopGuides && hasSubGuides) && (
        <tr style={{ height: 22 }}>
          <td colSpan={5} style={cellSx}>
            <div
              style={
                isHirams
                  ? hiramsClientInfoBlockWrapperSx
                  : nonHiramsClientInfoBlockWrapperSx
              }
            >
              <div style={{ flex: 1 }}>
                <div style={clientInfoCellSx}>
                  <EditableCell.Inline
                    id="si-client-0"
                    initialValue={clientName}
                  />
                </div>
                {isHirams ? (
                  <>
                    {clientAddress && (
                      <div style={hiramsSubLineCellSx}>
                        <EditableCell.Inline
                          id="si-client-1"
                          initialValue={clientAddress}
                        />
                      </div>
                    )}
                    {clientTIN && (
                      <div style={hiramsSubLineCellSx}>
                        <EditableCell.Inline
                          id="si-client-2"
                          initialValue={clientTIN}
                        />
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    {clientTIN && (
                      <div style={clientInfoCellSx}>
                        <EditableCell.Inline
                          id="si-client-1"
                          initialValue={clientTIN}
                        />
                      </div>
                    )}
                    {clientAddress && (
                      <div style={clientInfoCellSx}>
                        <EditableCell.Inline
                          id="si-client-2"
                          initialValue={clientAddress}
                        />
                      </div>
                    )}
                  </>
                )}
                {!isHirams && (
                  <div style={businessStyleCellSx}>
                    <EditableCell.Inline
                      id="si-client-3"
                      initialValue={clientBusinessStyle}
                    />
                  </div>
                )}
              </div>
              <div
                style={{
                  transform: `translateX(${
                    isHirams ? HIRAMS_DATE_RIGHT_SHIFT : CLIENT_INFO_RIGHT_SHIFT
                  }px)`,
                }}
              >
                <div style={clientInfoCellSx}>
                  <EditableCell.Inline
                    id="si-client-date"
                    initialValue={todayValue}
                  />
                </div>
                <div
                  style={{
                    ...(isHirams ? hiramsSubLineCellSx : clientInfoCellSx),
                    textAlign: "left",
                    ...(isHirams && {
                      transform: `translateX(-${HIRAMS_DASH_LEFT_SHIFT}px)`,
                    }),
                  }}
                >
                  <EditableCell.Inline id="si-client-dash-1" initialValue="" wide />
                </div>
                {isHirams && (
                  <div
                    style={{
                      ...hiramsSubLineCellSx,
                      textAlign: "left",
                      transform: `translateX(-${HIRAMS_DASH_LEFT_SHIFT}px)`,
                    }}
                  >
                    <EditableCell.Inline id="si-client-dash-2" initialValue="" wide />
                  </div>
                )}
              </div>
            </div>
          </td>
        </tr>
        )}

        <tr style={{ height: 30 }}>
          <td colSpan={5} style={cellSx} />
        </tr>

        {!isHirams && !(banded && hasTopGuides) && (
          <tr style={{ height: 22 }}>
            <td colSpan={5} style={cellSx}>
              <div style={aoRowWrapperSx}>
                <div style={aoFirstDashSx}>
                  <EditableCell.Inline id="si-ao-dash-1" initialValue="" wide />
                </div>
                <div style={aoSecondDashSx}>
                  <EditableCell.Inline id="si-ao-dash-2" initialValue="" wide />
                </div>
                <div style={aoNameSx}>
                  <EditableCell.Inline
                    id="si-ao-name"
                    initialValue={contactPerson}
                  />
                </div>
                <div style={aoNumberSx}>
                  <EditableCell.Inline
                    id="si-ao-number"
                    initialValue={contactNumber}
                  />
                </div>
                <div style={aoCodeSx}>
                  <EditableCell.Inline id="si-ao-code" initialValue={code} />
                </div>
                <div style={aoTrailingDashSx}>
                  <EditableCell.Inline id="si-ao-dash-3" initialValue="" wide />
                </div>
                <div style={aoLastDashSx}>
                  <EditableCell.Inline id="si-ao-dash-4" initialValue="" wide />
                </div>
              </div>
            </td>
          </tr>
        )}

        <tr style={{ height: 20 }}>
          <td colSpan={5} style={cellSx} />
        </tr>
      </tbody>
    </table>
  );

  // In band mode the AO row is its own layer, anchored to the second top guide
  // so it moves independently of the client-info block.
  const aoRowFields = (
    <div style={{ ...aoRowWrapperSx, marginTop: 0 }}>
      <div style={aoFirstDashSx}>
                  <EditableCell.Inline id="si-ao-dash-1" initialValue="" wide />
                </div>
      <div style={aoSecondDashSx}>
                  <EditableCell.Inline id="si-ao-dash-2" initialValue="" wide />
                </div>
      <div style={aoNameSx}>
                  <EditableCell.Inline
                    id="si-ao-name"
                    initialValue={contactPerson}
                  />
                </div>
      <div style={aoNumberSx}>
                  <EditableCell.Inline
                    id="si-ao-number"
                    initialValue={contactNumber}
                  />
                </div>
      <div style={aoCodeSx}>
                  <EditableCell.Inline id="si-ao-code" initialValue={code} />
                </div>
      <div style={aoTrailingDashSx}>
                  <EditableCell.Inline id="si-ao-dash-3" initialValue="" wide />
                </div>
      <div style={aoLastDashSx}>
                  <EditableCell.Inline id="si-ao-dash-4" initialValue="" wide />
                </div>
    </div>
  );

  const aoRowBlock =
    !isHirams && banded && hasTopGuides ? (
      <div style={{ padding: "0 32px", boxSizing: "border-box" }}>
        <table style={TABLE_STYLE}>
          {COLGROUP}
          <tbody>
            <tr style={{ height: 22 }}>
              <td colSpan={5} style={cellSx}>
                {aoRowFields}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    ) : null;

  // In band mode each client-info line is its own layer, anchored to its
  // matching green sub-guide.
  const clientRightCol = (lines, hiramsSub = false, idKey = "value") => (
    <div>
      {lines.map((text, i) => {
        const isDash = idKey.startsWith("dash");
        return (
          <div
            key={i}
            {...(isDash
              ? { "data-dash-col": true }
              : { "data-date-col": true })}
            style={{
              transform: `translateX(var(${
                isDash ? "--dash-x-shift" : "--date-x-shift"
              }, 0px))`,
              color: `var(${isDash ? "--dash-guide-color" : "--date-guide-color"}, inherit)`,
            }}
          >
            <div
              style={
                hiramsSub || (isHirams && isDash)
                  ? {
                      ...hiramsSubLineCellSx,
                      textAlign: "left",
                      paddingTop: 0,
                    }
                  : { ...clientInfoCellSx, textAlign: "left", paddingTop: 0 }
              }
            >
              <EditableCell.Inline
                id={`si-client-right-${idKey}`}
                initialValue={text}
                wide={isDash}
              />
            </div>
          </div>
        );
      })}
    </div>
  );

  const clientLine = (text, cellStyle, right = null, lineIndex = 0) => (
    <div
      style={{
        padding: "0 32px",
        boxSizing: "border-box",
        display: "flex",
        alignItems: "flex-start",
        gap: CLIENT_INFO_RIGHT_GAP,
        marginLeft: isHirams ? 48 : 60,
      }}
    >
      <div
        style={{
          flex: 1,
          color: `var(--client-line-${lineIndex}-color, inherit)`,
          transform: "translateX(var(--client-x-shift, 0px))",
        }}
      >
        <div style={{ ...cellStyle, paddingTop: 0 }}>
          <EditableCell.Inline
            id={`si-client-${lineIndex}`}
            initialValue={text}
          />
        </div>
      </div>
      {right}
    </div>
  );

  const subHeaderRows = banded && hasTopGuides && hasSubGuides
    ? [
        clientLine(
          clientName,
          clientInfoCellSx,
          clientRightCol([todayValue], false, "date"),
          0,
        ),
        isHirams
          ? clientLine(
              clientAddress,
              hiramsSubLineCellSx,
              clientRightCol([""], true, "dash-1"),
              1,
            )
          : clientLine(
              clientTIN,
              clientInfoCellSx,
              clientRightCol([""], false, "dash-1"),
              1,
            ),
        isHirams
          ? clientLine(
              clientTIN,
              hiramsSubLineCellSx,
              clientRightCol([""], true, "dash-2"),
              2,
            )
          : clientLine(clientAddress, clientInfoCellSx, null, 2),
        ...(isHirams
          ? []
          : [clientLine(clientBusinessStyle, businessStyleCellSx, null, 3)]),
      ]
    : [];

  // Item rows, the closing marker and the grand-total footer are the only
  // part placed in (and paginated by) the guide band.
  const itemRows = (
    <>
      <table style={TABLE_STYLE}>
        {COLGROUP}
        <tbody>
          {items.map((item, i) => (
            <React.Fragment key={i}>
              <tr
                data-print-item
                data-print-item-end={
                  item.specLines.length === 0 && item.serials.length === 0
                    ? ""
                    : undefined
                }
                data-print-amount={item.totalPrice}
                style={{ height: ITEM_ROW_HEIGHT }}
              >
                <td colSpan={5} style={itemRowCellSx}>
                  <div style={itemRowSx}>
                    <div
                      data-qty-group
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: QTY_UOM_GAP,
                        color: "var(--qty-guide-color, inherit)",
                        transform: "translateX(var(--qty-x-shift, 0px))",
                      }}
                    >
                      <div
                        style={{
                          width: qtyWidth + ITEM_COLUMNS.uomWidth,
                          flexShrink: 0,
                          textAlign: "center",
                        }}
                      >
                        <EditableCell.Inline
                          id={`si-item-qty-uom-${i}`}
                          initialValue={`${fmtQty(item.itemQty)} ${item.itemUOM}`}
                          wide
                        />
                      </div>
                    </div>
                    <div
                      data-item-name
                      style={{
                        fontWeight: 700,
                        textTransform: "uppercase",
                        flex: `0 0 ${ITEM_NAME_MAX_WIDTH}px`,
                        marginRight: "auto",
                        paddingLeft: ITEM_NAME_LEFT_SPACE,
                        overflowWrap: "anywhere",
                        lineHeight: ITEM_NAME_LINE_HEIGHT,
                        color: "var(--item-guide-color, inherit)",
                        transform: "translateX(var(--item-x-shift, 0px))",
                      }}
                    >
                      <EditableCell.Inline
                        id={`si-item-name-${i}`}
                        initialValue={item.itemName}
                      />
                    </div>
                    <div
                      data-unit-price
                      style={{
                        width: ITEM_COLUMNS.unitPriceWidth,
                        flexShrink: 0,
                        textAlign: "right",
                        marginRight: UNIT_COST_RIGHT_GAP,
                        color: "var(--unit-guide-color, inherit)",
                        transform: "translateX(var(--unit-price-x-shift, 0px))",
                      }}
                    >
                      <EditableCell.Inline
                        id={`si-item-unit-price-${i}`}
                        initialValue={fmtPHP(item.unitPrice)}
                      />
                    </div>
                    <div
                      data-total-price
                      style={{
                        width: ITEM_COLUMNS.totalPriceWidth,
                        flexShrink: 0,
                        textAlign: "right",
                        fontWeight: 700,
                        color: "var(--total-guide-color, inherit)",
                        transform: "translateX(var(--total-price-x-shift, 0px))",
                      }}
                    >
                      <EditableCell.Inline
                        id={`si-item-total-price-${i}`}
                        initialValue={fmtPHP(item.totalPrice)}
                      />
                    </div>
                  </div>
                </td>
              </tr>

              {item.specLines.map((line, li) => (
                <tr
                  key={li}
                  data-print-item-end={
                    li === item.specLines.length - 1 &&
                    item.serials.length === 0
                      ? ""
                      : undefined
                  }
                  style={{ minHeight: 14 }}
                >
                  <td colSpan={3} style={specLineCellSx}>
                    <div style={subLineWrapperSx}>
                      <div style={subLineSpacerSx} />
                      <div
                        style={{
                          ...itemSubLineTextSx,
                          paddingLeft: ITEM_NAME_LEFT_SPACE,
                        }}
                      >
                        <EditableCell.Inline
                          id={`si-item-spec-${i}-${li}`}
                          initialValue={line}
                          wide
                        />
                      </div>
                    </div>
                  </td>
                </tr>
              ))}

              {item.serials.length > 0 && (
                <tr data-print-item-end style={{ minHeight: 14 }}>
                  <td colSpan={3} style={specLineCellSx}>
                    <div style={subLineWrapperSx}>
                      <div style={subLineSpacerSx} />
                      <div
                        style={{
                          ...itemSubLineTextSx,
                          paddingLeft: ITEM_NAME_LEFT_SPACE,
                          fontWeight: 700,
                          fontStyle: "italic",
                        }}
                      >
                        <EditableCell.Inline
                          id={`si-item-serial-${i}`}
                          initialValue={`S/N: ${item.serials.join(", ")}`}
                          wide
                        />
                      </div>
                    </div>
                  </td>
                </tr>
              )}
            </React.Fragment>
          ))}

          <tr style={{ height: 22 }}>
            <td
              colSpan={5}
              style={{
                ...cellSx,
                textAlign: "center",
                fontStyle: "italic",
                fontWeight: 700,
              }}
            >
              ***nothing follows***
            </td>
          </tr>
        </tbody>
      </table>

      {!banded && renderTotals()}
    </>
  );

  const footerLActions = (
    <BaseButton
      label="Back"
      icon={icons.back}
      onClick={() => navigate(-1)}
      actionColor="back"
    />
  );

  return (
    <PageLayout
      title="Sales Invoice Preview"
      subtitle="Quick overview"
      upDownIndicator={false}
      footerLActions={
        printControls?.viewMode === "print" ? (
          <PrintPreviewPageFooter printControls={printControls} side="left" />
        ) : (
          footerLActions
        )
      }
      footerRActions={<PrintPreviewPageFooter printControls={printControls} />}
    >
      <PrintPreview
        {...layoutProps}
        pagedChildren={
          banded ? <div style={PAGED_WRAPPER_SX}>{itemRows}</div> : null
        }
        bandFooter={banded ? renderBandFooter : null}
        bandTopFooter={banded ? renderBandTopFooter : null}
        headerFollowsContentGuide={Boolean(layoutProps.topRulerGuides?.length)}
        aoRow={aoRowBlock}
        subHeaderRows={subHeaderRows}
        onExport={() => console.log("wire up export")}
        onControlsReady={setPrintControls}
        hideHeaderControls={true}
        showSystemGenerated={false}
        previewOverlay={<PreviewFormOverlay companyId={companyId} docType="CSI" />}
        pdfFileName={pdfFileName}>
        <div style={banded ? HEADER_WRAPPER_SX : PAGE_CONTAINER_SX}>
          {headerRows}
          {!banded && itemRows}
        </div>
      </PrintPreview>
    </PageLayout>
  );
}
