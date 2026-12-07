import React from "react";
import { useNavigate } from "react-router-dom";
import { fmtQty } from "../../../../../utils/formatters/formatter.js";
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

const cellSx = {
  border: "none",
  px: 1,
  py: 0.3,
  fontSize: "0.85rem",
  verticalAlign: "top",
  color: DOC_INK,
  fontFamily: "Calibri, Arial, sans-serif",
};

// ---- ADJUST THIS to move the whole Client Info block (Name/TIN/Address/Style) ----
// Kept in sync with the SI preview so the SOLD TO block lands in the same spot.
const CLIENT_INFO_BLOCK_OFFSET = {
  top: 82,
  bottom: 0,
  left: 48,
  right: 0,
};

// ---- ADJUST THIS: HiRams' SOLD TO box sits higher on its pre-printed form ----
// This is the space above the client nickname. Lower value = nickname closer
// to the top. Other companies keep CLIENT_INFO_BLOCK_OFFSET above.
// Matches the SI preview's HiRams offset (PGOM / address / TIN block).
const HIRAMS_CLIENT_INFO_BLOCK_OFFSET = { top: 18 };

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

// HiRams' pre-printed SOLD TO box has tighter line spacing. Pulling each
// sub-line up with a negative margin makes them stack on each other, so the
// spacing is tightened with paddingTop instead (see hiramsSubLineCellSx).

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

// ---- ADJUST THIS to move the Qty / UOM / Name row for each item ----
const ITEM_ROW_OFFSET = {
  top: 10,
  bottom: 0,
  left: -55,
  right: 0,
};

// ---- These define the qty/UOM column widths so specs & serials can line up ----
// with the item name. Adjust here if you resize the qty/UOM columns above.
const ITEM_COLUMNS = {
  qtyWidth: 40,
  uomWidth: 60,
  gap: 8,
};

// ---- ADJUST THIS: gap between the qty and UOM values only ----
const QTY_UOM_GAP = 0;

// HiRams' pre-printed form has a wider QUANTITY column, so its qty number
// sits further right than on the other companies' forms.
const HIRAMS_QTY_WIDTH = 64;

// HiRams' item name AND its spec / serial lines shift together. Lower = they
// sit further left; the qty number and UOM keep their fixed positions.
const HIRAMS_ITEM_ROW_LEFT_SHIFT = 10;
// Total horizontal space the name is indented by, within the item row.
const NAME_INDENT =
  ITEM_COLUMNS.qtyWidth +
  ITEM_COLUMNS.gap +
  ITEM_COLUMNS.uomWidth +
  ITEM_COLUMNS.gap;

// Specs/serials are secondary lines, so they use a smaller ink and tighter
// leading than the main item row.
const specLineCellSx = {
  ...cellSx,
  fontSize: "0.7rem",
  lineHeight: 1.1,
  py: 0.1,
};

const clientInfoCellSx = {
  ...cellSx,
  paddingTop: CLIENT_INFO_LINE_PADDING.top,
  paddingBottom: CLIENT_INFO_LINE_PADDING.bottom,
  paddingLeft: CLIENT_INFO_LINE_PADDING.left,
  paddingRight: CLIENT_INFO_LINE_PADDING.right,
};

// HiRams' pre-printed SOLD TO box has tighter line spacing, so its ADDRESS and
// TIN lines sit higher than the other companies' forms.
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

