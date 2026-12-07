import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import PageLayout from "../../../../../components/layouts/page/content-page/index.jsx";
import BaseButton from "../../../../../components/ui/form/BaseButton.jsx";
import icons from "../../../../../utils/style/iconFormatStyles.jsx";
import { fmtPHP, fmtQty } from "../../../../../utils/formatters/formatter.js";
import { numberToWords } from "../../../../../utils/helpers/numberToWords.js";
import PrintAreaStructure from "../../../../../components/ui/print-preview/PrintPreview.jsx";
import { getPrintLayoutProps } from "../../../../../constants/print-preview/defaultPrintLayout.js";
import PrintPreviewPageFooter from "../../../../../components/ui/print-preview/PrintPreviewPageFooter.jsx";
import EditableCell from "../../../../../components/ui/print-preview/EditableCell.jsx";
import MediaRoute from "../../../../../routes/MediaRoute.jsx";
import getThemeColors from "../../../../../utils/style/getThemeColors.js";
// ✅ FIXED PRINT COLORS — NEVER CHANGED, EXACTLY AS YOU HAD THEM.
// Now sourced from the palette's `print` group, which is pinned and
// deliberately mode-INDEPENDENT: printed output is ink on paper, so it
// must never follow the app theme. Read once at module scope because this
// object feeds module-level style constants (cellSx / headerCellSx), so
// hooks can't be used here — same approach as the SweetAlert colours.
const DOC = getThemeColors(false).print;
const TABLE_STYLE = {
  width: "100%",
  borderCollapse: "collapse",
  tableLayout: "fixed",
};
const cellSx = {
  border: `1.5px solid ${DOC.border}`, // slightly thicker than 1px for print-engine safety margin
  px: 1,
  py: 0.5,
  fontSize: "0.7rem",
  verticalAlign: "middle",
  color: DOC.text,
};
const headerCellSx = {
  ...cellSx,
  backgroundColor: DOC.headerBg,
  fontWeight: 700,
  textAlign: "center",
};

// 7 columns is NOT used — the table stays at 6. The "No." column only
// holds a row number, so it is kept narrow (5%) and the space it frees
// goes to the Description (50%). The header and footer tables reuse
// this colgroup, so their merged cells (colSpan 2 / 4 / 6) still line
// up: columns 1+2 keep the same combined width (55%).
const COLGROUP = (
  <colgroup>
    <col style={{ width: "5%" }} />
    <col style={{ width: "50%" }} />
    <col style={{ width: "8%" }} />
    <col style={{ width: "10%" }} />
    <col style={{ width: "14%" }} />
    <col style={{ width: "13%" }} />
  </colgroup>
);

// The HEADER table has its own, 7-column grid: the "No." column is
// split in two so the PO number value can span two columns and get the
// room it needs for a bigger font. Columns 1+2 keep the same combined
// width (55%) as the items table, so the left block still lines up.
const HEADER_COLGROUP = (
  <colgroup>
    <col style={{ width: "5%" }} />
    <col style={{ width: "50%" }} />
    <col style={{ width: "6%" }} />
    <col style={{ width: "4%" }} />
    <col style={{ width: "12%" }} />
    <col style={{ width: "10%" }} />
    <col style={{ width: "13%" }} />
  </colgroup>
);

