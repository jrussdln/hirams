import React from "react";
import { useNavigate } from "react-router-dom";
import PageLayout from "../../../../../components/layouts/page/content-page/index.jsx";
import BaseButton from "../../../../../components/ui/form/BaseButton.jsx";
import icons from "../../../../../utils/style/iconFormatStyles.jsx";
import PrintPreview from "../../../../../components/ui/print-preview/PrintPreview.jsx";
import PreviewFormOverlay from "../../../../../components/ui/print-preview/PreviewFormOverlay.jsx";
import { getPrintLayoutProps } from "../../../../../constants/print-preview/defaultPrintLayout.js";
import PrintPreviewPageFooter from "../../../../../components/ui/print-preview/PrintPreviewPageFooter.jsx";
import EditableCell from "../../../../../components/ui/print-preview/EditableCell.jsx";
import getThemeColors from "../../../../../utils/style/getThemeColors.js";

// Body ink of the printed document. Read once at module scope: it is PAPER,
// so it is the same colour in both themes (print.ink).
const DOC_INK = getThemeColors(false).print.ink;

const plainCellSx = {
  border: "none",
  px: 1,
  py: 0.5,
  fontSize: "0.85rem",
  verticalAlign: "middle",
  color: DOC_INK,
};

const TABLE_STYLE = {
  width: "100%",
  borderCollapse: "collapse",
  tableLayout: "fixed",
};

const COLGROUP = (
  <colgroup>
    {Array.from({ length: 8 }).map((_, i) => (
      <col key={i} style={{ width: `${(100 / 8).toFixed(4)}%` }} />
    ))}
  </colgroup>
);

// Total "rows" on the page, mimicking a spreadsheet grid. Content sits at
// specific row indexes (date ~21, payee/amount ~22, words ~24); rows after
// WORDS_ROW are no longer needed, so we stop the grid there instead of
// padding all the way to a fixed page-height row count (was causing a
// blank trailing page).
const DATE_ROW = 21;
const PAYEE_ROW = 22;
const WORDS_ROW = 23;
const TOTAL_ROWS = WORDS_ROW; // was 32 — trims the extra empty filler rows below
// Adjust these to nudge the whole content block relative to the printable
// area — e.g. to align with pre-printed cheque stock. Values in px.
const CONTENT_MARGIN = {
  top: -40,
  right: 276,
  bottom: 0,
  left: 61,
};