// Subsequent items sit right under the previous item's specs, so they use a
// much smaller top gap than the first item.
const itemRowWrapperTightSx = {
  ...itemRowWrapperSx,
  marginTop: 10,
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

const TABLE_STYLE = {
  width: "100%",
  borderCollapse: "collapse",
  tableLayout: "fixed",
};

const COLGROUP = (
  <colgroup>
    <col style={{ width: "12%" }} />
    <col style={{ width: "48%" }} />
    <col style={{ width: "20%" }} />
    <col style={{ width: "20%" }} />
  </colgroup>
);

export default function PreviewDRView({
  clientName,
  clientTIN,
  clientAddress,
  clientBusinessStyle,
  isHirams,
  contactPerson,
  contactNumber,
  code,
  items,
  companyId,
  pdfFileName,
}) {
  const navigate = useNavigate();
  const [printControls, setPrintControls] = React.useState(null);
  const todayValue = new Date().toLocaleDateString("en-US");

  const layoutProps = getPrintLayoutProps("DR", companyId);
  const banded = Boolean(layoutProps.contentWindowMm);
  const hasTopGuides = Boolean(layoutProps.topRulerGuides?.length);
  const hasSubGuides = Boolean(layoutProps.subRulerGuides?.length);

  // Effective item-row columns. Widening the qty column pushes the (right-
  // aligned) quantity number to the right and keeps specs/serials indented
  // under the item name.
  const qtyWidth = isHirams ? HIRAMS_QTY_WIDTH : ITEM_COLUMNS.qtyWidth;
  // Quantity and UOM keep their original positions (already fixed). Only the
  // item name and spec/serial lines shift right: shrink the qty box by the
  // shift so its right-aligned number stays put, then push the name over.
  const qtyBoxWidth = isHirams ? qtyWidth - HIRAMS_ITEM_ROW_LEFT_SHIFT : qtyWidth;
  const nameShift = isHirams ? HIRAMS_ITEM_ROW_LEFT_SHIFT : 0;
  const nameIndent =
    qtyWidth + ITEM_COLUMNS.gap + ITEM_COLUMNS.uomWidth + ITEM_COLUMNS.gap;
  const rowLeft =
    ITEM_ROW_OFFSET.left + (isHirams ? HIRAMS_ITEM_ROW_LEFT_SHIFT : 0);
  const itemRowSx = { ...itemRowWrapperSx, marginLeft: rowLeft };
  const tightItemRowSx = { ...itemRowWrapperTightSx, marginLeft: rowLeft };
  const subLineWrapperSx = {
    ...itemSubLineWrapperSx,
    marginLeft: rowLeft,
    color: "var(--item-guide-color, inherit)",
    transform: "translateX(var(--item-x-shift, 0px))",
  };
  const subLineSpacerSx = { ...itemSubLineSpacerSx, width: nameIndent };

  // Client info / contact row stay in normal flow above the guide band.
  const headerRows = (
    <table style={TABLE_STYLE}>
      {COLGROUP}
      <tbody>
        {!(banded && hasTopGuides && hasSubGuides) && (
        <tr style={{ height: 22 }}>
          <td colSpan={4} style={cellSx}>
            <div
              style={
                isHirams
                  ? hiramsClientInfoBlockWrapperSx
                  : nonHiramsClientInfoBlockWrapperSx
              }
            >
              <div style={{ flex: 1 }}>
                <div style={clientInfoCellSx}><EditableCell.Inline id="dr-client-0" initialValue={clientName} /></div>
                {isHirams ? (
                  <>
                    {clientAddress && (
                      <div style={hiramsSubLineCellSx}><EditableCell.Inline id="dr-client-1" initialValue={clientAddress} /></div>
                    )}
                    {clientTIN && (
                      <div style={hiramsSubLineCellSx}><EditableCell.Inline id="dr-client-2" initialValue={clientTIN} /></div>
                    )}
                  </>
                ) : (
                  <>
                    {clientTIN && (
                      <div style={clientInfoCellSx}><EditableCell.Inline id="dr-client-1" initialValue={clientTIN} /></div>
                    )}
                    {clientAddress && (
                      <div style={clientInfoCellSx}><EditableCell.Inline id="dr-client-2" initialValue={clientAddress} /></div>
                    )}
                  </>
                )}
                {!isHirams && (
                  <div style={businessStyleCellSx}><EditableCell.Inline id="dr-client-3" initialValue={clientBusinessStyle} /></div>
                )}
              </div>
              <div
                style={{
                  transform: `translateX(${
                    isHirams ? HIRAMS_DATE_RIGHT_SHIFT : CLIENT_INFO_RIGHT_SHIFT
                  }px)`,
                }}
              >
                <div style={clientInfoCellSx}><EditableCell.Inline id="dr-client-date" initialValue={todayValue} /></div>
                <div
                  style={{
                    ...(isHirams ? hiramsSubLineCellSx : clientInfoCellSx),
                    textAlign: "left",
                    ...(isHirams && {
                      transform: `translateX(-${HIRAMS_DASH_LEFT_SHIFT}px)`,
                    }),
                  }}
                >
                  <EditableCell.Inline id="dr-client-dash-1" initialValue="" wide />
                </div>
                {isHirams && (
                  <div
                    style={{
                      ...hiramsSubLineCellSx,
                      textAlign: "left",
                      transform: `translateX(-${HIRAMS_DASH_LEFT_SHIFT}px)`,
                    }}
                  >
                    <EditableCell.Inline id="dr-client-dash-2" initialValue="" wide />
                  </div>
                )}
              </div>
            </div>
          </td>
        </tr>
        )}

        <tr style={{ height: 30 }}>
          <td colSpan={4} style={cellSx} />
        </tr>

        {!isHirams && !(banded && hasTopGuides) && (
          <tr style={{ height: 22 }}>
            <td colSpan={4} style={cellSx}>
              <div style={aoRowWrapperSx}>
                <div style={aoFirstDashSx}><EditableCell.Inline id="dr-ao-dash-1" initialValue="" wide /></div>
                <div style={aoSecondDashSx}><EditableCell.Inline id="dr-ao-dash-2" initialValue="" wide /></div>
                <div style={aoNameSx}><EditableCell.Inline id="dr-ao-name" initialValue={contactPerson} /></div>
                <div style={aoNumberSx}><EditableCell.Inline id="dr-ao-number" initialValue={contactNumber} /></div>
                <div style={aoCodeSx}><EditableCell.Inline id="dr-ao-code" initialValue={code} /></div>
                <div style={aoTrailingDashSx}><EditableCell.Inline id="dr-ao-dash-3" initialValue="" wide /></div>
                <div style={aoLastDashSx}><EditableCell.Inline id="dr-ao-dash-4" initialValue="" wide /></div>
              </div>
            </td>
          </tr>
        )}

        <tr style={{ height: 20 }}>
          <td colSpan={4} style={cellSx} />
        </tr>
      </tbody>
    </table>
  );

  // In band mode the AO row is its own layer, anchored to the second top guide
  // so it moves independently of the client-info block.
  const aoRowFields = (
    <div style={{ ...aoRowWrapperSx, marginTop: 0 }}>
      <div style={aoFirstDashSx}><EditableCell.Inline id="dr-ao-dash-1" initialValue="" wide /></div>
      <div style={aoSecondDashSx}><EditableCell.Inline id="dr-ao-dash-2" initialValue="" wide /></div>
      <div style={aoNameSx}><EditableCell.Inline id="dr-ao-name" initialValue={contactPerson} /></div>
      <div style={aoNumberSx}><EditableCell.Inline id="dr-ao-number" initialValue={contactNumber} /></div>
      <div style={aoCodeSx}><EditableCell.Inline id="dr-ao-code" initialValue={code} /></div>
      <div style={aoTrailingDashSx}><EditableCell.Inline id="dr-ao-dash-3" initialValue="" wide /></div>
      <div style={aoLastDashSx}><EditableCell.Inline id="dr-ao-dash-4" initialValue="" wide /></div>
    </div>
  );

  const aoRowBlock =
    !isHirams && banded && hasTopGuides ? (
      <div style={{ padding: "0 32px", boxSizing: "border-box" }}>
        <table style={TABLE_STYLE}>
          {COLGROUP}
          <tbody>
            <tr style={{ height: 22 }}>
              <td colSpan={4} style={cellSx}>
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
                id={`dr-client-right-${idKey}`}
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
        <div style={{ ...cellStyle, paddingTop: 0 }}><EditableCell.Inline id={`dr-client-${lineIndex}`} initialValue={text} /></div>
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

  // Item rows are the only part placed in (and paginated by) the guide band.
  const itemRows = (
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
              style={{ height: 22 }}
            >
              <td colSpan={4} style={cellSx}>
                <div style={i > 0 ? tightItemRowSx : itemRowSx}>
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
                        width: qtyBoxWidth + ITEM_COLUMNS.uomWidth,
                        flexShrink: 0,
                        textAlign: "center",
                      }}
                    >
                      <EditableCell.Inline
                        id={`dr-item-qty-uom-${i}`}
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
                      marginLeft: nameShift,
                      color: "var(--item-guide-color, inherit)",
                      transform: "translateX(var(--item-x-shift, 0px))",
                    }}
                  >
                    <EditableCell.Inline
                      id={`dr-item-name-${i}`}
                      initialValue={item.itemName}
                    />
                  </div>
                </div>
              </td>
            </tr>

            {item.specLines.map((line, li) => (
              <tr
                key={li}
                data-print-item-end={
                  li === item.specLines.length - 1 && item.serials.length === 0
                    ? ""
                    : undefined
                }
                style={{ height: 14 }}
              >
                <td colSpan={4} style={specLineCellSx}>
                  <div style={subLineWrapperSx}>
                    <div style={subLineSpacerSx} />
                    <div>
                      <EditableCell.Inline
                        id={`dr-item-spec-${i}-${li}`}
                        initialValue={line}
                        wide
                      />
                    </div>
                  </div>
                </td>
              </tr>
            ))}

            {item.serials.length > 0 && (
              <tr data-print-item-end style={{ height: 14 }}>
                <td colSpan={4} style={specLineCellSx}>
                  <div style={subLineWrapperSx}>
                    <div style={subLineSpacerSx} />
                    <div style={{ fontWeight: 700, fontStyle: "italic" }}>
                      <EditableCell.Inline
                        id={`dr-item-serial-${i}`}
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
            colSpan={4}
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
      title="Delivery Receipt Preview"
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
          banded ? (
            <div style={{ padding: "0 32px", boxSizing: "border-box" }}>
              {itemRows}
            </div>
          ) : null
        }
        headerFollowsContentGuide={Boolean(layoutProps.topRulerGuides?.length)}
        aoRow={aoRowBlock}
        subHeaderRows={subHeaderRows}
        onExport={() => console.log("wire up export")}
        onControlsReady={setPrintControls}
        hideHeaderControls={true}
        showSystemGenerated={false}
        previewOverlay={<PreviewFormOverlay companyId={companyId} docType="DR" />}
        pdfFileName={pdfFileName}>
        <div style={{ padding: "24px 32px", boxSizing: "border-box" }}>
          {headerRows}
          {!banded && itemRows}
        </div>
      </PrintPreview>
    </PageLayout>
  );
}