// Fallback so the page doesn't crash if opened directly with no nav state.
const DEFAULTS = {
  companyName: "—",
  companyAddress: "",
  companyEmail: "",
  companyPhoneNo: "",
  companyTIN: "",
  companyLogo: null, // ← new
  poNo: "—",
  date: "",
  paymentTerms: "",
  supplierName: "—",
  supplierAddress: "",
  contactName: "",
  contactNumber: "",
  items: [],
  freight: 0,
  ewt: 0,
  preparedBy: "",
  preparedByRole: "",
  checkedBy: "",
  checkedByRole: "",
  approvedBy: "",
  approvedByRole: "",
  shippingDetails: "",
};
const QUILL_CONTENT_STYLE = `
  .po-shipping-quill p { margin: 0 0 2px 0; }
  .po-shipping-quill ul, .po-shipping-quill ol { margin: 0 0 2px 16px; padding: 0; }
  .po-shipping-quill strong { font-weight: 700; }
  .po-shipping-quill em { font-style: italic; }
  .po-shipping-quill a { color: inherit; text-decoration: underline; }
`;
function POHeaderTable({
  companyName,
  companyAddress,
  companyEmail,
  companyPhoneNo,
  companyTIN,
  poNo,
  date,
  paymentTerms,
  supplierName,
  supplierAddress,
  contactName,
  contactNumber,
  companyLogo,
  shippingDetails,
}) {
  const logoSrc = MediaRoute.resolveCompanyLogo({ strLogo: companyLogo });
  const hasShipping =
    typeof shippingDetails === "string" &&
    shippingDetails.replace(/<[^>]*>/g, "").trim().length > 0;

  return (
    <>
      <style>{QUILL_CONTENT_STYLE}</style>
      <table style={TABLE_STYLE}>
        {HEADER_COLGROUP}
        <tbody>
          <tr>
            {companyLogo && logoSrc && (
              <td
                colSpan={7}
                style={{
                  ...cellSx,
                  border: "none",
                  textAlign: "center",
                  verticalAlign: "middle",
                  height: 60,
                }}
              >
                <img
                  src={logoSrc}
                  alt={`${companyName} logo`}
                  style={{
                    maxWidth: "160px",
                    maxHeight: "48px",
                    objectFit: "contain",
                    display: "block",
                    margin: "0 auto",
                  }}
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              </td>
            )}
          </tr>
          <tr>
            <td colSpan={6} style={{ ...cellSx, border: "none" }}>
              {!(companyLogo && logoSrc) && (
                <div
                  style={{
                    fontWeight: 800,
                    fontSize: "1.15rem",
                    lineHeight: 1.2,
                    color: DOC.text,
                  }}
                >
                  {companyName}
                </div>
              )}
            </td>
          </tr>
          <tr>
            <td colSpan={2} style={{ ...cellSx, paddingTop: 0 }}>
              <div
                style={{
                  fontWeight: 700,
                  fontSize: "0.75rem",
                  color: DOC.text,
                }}
              >
                {companyAddress}
              </div>
            </td>
            <td
              colSpan={5}
              rowSpan={2}
              style={{ ...headerCellSx, fontSize: "1.2rem" }}
            >
              PURCHASE ORDER
            </td>
          </tr>
          <tr>
            <td
              colSpan={2}
              style={{
                ...cellSx,
                fontStyle: "italic",
                fontWeight: 500,
                height: 22,
              }}
            >
              {companyEmail}
            </td>
          </tr>
          <tr>
            <td
              colSpan={2}
              style={{ ...cellSx, fontStyle: "italic", fontWeight: 500 }}
            >
              {companyPhoneNo}
            </td>
            <td
              style={{
                ...cellSx,
                fontStyle: "italic",
                fontWeight: 500,
                fontSize: "0.62rem",
                whiteSpace: "nowrap",
                backgroundColor: DOC.fillBg,
              }}
            >
              No.
            </td>
            {/* PO number is document-specific — editable. It spans the
                split "No." column + the next one, so the number has room
                for a bigger font. */}
            <EditableCell
              id="poNo"
              colSpan={2}
              style={{
                ...cellSx,
                fontStyle: "italic",
                fontWeight: 800,
                fontSize: "0.78rem",
              }}
              align="left"
              initialValue={poNo}
              placeholder="PO No."
            />
            <td
              style={{
                ...cellSx,
                fontWeight: 700,
                backgroundColor: DOC.fillBg,
              }}
            >
              Date:
            </td>
            {/* Date is document-specific — editable */}
            <EditableCell
              id="date"
              style={{ ...cellSx, fontStyle: "italic" }}
              align="left"
              initialValue={date}
              placeholder="Date"
            />
          </tr>
          <tr>
            <td
              colSpan={2}
              style={{ ...cellSx, fontStyle: "italic", fontWeight: 500 }}
            >
              TIN: {companyTIN}
            </td>
            <td
              colSpan={3}
              style={{
                ...cellSx,
                fontWeight: 700,
                whiteSpace: "nowrap",
                backgroundColor: DOC.fillBg,
              }}
            >
              Payment Terms:
            </td>
            {/* Payment terms are document-specific — editable */}
            <EditableCell
              id="paymentTerms"
              colSpan={2}
              style={cellSx}
              align="center"
              initialValue={paymentTerms}
              placeholder="Payment terms"
            />
          </tr>
          <tr>
            <td colSpan={2} style={headerCellSx}>
              SUPPLIER
            </td>
            <td colSpan={5} style={headerCellSx}>
              SHIPPING
            </td>
          </tr>
          <tr>
            {/* The whole supplier block lives in ONE row now — stacked:
                supplier name on top, address below it, contact person
                below that. Each line is its own editable inline cell;
                the row below stays blank. */}
            <td
              colSpan={2}
              style={{
                ...cellSx,
                backgroundColor: DOC.fillBg,
                fontWeight: 500,
                lineHeight: 1.25,
                // Hug the top of the row like the shipping cell beside it.
                verticalAlign: "top",
                paddingTop: 6,
              }}
            >
              <span
                style={{
                  display: "block",
                  // The supplier line is the point of the block — bigger
                  // and bolder than its echoes.
                  fontSize: "0.78rem",
                  fontWeight: 700,
                }}
              >
                <EditableCell.Inline
                  id="supplierName"
                  initialValue={supplierName}
                  placeholder="Supplier name"
                />
              </span>
              <span
                style={{
                  display: "block",
                  fontStyle: "italic",
                  // The address is the quiet echo — smaller.
                  fontSize: "0.6rem",
                  // A little air before the CONTACT block below it.
                  marginBottom: 8,
                }}
              >
                <EditableCell.Inline
                  id="supplierAddress"
                  initialValue={supplierAddress}
                  placeholder="Supplier address"
                />
              </span>
              <span
                style={{
                  display: "block",
                  fontSize: "0.55rem",
                  fontWeight: 700,
                  letterSpacing: "0.06em",
                  opacity: 0.7,
                  // The real air between address and CONTACT — bottom
                  // margin on the address alone wasn't enough.
                  paddingTop: 6,
                }}
              >
                CONTACT
              </span>
              <span
                style={{
                  display: "block",
                  fontSize: "0.7rem",
                  textTransform: "uppercase",
                }}
              >
                <EditableCell.Inline
                  id="contactName"
                  initialValue={contactName}
                  placeholder="Contact name"
                />
              </span>
              {/* The number sits directly under the name — and reads a
                  touch larger, it's what gets dialed. */}
              <span
                style={{
                  display: "block",
                  fontSize: "0.78rem",
                  fontWeight: 600,
                }}
              >
                <EditableCell.Inline
                  id="contactNumber"
                  initialValue={contactNumber}
                  placeholder="Contact number"
                />
              </span>
            </td>
            <EditableCell.RichText
              id="shippingDetails"
              colSpan={5}
              style={{
                ...cellSx,
                backgroundColor: DOC.fillBg,
                fontSize: "0.68rem",
                lineHeight: 1.35,
              }}
              verticalAlign="top"
              initialValue={shippingDetails}
              placeholder="Shipping details"
              className="po-shipping-quill"
            />
          </tr>
        </tbody>
      </table>
    </>
  );
}