const DEFAULTS = {
  date: new Date()
    .toLocaleDateString("en-US", {
      month: "2-digit",
      day: "2-digit",
      year: "numeric",
    })
    .replace(/\//g, ""), // → "MMDDYYYY", e.g. "09102026"
  payeeName: "—",
  amount: 0,
  amountInWords: "",
};

// Renders a date as grouped digit slots, e.g. "09 28 2026", each character
// in its own fixed-width slot. Spacing mimics a printed cheque's date field,
// but the slot outlines are invisible (transparent border keeps the layout).
function DateDigitBoxes({ date }) {
  const digitsOnly = (date || "")
    .replace(/[^0-9]/g, "")
    .padEnd(8, " ")
    .slice(0, 8);
  const groups = [
    { key: "month", value: digitsOnly.slice(0, 2) }, // MM → vertical guide [1]
    { key: "day", value: digitsOnly.slice(2, 4) }, // DD → vertical guide [2]
    { key: "year", value: digitsOnly.slice(4, 8) }, // YYYY → guide [3]
  ];

  return (
    <div
      data-cheque-row="0"
      style={{
        display: "flex",
        justifyContent: "flex-end",
        gap: 10,
        transform: "translateY(var(--cheque-row-0-y-shift, 0px))",
      }}
    >
      {groups.map((group, gi) => {
        const guideIndex = group.key === "month" ? 1 : group.key === "day" ? 2 : 3;
        return (
        <div
          key={group.key}
          data-cheque-col={guideIndex}
          style={{
            display: "flex",
            gap: 3,
            marginRight: gi === 1 ? 9 : 0,
            transform: `translateX(var(--cheque-col-${guideIndex}-x-shift, 0px))`,
          }}
        >
          {group.value.split("").map((ch, i) => (
            <div
              key={i}
              style={{
                width: 14,
                height: 22,
                border: "1px solid transparent",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "0.9rem",
                fontWeight: 500,
                color: DOC_INK,
              }}
            >
              {ch.trim()}
            </div>
          ))}
        </div>
        );
      })}
    </div>
  );
}

export default function PreviewChequeView({
  date = DEFAULTS.date,
  payeeName = DEFAULTS.payeeName,
  amount = DEFAULTS.amount,
  amountInWords = DEFAULTS.amountInWords,
  pdfFileName,
}) {
  const rows = Array.from({ length: TOTAL_ROWS }, (_, i) => i + 1);
  const navigate = useNavigate();
  const [printControls, setPrintControls] = React.useState(null);

  // THE FILE NAME itself is built in usePreviewCheque — everything the
  // "SupplierNick-Cheque(CompanyNick)" name needs rides in the
  // route state, so nothing is recomputed here. It reaches PrintPreview
  // below and labels both the download and the export animation.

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
      title="Cheque Preview"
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
        {...getPrintLayoutProps("Cheque")}
        onExport={() => console.log("wire up export")}
        onControlsReady={setPrintControls}
        hideHeaderControls={true}
        showSystemGenerated={false}
        previewOverlay={<PreviewFormOverlay docType="CHEQUE" />}
        pdfFileName={pdfFileName}
      >
        <div
          style={{
            marginTop: CONTENT_MARGIN.top,
            marginRight: CONTENT_MARGIN.right,
            marginBottom: CONTENT_MARGIN.bottom,
            marginLeft: CONTENT_MARGIN.left,
            boxSizing: "border-box",
          }}
        >
          <table style={TABLE_STYLE}>
            {COLGROUP}
            <tbody>
              {rows.map((rowNum) => {
                if (rowNum === DATE_ROW) {
                  return (
                    <tr key={rowNum} style={{ height: 24 }}>
                      <td colSpan={4} style={plainCellSx} />
                      <td
                        colSpan={4}
                        style={{
                          ...plainCellSx,
                          textAlign: "right",
                          verticalAlign: "top",
                          paddingBottom: 10,
                        }}
                      >
                        <EditableCell.Inline
                          id="chequeDate"
                          initialValue={date}
                          renderDisplay={(value) => (
                            <DateDigitBoxes date={value} />
                          )}
                        />
                      </td>
                    </tr>
                  );
                }

                if (rowNum === PAYEE_ROW) {
                  return (
                    <tr key={rowNum} style={{ height: 24 }}>
                      <EditableCell
                        id="payeeName"
                        colSpan={5}
                        data-cheque-row={1}
                        data-cheque-anchor="last-line"
                        data-cheque-col={4}
                        style={{
                          ...plainCellSx,
                          fontWeight: 700,
                          fontSize: "0.9rem",
                          textTransform: "uppercase",
                          whiteSpace: "normal",
                          overflowWrap: "anywhere",
                          lineHeight: 1.05,
                          verticalAlign: "bottom",
                          transform:
                            "translate(var(--cheque-col-4-x-shift, 0px), calc(var(--cheque-row-1-y-shift, 0px) + var(--cheque-supplier-y-shift, 0px)))",
                        }}
                        align="left"
                        initialValue={payeeName}
                        placeholder="Payee name"
                      />
                      <EditableCell
                        id="amountOverride"
                        colSpan={3}
                        data-cheque-row={1}
                        data-cheque-col={0}
                        style={{
                          ...plainCellSx,
                          transform:
                            "translateY(var(--cheque-row-1-y-shift, 0px)) translateX(var(--cheque-col-0-x-shift, 0px))",
                          textAlign: "right",
                          fontWeight: 500,
                          fontSize: "0.8rem",
                          paddingRight: 20,
                        }}
                        align="right"
                        initialValue={amount}
                        formatDisplay={(v) =>
                          Number(v || 0).toLocaleString("en-PH", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })
                        }
                      />
                    </tr>
                  );
                }

                if (rowNum === WORDS_ROW) {
                  return (
                    <tr key={rowNum} style={{ height: 24 }}>
                      <td
                        colSpan={8}
                        style={{
                          ...plainCellSx,
                          fontWeight: 400,
                          fontSize: "0.8rem",
                          paddingTop: 8,
                          paddingLeft: 2,
                        }}
                      >
                          <span
                            data-cheque-row={2}
                            data-cheque-col={4}
                            style={{
                              display: "inline-block",
                              transform:
                                "translate(var(--cheque-col-4-x-shift, 0px), var(--cheque-row-2-y-shift, 0px))",
                            }}
                          >
                            <EditableCell.Inline
                              id="chequeAmountInWords"
                              initialValue={amountInWords}
                              style={{ paddingRight: 0 }}
                              wide
                            />
                          </span>
                      </td>
                    </tr>
                  );
                }

                // Empty filler row — keeps the sheet's full page height/proportions
                return (
                  <tr key={rowNum} style={{ height: 24 }}>
                    <td colSpan={8} style={plainCellSx} />
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </PrintPreview>
    </PageLayout>
  );
}