// ── ITEMS TABLE — the only part that paginates in print view ──
function POItemsTable({ items }) {
  return (
    <table style={TABLE_STYLE}>
      {COLGROUP}
      <tbody>
        <tr>
          <td style={headerCellSx}>No.</td>
          <td style={headerCellSx}>Description</td>
          <td style={headerCellSx}>UOM</td>
          <td style={headerCellSx}>Qty</td>
          <td style={headerCellSx}>Unit Price</td>
          <td style={headerCellSx}>Amount</td>
        </tr>
        {items.map((item, idx) => {
          // Prefer a stable identity over the array index — if `items` is
          // ever re-sorted or filtered, an index-based id can silently
          // attach an edit to the wrong row.
          const rowId = item.id ?? item.no ?? idx;
          return (
            <tr key={item.no ?? idx}>
              {/* row number stays static — it's positional, not data */}
              <td
                style={{
                  ...cellSx,
                  textAlign: "center",
                  backgroundColor: DOC.rowGray,
                }}
              >
                {item.no}
              </td>
              <EditableCell
                id={`item-${rowId}-desc`}
                style={{ ...cellSx, backgroundColor: DOC.rowGray }}
                align="left"
                initialValue={item.desc}
                subline={item.subName}
                placeholder="Description"
              />
              <EditableCell
                id={`item-${rowId}-uom`}
                style={{
                  ...cellSx,
                  textAlign: "center",
                  backgroundColor: DOC.rowGray,
                }}
                align="center"
                initialValue={item.uom}
                placeholder="UOM"
              />
              <EditableCell
                id={`item-${rowId}-qty`}
                style={{
                  ...cellSx,
                  textAlign: "center",
                  backgroundColor: DOC.rowGray,
                }}
                align="center"
                initialValue={item.qty}
                formatDisplay={(v) => fmtQty(v)}
                placeholder="Qty"
              />
              <EditableCell
                id={`item-${rowId}-unitPrice`}
                style={{
                  ...cellSx,
                  textAlign: "right",
                  backgroundColor: DOC.rowGray,
                }}
                align="right"
                initialValue={item.unitPrice}
                formatDisplay={(v) => fmtPHP(Number(v) || 0)}
              />
              <EditableCell
                id={`item-${rowId}-amount`}
                style={{
                  ...cellSx,
                  textAlign: "right",
                  fontWeight: 700,
                  fontStyle: "italic",
                  backgroundColor: DOC.rowGray,
                }}
                align="right"
                initialValue={item.qty * item.unitPrice}
                formatDisplay={(v) => fmtPHP(Number(v) || 0)}
              />
            </tr>
          );
        })}
        {/* spacer row */}
        <tr>
          <td
            colSpan={6}
            style={{
              border: "none",
              height: "10px",
              backgroundColor: "transparent",
            }}
          />
        </tr>
      </tbody>
    </table>
  );
}

// ── The standard four terms clauses ──
// `uniform` — clause 3 reads at the same size as the rest (used when the
// terms are the merged full-width layout, without the breakdown rows).
function TermsText({ uniform = false }) {
  return (
    <>
      <div
        style={{
          fontSize: "0.62rem",
          fontStyle: "italic",
          color: DOC.text,
        }}
      >
        1. We reserve the right to cancel the purchase order anytime
        before product shipment.
      </div>
      <div
        style={{
          fontSize: "0.62rem",
          fontStyle: "italic",
          color: DOC.text,
        }}
      >
        2. Invoice raised to us should contain the details of purchase
        order with date mentioned.
      </div>
      <div
        style={{
          fontSize: uniform ? "0.62rem" : "0.55rem",
          fontStyle: "italic",
          color: DOC.text,
        }}
      >
        3. Adherence to agreed product specifications is a must. Any
        deviation during delivery will result in cancellation of PO.
      </div>
      <div
        style={{
          fontSize: "0.62rem",
          fontStyle: "italic",
          color: DOC.text,
        }}
      >
        4. Delivery should be strictly done within 5 days from the date
        of purchase order.
      </div>
    </>
  );
}

// ── FOOTER TABLE (terms, totals, signatures) — repeats every page ──
function POFooterTable({
  freight,
  ewt,
  subtotal,
  payable,
  preparedBy,
  preparedByRole,
  checkedBy,
  checkedByRole,
  approvedBy,
  approvedByRole,
}) {
  // A PO with no freight and no EWT needs no Subtotal/Freight/EWT
  // breakdown — the TOTAL alone (equal to the subtotal) sits right
  // beside the terms header.
  const hasCharges =
    Number(freight || 0) !== 0 || Number(ewt || 0) !== 0;

  return (
    <>
      <table style={TABLE_STYLE}>
        {COLGROUP}
        <tbody>
          <tr>
            <td
              colSpan={4}
              style={{
                ...cellSx,
                backgroundColor: DOC.grayBg,
                fontWeight: 700,
                textAlign: "center",
              }}
            >
              TERMS & CONDITIONS
            </td>
            {hasCharges ? (
              <>
                <td style={{ ...cellSx, fontWeight: 700, fontStyle: "italic" }}>
                  Subtotal
                </td>
                {/* Subtotal override — editable, view-only (not recalculated) */}
                <EditableCell
                  id="subtotalOverride"
                  style={{
                    ...cellSx,
                    textAlign: "right",
                    fontWeight: 700,
                    fontStyle: "italic",
                  }}
                  align="right"
                  initialValue={subtotal}
                  formatDisplay={(v) => fmtPHP(Number(v) || 0)}
                />
              </>
            ) : (
              <>
                <td style={{ ...cellSx, fontWeight: 700, fontStyle: "italic" }}>
                  TOTAL
                </td>
                <EditableCell
                  id="payableOverride"
                  style={{
                    ...cellSx,
                    backgroundColor: DOC.fillBg,
                    textAlign: "right",
                    fontWeight: 700,
                    fontStyle: "italic",
                  }}
                  align="right"
                  initialValue={payable}
                  formatDisplay={(v) => fmtPHP(Number(v) || 0)}
                />
              </>
            )}
          </tr>
          {hasCharges && (
            <tr>
              <td
                colSpan={4}
                rowSpan={3}
                style={{ ...cellSx, verticalAlign: "top" }}
              >
                <TermsText />
              </td>
              <td style={{ ...cellSx, fontStyle: "italic" }}>Freight</td>
              {/* Freight — editable */}
              <EditableCell
                id="freightOverride"
                style={{ ...cellSx, textAlign: "right", fontStyle: "italic" }}
                align="right"
                initialValue={freight}
                formatDisplay={(v) => fmtPHP(Number(v) || 0)}
              />
            </tr>
          )}
          {hasCharges && (
            <tr>
              <td style={{ ...cellSx, fontStyle: "italic" }}>EWT</td>
              {/* EWT — editable */}
              <EditableCell
                id="ewtOverride"
                style={{ ...cellSx, textAlign: "right", fontStyle: "italic" }}
                align="right"
                initialValue={ewt}
                formatDisplay={(v) => fmtPHP(Number(v) || 0)}
              />
            </tr>
          )}
          {hasCharges && (
            <tr>
              <td
                style={{
                  ...cellSx,
                  backgroundColor: DOC.fillBg,
                  fontWeight: 700,
                  fontStyle: "italic",
                }}
              >
                TOTAL
              </td>
              <EditableCell
                id="payableOverride"
                style={{
                  ...cellSx,
                  backgroundColor: DOC.fillBg,
                  textAlign: "right",
                  fontWeight: 700,
                  fontStyle: "italic",
                }}
                align="right"
                initialValue={payable}
                formatDisplay={(v) => fmtPHP(Number(v) || 0)}
              />
            </tr>
          )}
          {!hasCharges && (
            <tr>
              {/* Merged full-width row — the terms live below the
                  TERMS & CONDITIONS | TOTAL | value header. */}
              <td colSpan={6} style={{ ...cellSx, verticalAlign: "top" }}>
                <TermsText uniform />
              </td>
            </tr>
          )}
          <tr>
            <td
              colSpan={6}
              style={{
                ...cellSx,
                backgroundColor: DOC.grayBg,
                fontWeight: 700,
                textAlign: "center",
              }}
            >
              Amount in Words:{" "}
              {/* The words themselves are editable - the label stays put */}
              <EditableCell.Inline
                id="amountInWords"
                initialValue={numberToWords(payable)}
                placeholder="Amount in words"
              />
            </td>
          </tr>
        </tbody>
      </table>

      {/* ── SIGNATURES — separate table, 4 truly equal columns ── */}
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          tableLayout: "fixed",
          marginTop: 12,
        }}
      >
        <colgroup>
          <col style={{ width: "25%" }} />
          <col style={{ width: "25%" }} />
          <col style={{ width: "25%" }} />
          <col style={{ width: "25%" }} />
        </colgroup>
        <tbody>
          <tr>
            <td style={{ ...cellSx, fontWeight: 700, whiteSpace: "nowrap" }}>
              Prepared By:
            </td>
            <td style={{ ...cellSx, fontWeight: 700, whiteSpace: "nowrap" }}>
              Checked By:
            </td>
            <td style={{ ...cellSx, fontWeight: 700, whiteSpace: "nowrap" }}>
              Approved By:
            </td>
            <td style={{ ...cellSx, fontWeight: 700, whiteSpace: "nowrap" }}>
              Conforme:
            </td>
          </tr>
          <tr>
            <td
              style={{
                ...cellSx,
                height: 40,
                fontWeight: 700,
                textTransform: "uppercase",
                verticalAlign: "bottom",
              }}
            >
              <EditableCell.Inline
                id="preparedByName"
                initialValue={preparedBy}
                placeholder="Name"
              />
            </td>
            <td
              style={{
                ...cellSx,
                height: 40,
                fontWeight: 700,
                textTransform: "uppercase",
                verticalAlign: "bottom",
              }}
            >
              <EditableCell.Inline
                id="checkedByName"
                initialValue={checkedBy}
                placeholder="Name"
              />
            </td>
            <td
              style={{
                ...cellSx,
                height: 40,
                fontWeight: 700,
                textTransform: "uppercase",
                verticalAlign: "bottom",
              }}
            >
              <EditableCell.Inline
                id="approvedByName"
                initialValue={approvedBy}
                placeholder="Name"
              />
            </td>
            <EditableCell
              id="signatureReceivedPayment"
              style={{ ...cellSx, height: 40, fontWeight: 700 }}
              align="left"
              verticalAlign="bottom"
              placeholder="Name / Signature"
            />
          </tr>
          <tr>
            <td style={{ ...cellSx, fontStyle: "italic" }}>
              <EditableCell.Inline
                id="preparedByRole"
                initialValue={preparedByRole}
                placeholder="Role"
              />
            </td>
            <td style={{ ...cellSx, fontStyle: "italic" }}>
              <EditableCell.Inline
                id="checkedByRole"
                initialValue={checkedByRole}
                placeholder="Role"
              />
            </td>
            <td style={{ ...cellSx, fontStyle: "italic" }}>
              <EditableCell.Inline
                id="approvedByRole"
                initialValue={approvedByRole}
                placeholder="Role"
              />
            </td>
            <td style={{ ...cellSx, fontStyle: "italic" }}>
              Signature Over Printed Name
            </td>
          </tr>
        </tbody>
      </table>
    </>
  );
}

export default function PreviewPOView({
  supplierNickname = "",
  companyName = DEFAULTS.companyName,
  companyAddress = DEFAULTS.companyAddress,
  companyEmail = DEFAULTS.companyEmail,
  companyPhoneNo = DEFAULTS.companyPhoneNo,
  companyTIN = DEFAULTS.companyTIN,
  companyLogo = DEFAULTS.companyLogo,
  poNo = DEFAULTS.poNo,
  date = DEFAULTS.date,
  paymentTerms = DEFAULTS.paymentTerms,
  supplierName = DEFAULTS.supplierName,
  supplierAddress = DEFAULTS.supplierAddress,
  contactName = DEFAULTS.contactName,
  contactNumber = DEFAULTS.contactNumber,
  shippingDetails = DEFAULTS.shippingDetails,
  items = DEFAULTS.items,
  freight = DEFAULTS.freight,
  ewt = DEFAULTS.ewt,
  subtotal: subtotalProp,
  total: totalProp,
  payable: payableProp,
  pdfFileName = "document",
  preparedBy = DEFAULTS.preparedBy,
  preparedByRole = DEFAULTS.preparedByRole,
  checkedBy = DEFAULTS.checkedBy,
  checkedByRole = DEFAULTS.checkedByRole,
  approvedBy = DEFAULTS.approvedBy,
  approvedByRole = DEFAULTS.approvedByRole,
}) {
  const subtotal =
    subtotalProp ?? items.reduce((s, i) => s + i.qty * i.unitPrice, 0);
  // subtotal + freight = total, then total - ewt = TOTAL (the payable).
  const total = totalProp ?? subtotal + Number(freight ?? 0);
  const payable = payableProp ?? total - Number(ewt ?? 0);

  const [datesDisabled, setDatesDisabled] = useState(false);
  const navigate = useNavigate();
  const [printControls, setPrintControls] = React.useState(null);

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
      title="PO Preview"
      // "POCODE - SupplierNickname" — same pair as the PDF file name.
      // The transaction/company codes live in the item rows themselves.
      subtitle={
        [poNo, supplierNickname].filter(Boolean).join(" - ") || "PO Preview"
      }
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
      <PrintAreaStructure
        {...getPrintLayoutProps("PO")}
        onExport={() => console.log("wire up export")}
        onControlsReady={setPrintControls}
        hideHeaderControls={true}
        onDisableDatesChange={setDatesDisabled}
        pdfFileName={pdfFileName}
        header={
          <POHeaderTable
            companyName={companyName}
            companyAddress={companyAddress}
            companyEmail={companyEmail}
            companyPhoneNo={companyPhoneNo}
            companyTIN={companyTIN}
            companyLogo={companyLogo}
            poNo={poNo}
            date={datesDisabled ? "" : date}
            paymentTerms={paymentTerms}
            supplierName={supplierName}
            supplierAddress={supplierAddress}
            contactName={contactName}
            contactNumber={contactNumber}
            shippingDetails={shippingDetails}
          />
        }
        footer={
          <POFooterTable
            freight={freight}
            ewt={ewt}
            subtotal={subtotal}
            payable={payable}
            preparedBy={preparedBy}
            preparedByRole={preparedByRole}
            checkedBy={checkedBy}
            checkedByRole={checkedByRole}
            approvedBy={approvedBy}
            approvedByRole={approvedByRole}
          />
        }
      >
        <POItemsTable items={items} />
      </PrintAreaStructure>
    </PageLayout>
  );
}
