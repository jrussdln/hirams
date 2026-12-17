import React from "react";
import { useNavigate } from "react-router-dom";
import PageLayout from "../../../../../components/layouts/page/content-page/index.jsx";
import BaseButton from "../../../../../components/ui/form/BaseButton.jsx";
import icons from "../../../../../utils/style/iconFormatStyles.jsx";
import PrintPreview, {
  PAPER_SIZES,
  MARGINS,
} from "../../../../../components/ui/print-preview/PrintPreview.jsx";
import { getPrintLayoutProps } from "../../../../../constants/print-preview/defaultPrintLayout.js";
import PrintPreviewPageFooter from "../../../../../components/ui/print-preview/PrintPreviewPageFooter.jsx";
import EditableCell, {
  PrintEditableContext,
} from "../../../../../components/ui/print-preview/EditableCell.jsx";
import { ATC } from "../../../../../constants/bir/atc-codes.js";
import {
  Popover,
  TextField,
  List,
  ListItemButton,
  ListItemText,
} from "@mui/material";
import birLogo from "../../../../../assets/images/BIR-Logo.png";
import encsBarcode from "../../../../../assets/images/ENCS-Barcode.png";

// Neutral palette only: black ink, white paper, gray bands.
const INK = "#111111";
const BORDER = "#000000";
const BAND_BG = "#D9D9D9";
const SEP_BG = "#7F7F7F";
const HEAVY = `2px solid ${BORDER}`;
const THIN = `1px solid ${BORDER}`;
const FONT = "0.62rem";

// Bordered white cell (inputs, Part III body).
const cellSx = {
  border: THIN,
  padding: "2px 5px",
  fontSize: FONT,
  verticalAlign: "middle",
  color: INK,
};

// Gray cell with a border (Part III headers / labels).
const bandSx = { ...cellSx, backgroundColor: BAND_BG };

// Gray cell with NO border: the continuous gray blocks of Parts I / II.
const graySx = {
  backgroundColor: BAND_BG,
  border: "none",
  padding: "2px 5px",
  fontSize: FONT,
  verticalAlign: "middle",
  color: INK,
};

// Slim section-header rows (Part I / II / III): near-zero vertical padding
// and tight leading so the row hugs its text instead of sitting tall.
const sectionHeaderSx = {
  backgroundColor: BAND_BG,
  border: "none",
  borderBottom: HEAVY,
  fontWeight: 700,
  textAlign: "center",
  fontSize: "0.65rem",
  lineHeight: 1.1,
  padding: "0 4px",
  color: INK,
};

const TABLE_STYLE = {
  width: "100%",
  borderCollapse: "collapse",
  tableLayout: "fixed",
  fontFamily: "Arial, Helvetica, sans-serif",
};

// The Part III table's cells carry their own borders, so the table is
// widened by 2px and pulled 1px out on each side — its outer cells then sit
// flush on the form's heavy frame like the Part I / II headers, and the
// rows below (with 1px cell borders) don't double up with the frame.
const FLUSH_TABLE_STYLE = {
  ...TABLE_STYLE,
  width: "calc(100% + 2px)",
  marginLeft: -1,
  marginRight: -1,
};

const BOX_STYLE = {
  border: HEAVY,
  fontFamily: "Arial, Helvetica, sans-serif",
};

const cols = (count, widths) => (
  <colgroup>
    {Array.from({ length: count }).map((_, i) => (
      <col
        key={i}
        style={{
          width: widths ? `${widths[i]}%` : `${(100 / count).toFixed(4)}%`,
        }}
      />
    ))}
  </colgroup>
);

const Section = ({ children }) => (
  <div style={{ borderTop: HEAVY }}>{children}</div>
);

const toNum = (v) => {
  const n = Number(String(v ?? "").replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? n : 0;
};
// 2307 amounts are formatted without the peso sign (plain grouped numbers).
const money = (v) =>
  v === "" || v == null
    ? ""
    : toNum(v).toLocaleString("en-PH", { minimumFractionDigits: 2 });

// The form's digit boxes: one white bordered box per group, with short
// ticks at the bottom between the digits. Groups touch (shared 1px line) or,
// for the TIN, are joined by a dark gray "-" block.
function DigitSlots({
  value = "",
  groups,
  separators = false,
  slotWidth = 15,
  groupSlotWidths = null,
  slotHeight = 23,
  digitFontSize = "0.55rem",
  padLength = null,
}) {
  let digits = String(value ?? "").replace(/[^0-9]/g, "");
  if (padLength != null && digits.length > 0 && digits.length < padLength) {
    digits = digits.padEnd(padLength, "0");
  }
  let cursor = 0;
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "stretch",
        height: slotHeight,
        backgroundColor: "#fff",
        border: THIN,
        boxSizing: "border-box",
        verticalAlign: "middle",
      }}
    >
      {groups.map((len, gi) => {
        const chars = digits.slice(cursor, cursor + len).split("");
        cursor += len;
        const w = groupSlotWidths ? groupSlotWidths[gi] : slotWidth;
        return (
          <React.Fragment key={gi}>
            {gi > 0 &&
              (separators ? (
                <span
                  style={{
                    width: 10,
                    flexShrink: 0,
                    backgroundColor: SEP_BG,
                    borderLeft: THIN,
                    borderRight: THIN,
                    boxSizing: "border-box",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "0.6rem",
                    fontWeight: 800,
                    lineHeight: 1,
                    color: INK,
                  }}
                >
                  -
                </span>
              ) : (
                <span
                  style={{ width: 1, flexShrink: 0, backgroundColor: BORDER }}
                />
              ))}
            <span style={{ display: "flex" }}>
              {Array.from({ length: len }).map((_, i) => (
                <span
                  key={i}
                  style={{
                    position: "relative",
                    width: w,
                    display: "flex",
                    alignItems: "flex-end",
                    justifyContent: "center",
                    paddingBottom: 2,
                    boxSizing: "border-box",
                    fontSize: digitFontSize,
                    lineHeight: 1,
                    color: INK,
                  }}
                >
                  {chars[i] || ""}
                  {i < len - 1 && (
                    <span
                      style={{
                        position: "absolute",
                        right: 0,
                        bottom: 0,
                        width: 1,
                        height: 5,
                        backgroundColor: BORDER,
                      }}
                    />
                  )}
                </span>
              ))}
            </span>
          </React.Fragment>
        );
      })}
    </div>
  );
}

const dateSlots = { groups: [2, 2, 4], slotWidth: 15, slotHeight: 23 };

// Above the heavy box: "For BIR Use Only", the seal and the agency name.
function TopBanner() {
  return (
    <table style={{ ...TABLE_STYLE, marginBottom: 3 }}>
      {cols(3, [25, 50, 25])}
      <tbody>
        <tr>
          <td style={{ padding: 0, verticalAlign: "bottom" }}>
            <div
              style={{
                display: "flex",
                alignItems: "flex-end",
                gap: 10,
                fontSize: "0.66rem",
                lineHeight: 1.25,
                color: INK,
              }}
            >
              <div style={{ backgroundColor: BAND_BG, padding: "1px 5px" }}>
                For BIR
                <br />
                Use Only
              </div>
              <div>
                BCS/
                <br />
                Item:
              </div>
            </div>
          </td>
          <td style={{ padding: 0, textAlign: "center", verticalAlign: "middle" }}>
            <div
              style={{
                position: "relative",
                display: "inline-block",
                fontSize: "0.64rem",
                fontWeight: 700,
                lineHeight: 1.3,
                color: INK,
              }}
            >
              <img
                src={birLogo}
                alt=""
                style={{
                  position: "absolute",
                  right: "100%",
                  top: "50%",
                  transform: "translateY(-50%)",
                  marginRight: 8,
                  width: 40,
                  height: 40,
                  objectFit: "contain",
                }}
              />
              Republic of the Philippines
              <br />
              Department of Finance
              <br />
              Bureau of Internal Revenue
            </div>
          </td>
          <td style={{ padding: 0 }} />
        </tr>
      </tbody>
    </table>
  );
}

function TitleRow() {
  return (
    <table style={TABLE_STYLE}>
      {cols(3, [17.4, 55.2, 27.4])}
      <tbody>
        <tr>
          <td
            style={{
              padding: "3px 4px 2px",
              textAlign: "center",
              verticalAlign: "middle",
              borderRight: HEAVY,
              color: INK,
            }}
          >
            <div style={{ fontSize: FONT, lineHeight: 1.15 }}>BIR Form No.</div>
            <div style={{ fontSize: "1.9rem", fontWeight: 600, lineHeight: 1.05 }}>
              2307
            </div>
            <div style={{ fontSize: FONT, lineHeight: 1.15 }}>
              January 2018 (ENCS)
            </div>
          </td>
          <td
            style={{
              padding: "3px 6px",
              textAlign: "center",
              verticalAlign: "middle",
              color: INK,
            }}
          >
            <div style={{ fontSize: "1.2rem", fontWeight: 600, lineHeight: 1.15 }}>
              Certificate of Creditable Tax
              <br />
              Withheld at Source
            </div>
          </td>
          <td
            style={{
              padding: "2px 3px 1px",
              borderLeft: HEAVY,
              verticalAlign: "top",
              color: INK,
            }}
          >
            <img
              src={encsBarcode}
              alt=""
              style={{
                width: "100%",
                // Stretched taller than natural aspect (objectFit fill) so
                // the barcode fills its corner of the title row.
                height: 42,
                objectFit: "fill",
                display: "block",
              }}
            />
            <div
              style={{
                fontSize: "0.55rem",
                textAlign: "right",
                lineHeight: 1.15,
                // Wider spacing between the characters (e.g. 2 3 0 7 …).
                letterSpacing: "0.15em",
                paddingTop: 2,
              }}
            >
              2307 01/18ENCS
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  );
}

function FillNote() {
  return (
    <div
      style={{
        padding: "0 4px",
        fontSize: FONT,
        lineHeight: 1.1,
        color: INK,
      }}
    >
      Fill in all applicable spaces. Mark all appropriate boxes with an
      &quot;X&quot;.
    </div>
  );
}

function PeriodRow({ periodFrom, periodTo }) {
  const hintSx = { ...graySx, fontStyle: "italic", paddingLeft: 6 };
  const boxCell = { ...graySx, padding: "3px 2px", textAlign: "left" };

  return (
    <table style={TABLE_STYLE} className="tnr-scope">
      {cols(7, [18.5, 4.4, 18.2, 21.6, 3, 18.2, 16])}
      <tbody>
        <tr style={{ height: 26 }}>
          <td style={graySx}>
            <b style={{ display: "inline-block", width: 22 }}>1</b>
            For the Period
          </td>
          <td style={graySx}>From</td>
          <td style={boxCell}>
            <EditableCell.Inline
              id="periodFrom"
              initialValue={periodFrom}
              renderDisplay={(v) => <DigitSlots value={v} {...dateSlots} />}
            />
          </td>
          <td style={hintSx}>(MM/DD/YYYY)</td>
          <td style={graySx}>To</td>
          <td style={boxCell}>
            <EditableCell.Inline
              id="periodTo"
              initialValue={periodTo}
              renderDisplay={(v) => <DigitSlots value={v} {...dateSlots} />}
            />
          </td>
          <td style={hintSx}>(MM/DD/YYYY)</td>
        </tr>
      </tbody>
    </table>
  );
}

// Parts I and II: one continuous gray block, with white inset input boxes.
// Columns: number | main | gap | zip | right gutter.
function PartyTable({
  part,
  number,
  role,
  tin,
  name,
  address,
  zip = "",
  showForeign = false,
}) {
  const numSx = { ...graySx, fontWeight: 700, paddingLeft: 6 };
  // Tight, even spacing like the official form: a small gap above each
  // label, and the field pulled close under its label (row 3/4/5… labels).
  const labelSx = { ...graySx, paddingTop: 3, paddingBottom: 0, lineHeight: 1.1 };
  const numLabelSx = { ...numSx, paddingTop: 3, lineHeight: 1.1 };
  const inputSx = {
    ...cellSx,
    backgroundColor: "#fff",
    height: 23,
  };

  return (
    <table style={TABLE_STYLE} className="tnr-scope">
      {cols(5, [2.7, 86.8, 0.95, 8.7, 0.8])}
      <tbody>
        <tr>
          <td colSpan={5} style={sectionHeaderSx}>
            {part} – {role} Information
          </td>
        </tr>

        {/* TIN */}
        <tr style={{ height: 30 }}>
          <td style={{ ...numSx, borderBottom: THIN }}>{number}</td>
          <td colSpan={4} style={{ ...graySx, padding: "4px 0", borderBottom: THIN }}>
            <div style={{ display: "flex", alignItems: "center" }}>
              <span style={{ flex: "0 0 30.7%" }}>
                Taxpayer Identification Number (<i>TIN</i>)
              </span>
              <span style={{ flex: "0 0 40.6%" }}>
                <EditableCell.Inline
                  id={`${part}TIN`}
                  initialValue={tin}
                  renderDisplay={(v) => (
                    <DigitSlots
                      value={v}
                      groups={[3, 3, 3, 5]}
                      groupSlotWidths={[17, 17, 17, 20]}
                      separators
                      padLength={14}
                    />
                  )}
                />
              </span>
            </div>
          </td>
        </tr>

        {/* Name */}
        <tr>
          <td style={numLabelSx}>{number + 1}</td>
          <td colSpan={4} style={labelSx}>
            {role}&apos;s Name{" "}
            <i>
              (Last Name, First Name, Middle Name for Individual OR Registered
              Name for Non-Individual)
            </i>
          </td>
        </tr>
        <tr>
          <td style={graySx} />
          <EditableCell
            id={`${part}Name`}
            colSpan={3}
            style={inputSx}
            align="left"
            initialValue={name}
            placeholder={`${role}'s name`}
          />
          <td style={graySx} />
        </tr>

        {/* Address + ZIP */}
        <tr>
          <td style={numLabelSx}>{number + 2}</td>
          <td style={labelSx}>Registered Address</td>
          <td style={graySx} />
          <td
            colSpan={2}
            style={{ ...labelSx, whiteSpace: "nowrap", overflow: "visible" }}
          >
            <b>{number + 2}A</b>&nbsp; ZIP Code
          </td>
        </tr>
        <tr>
          <td style={graySx} />
          <EditableCell
            id={`${part}Address`}
            colSpan={1}
            style={inputSx}
            align="left"
            initialValue={address}
            placeholder="Registered Address"
          />
          <td style={graySx} />
          <td colSpan={2} style={{ ...graySx, padding: 0, textAlign: "left" }}>
            <EditableCell.Inline
              id={`${part}Zip`}
              initialValue={zip}
              renderDisplay={(v) => (
                <DigitSlots value={v} groups={[4]} slotWidth={14} />
              )}
            />
          </td>
        </tr>

        {showForeign && (
          <>
            <tr>
              <td style={numLabelSx}>{number + 3}</td>
              <td colSpan={4} style={labelSx}>
                Foreign Address, <i>if applicable</i>
              </td>
            </tr>
            <tr>
              <td style={graySx} />
              <EditableCell
                id={`${part}ForeignAddress`}
                colSpan={3}
                style={inputSx}
                align="left"
              />
              <td style={graySx} />
            </tr>
          </>
        )}

        <tr style={{ height: 4 }}>
          <td colSpan={5} style={graySx} />
        </tr>
      </tbody>
    </table>
  );
}

// ATC picker cell for Part III detail lines. While hovering, the cell shows
// "Choose"; clicking opens a searchable popover of BIR ATC codes with their
// descriptions. Picking one writes the code into this cell and the
// description into the sibling description cell of the same row. The cell
// stays manually editable (click-to-type) when the picker doesn't apply.
// `codes` restricts the popover to one schedule group (GROUP_A for the
// Expanded Withholding Tax rows, GROUP_B + GROUP_C for the Business Tax
// rows); omit it to offer every ATC code.
function ATCSelectCell({ prefix, codes, lineAmount, lineTax, monthSlot = 1 }) {
  const ctx = React.useContext(PrintEditableContext);
  const id = `${prefix}-atc`;
  const value = ctx?.values?.[id] ?? "";
  const editingEnabled = ctx?.editingEnabled ?? false;
  const [anchorEl, setAnchorEl] = React.useState(null);
  const [hover, setHover] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [draft, setDraft] = React.useState("");
  const [editingText, setEditingText] = React.useState(false);
  const searchRef = React.useRef(null);
  const listRef = React.useRef(null);
  const selectedRef = React.useRef(null);

  const hasValue = value !== "" && value != null;
  const open = Boolean(anchorEl);
  const options = React.useMemo(
    () =>
      (codes ? codes : Object.values(ATC.ALL)).filter((entry) => {
        const q = query.trim().toLowerCase();
        if (!q) return true;
        return (
          entry.code.toLowerCase().includes(q) ||
          entry.description.toLowerCase().includes(q)
        );
      }),
    [codes, query]
  );

  React.useEffect(() => {
    if (!open) return;
    // Focus the search field as soon as the popover opens.
    const raf = requestAnimationFrame(() =>
      searchRef.current?.querySelector("input")?.focus(),
    );
    // When the line already has an ATC, scroll that row into view so the
    // highlighted "chosen" code is what you see.
    if (value) {
      const raf2 = requestAnimationFrame(() =>
        selectedRef.current?.scrollIntoView({ block: "center" }),
      );
      return () => {
        cancelAnimationFrame(raf);
        cancelAnimationFrame(raf2);
      };
    }
    return () => cancelAnimationFrame(raf);
    // `value` is read on open only — not re-run as the selection changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const commitText = () => {
    ctx?.setValue?.(id, draft.trim());
    setEditingText(false);
  };

  // Clear — wipe this whole line: description, ATC, months, total and tax.
  const clearRow = () => {
    ctx?.setValue?.(id, "");
    ctx?.setValue?.(`${prefix}-desc`, "");
    [1, 2, 3].forEach((m) => ctx?.setValue?.(`${prefix}-m${m}`, ""));
    ctx?.setValue?.(`${prefix}-total`, "");
    ctx?.setValue?.(`${prefix}-tax`, "");
    setAnchorEl(null);
    setQuery("");
  };

  const pickATC = (entry) => {
    ctx?.setValue?.(id, entry.code);
    // Drop the trailing "(Individual)" / "(Corporation)" payee tag from the
    // BIR description when populating the description cell.
    const description = String(entry.description ?? "")
      .replace(/\s*\(\s*(Individual|Corporation)\s*\)\s*$/i, "")
      .trim();
    ctx?.setValue?.(`${prefix}-desc`, description);

    // The picked line also carries the TOTALS (not per-item) in the month
    // column that matches the voucher's created month (Jan–Apr → 1st
    // Month, May–Aug → 2nd, Sep–Dec → 3rd): that month + Total get the
    // total income amount, Tax Withheld gets the total EWT.
    if (lineAmount != null && lineAmount !== "") {
      const slot = Math.min(3, Math.max(1, Number(monthSlot) || 1));
      ctx?.setValue?.(`${prefix}-m${slot}`, lineAmount);
      ctx?.setValue?.(`${prefix}-total`, lineAmount);
    }
    if (lineTax != null && lineTax !== "") {
      ctx?.setValue?.(`${prefix}-tax`, lineTax);
    }
    setAnchorEl(null);
    setQuery("");
  };

  return (
    <td
      style={{
        ...cellSx,
        ...part3ValueSx,
        position: "relative",
        // Slight trim of vertical padding only, so the picker cell takes a
        // little height off the empty detail rows.
        paddingTop: 1,
        paddingBottom: 1,
      }}
      className="print-editable-cell atc-select-cell"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <span
        role="button"
        tabIndex={0}
        title={editingEnabled ? "Choose ATC" : undefined}
        onClick={(e) => {
          if (!editingEnabled) return;
          if (editingText) return;
          setAnchorEl(e.currentTarget);
        }}
        onDoubleClick={(e) => {
          if (!editingEnabled) return;
          e.stopPropagation();
          setAnchorEl(null);
          setDraft(String(value ?? ""));
          setEditingText(true);
        }}
        onKeyDown={(e) => {
          if (!editingEnabled) return;
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setAnchorEl(e.currentTarget);
          }
        }}
        style={{
          cursor: editingEnabled ? "pointer" : "default",
          display: "block",
          width: "100%",
          textAlign: "center",
        }}
      >
        {editingText ? (
          <input
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commitText}
            onKeyDown={(e) => {
              if (e.key === "Enter") commitText();
              if (e.key === "Escape") setEditingText(false);
            }}
            style={{
              width: "100%",
              border: "none",
              outline: "none",
              background: "transparent",
              font: "inherit",
              textAlign: "center",
            }}
          />
        ) : hasValue ? (
          value
        ) : hover && editingEnabled ? (
          <span
            className="atc-select-cell-hint"
            style={{ fontStyle: "italic", fontSize: "0.58rem", color: "#555" }}
          >
            ▾ Choose
          </span>
        ) : (
          "\u00A0"
        )}
      </span>
      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={() => {
          setAnchorEl(null);
          setQuery("");
        }}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        transformOrigin={{ vertical: "top", horizontal: "center" }}
        slotProps={{
          paper: { sx: { width: 520, maxWidth: "92vw" } },
        }}
      >
        <div style={{ padding: 8 }}>
          <TextField
            ref={searchRef}
            autoFocus
            size="small"
            fullWidth
            placeholder="Search ATC code or description…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <List
            ref={listRef}
            dense
            sx={{
              maxHeight: 380,
              overflowY: "auto",
              mt: 0.5,
              p: 0,
              borderTop: `1px solid ${BAND_BG}`,
            }}
          >
            <ListItemButton onClick={clearRow}>
              <ListItemText
                primary="Clear"
                secondary="Clear this row"
                primaryTypographyProps={{
                  fontWeight: 700,
                  fontSize: "0.78rem",
                  color: "#b3261e",
                }}
                secondaryTypographyProps={{ fontSize: "0.72rem" }}
              />
            </ListItemButton>
            {options.length === 0 ? (
              <ListItemText primary="No ATC matches" sx={{ px: 1.5, py: 1 }} />
            ) : (
              options.map((entry) => {
                const isSelected =
                  String(value).toUpperCase() === entry.code;
                return (
                  <ListItemButton
                    key={entry.code}
                    ref={isSelected ? selectedRef : undefined}
                    selected={isSelected}
                    onClick={() => pickATC(entry)}
                  >
                    <ListItemText
                      primary={entry.code}
                      secondary={entry.description}
                      primaryTypographyProps={{
                        fontWeight: 700,
                        fontSize: "0.78rem",
                      }}
                      secondaryTypographyProps={{ fontSize: "0.72rem" }}
                    />
                  </ListItemButton>
                );
              })
            )}
          </List>
        </div>
      </Popover>
    </td>
  );
}

// Part III populated values (description, ATC, amounts, tax) sit a step
// larger than the form base text, with tight leading.
const part3ValueSx = { fontSize: "0.72rem", lineHeight: 1.1 };

// One blank detail line of the Part III tables.
function BlankLine({ prefix, codes, lineAmount, lineTax, monthSlot }) {
  const amountSx = { ...cellSx, ...part3ValueSx, textAlign: "right" };
  return (
    <tr style={{ height: 14 }} data-detail-row={prefix}>
      <EditableCell
        id={`${prefix}-desc`}
        style={{ ...cellSx, ...part3ValueSx }}
        align="left"
      />
      <ATCSelectCell
        prefix={prefix}
        codes={codes}
        lineAmount={lineAmount}
        lineTax={lineTax}
        monthSlot={monthSlot}
      />
      {[1, 2, 3].map((m) => (
        <EditableCell
          key={m}
          id={`${prefix}-m${m}`}
          style={amountSx}
          align="right"
          formatDisplay={money}
        />
      ))}
      <EditableCell
        id={`${prefix}-total`}
        style={amountSx}
        align="right"
        formatDisplay={money}
      />
      <EditableCell
        id={`${prefix}-tax`}
        style={amountSx}
        align="right"
        formatDisplay={money}
      />
    </tr>
  );
}

function DetailsTable({
  totalAmount,
  totalTax,
  monthSlot = 1,
  incomeRowCount = 10,
  businessRowCount = 10,
}) {
  const hdr = {
    ...bandSx,
    fontWeight: 700,
    textAlign: "center",
    lineHeight: 1.25,
  };
  const totalLabel = { ...bandSx, fontWeight: 700, textAlign: "left" };
  // Populated totals are shown in regular (non-bold) weight, slightly larger.
  const totalCell = {
    ...cellSx,
    ...part3ValueSx,
    textAlign: "right",
    fontWeight: 400,
  };

  // The Total row is the sum of the detail rows above it — per month column,
  // per Total column, and per Tax column — for each section. It reads the
  // live editable values, so picking an ATC or typing into a line above
  // updates the totals immediately. Until any income line carries an amount,
  // the income totals keep showing the voucher figures they opened with.
  const editableCtx = React.useContext(PrintEditableContext);
  const editableValues = editableCtx?.values ?? {};
  const columnCents = (kind, key) =>
    Array.from({ length: 10 }, (_, i) => editableValues[`${kind}-${i}-${key}`]).reduce(
      (sum, v) => sum + Math.round(toNum(v) * 100),
      0,
    );
  const hasColumnValue = (kind, key) =>
    Array.from({ length: 10 }, (_, i) => editableValues[`${kind}-${i}-${key}`]).some(
      (v) => v != null && v !== "",
    );
  const hasIncomeAmounts = ["m1", "m2", "m3", "total", "tax"].some((key) =>
    hasColumnValue("income", key),
  );
  const totalText = (kind, key, fallback = "") => {
    const cents = columnCents(kind, key);
    if (cents !== 0) return money(cents / 100);
    if (kind === "income" && !hasIncomeAmounts && fallback !== "") {
      return money(fallback);
    }
    return "\u00A0";
  };

  return (
    <table style={FLUSH_TABLE_STYLE}>
      {cols(7, [30.3, 7.5, 11.4, 11.8, 11.4, 11.4, 16.2])}
      <tbody>
        <tr>
          <td
            colSpan={7}
            style={{
              ...sectionHeaderSx,
              // FLUSH_TABLE_STYLE pulls this table 1px out over the box
              // frame, so a 1px side border sits on the frame's inner half
              // and reads as full 2px — the same thickness as the Part I/II
              // headers (a 2px border here would stick out and double up).
              borderLeft: THIN,
              borderRight: THIN,
            }}
          >
            Part III – Details of Monthly Income Payments and Taxes Withheld
          </td>
        </tr>
        <tr>
          <td rowSpan={2} style={{ ...hdr, fontSize: "0.7rem" }}>
            Income Payments Subject to Expanded Withholding Tax
          </td>
          <td rowSpan={2} style={{ ...hdr, fontSize: "0.7rem" }}>
            ATC
          </td>
          <td colSpan={4} style={{ ...hdr, padding: "0 4px", lineHeight: 1.1 }}>
            AMOUNT OF INCOME PAYMENTS
          </td>
          <td rowSpan={2} style={{ ...hdr, fontSize: "0.7rem" }}>
            Tax Withheld for the Quarter
          </td>
        </tr>
        <tr>
          {[
            "1st Month of the Quarter",
            "2nd Month of the Quarter",
            "3rd Month of the Quarter",
            "Total",
          ].map((label) => (
            <td key={label} style={hdr}>
              {label}
            </td>
          ))}
        </tr>

        {Array.from({ length: incomeRowCount }, (_, i) => (
          <BlankLine
            key={`income-${i}`}
            prefix={`income-${i}`}
            codes={Object.values(ATC.GROUP_A)}
            lineAmount={totalAmount}
            lineTax={totalTax}
            monthSlot={monthSlot}
          />
        ))}

        <tr style={{ height: 17 }}>
          <td style={totalLabel}>Total</td>
          <td style={cellSx} />
          <td style={totalCell}>{totalText("income", "m1")}</td>
          <td style={totalCell}>{totalText("income", "m2")}</td>
          <td style={totalCell}>{totalText("income", "m3")}</td>
          <td style={totalCell}>{totalText("income", "total", totalAmount)}</td>
          <td style={totalCell}>{totalText("income", "tax", totalTax)}</td>
        </tr>

        <tr>
          <td style={{ ...hdr, fontSize: "0.7rem", lineHeight: 1.1, paddingTop: 1, paddingBottom: 1 }}>
            Money Payments Subject to Withholding of Business Tax (Government
            &amp; Private)
          </td>
          {Array.from({ length: 6 }, (_, i) => (
            <td key={i} style={bandSx} />
          ))}
        </tr>
        {Array.from({ length: businessRowCount }, (_, i) => (
          <BlankLine
            key={`business-${i}`}
            prefix={`business-${i}`}
            codes={Object.values(ATC.GROUP_B).concat(
              Object.values(ATC.GROUP_C)
            )}
          />
        ))}
        <tr style={{ height: 17 }}>
          <td style={totalLabel}>Total</td>
          <td style={cellSx} />
          <td style={totalCell}>{totalText("business", "m1")}</td>
          <td style={totalCell}>{totalText("business", "m2")}</td>
          <td style={totalCell}>{totalText("business", "m3")}</td>
          <td style={totalCell}>{totalText("business", "total")}</td>
          <td style={totalCell}>{totalText("business", "tax")}</td>
        </tr>
      </tbody>
    </table>
  );
}

const ruled = { borderTop: THIN, borderBottom: THIN };

function SignatureRow({ prefix, dateOfIssue, signatory = "" }) {
  const payer = prefix === "payer";
  // Issue/Expiry digits use the same relative bump as the Part I/II values:
  // DigitSlots' 0.55rem glyphs → 0.62rem (span font added below).
  const dateDisplay = (v) => (
    <DigitSlots value={v} {...dateSlots} digitFontSize="0.95rem" />
  );
  // This table is pulled 1px out over the box frame (FLUSH_TABLE_STYLE),
  // so the edge cells each carry the 1px side border that completes the
  // frame's 2px thickness — same as the Part III header.
  const labelCell = {
    ...graySx,
    ...ruled,
    textAlign: "center",
    // Modest trim: less top/bottom padding (row height stays 30px below).
    lineHeight: 1.15,
    paddingTop: 1,
    paddingBottom: 1,
  };
  const dateCell = { ...graySx, ...ruled, padding: "2px 4px", textAlign: "left" };
  // Gray wrapper cell for the Agent No. field: the official form leaves gray
  // space above and below that white input box, so it sits inset instead of
  // stretching full-height against the row borders.
  const agentNoCell = { ...graySx, ...ruled, padding: "2px 6px" };
  const firstLabelCell = {
    ...labelCell,
    borderLeft: THIN,
  };
  const lastDateCell = {
    ...dateCell,
    borderRight: THIN,
    // Bring the Expiry boxes close to the right frame border (same size as
    // the Issue boxes) — just a small gap from the borderline.
    paddingRight: 7,
  };

  return (
    <>
      {/* blank signature area */}
      <tr>
        <EditableCell
          id={`${prefix}Signature`}
          colSpan={6}
          style={{
            ...cellSx,
            ...ruled,
            // Same 1px side-border fix as the Part III header (FLUSH_TABLE_STYLE
            // pulls this table 1px out over the box frame).
            borderLeft: THIN,
            borderRight: THIN,
            height: 38,
            textAlign: "center",
            // Populated signatory name: regular (non-bold) weight, sized a
            // little larger than the form's base text.
            fontWeight: 400,
            fontSize: "0.72rem",
            textTransform: "uppercase",
          }}
          align="center"
          verticalAlign="bottom"
          initialValue={signatory}
        />
      </tr>
      <tr>
        <td
          colSpan={6}
          style={{
            ...labelCell,
            borderLeft: THIN,
            borderRight: THIN,
            // Slimmer above/below: less padding and tighter leading.
            padding: "1px 5px",
            lineHeight: 1.1,
          }}
        >
          Signature over Printed Name of{" "}
          {payer ? "Payor/Payor’s" : "Payee/Payee’s"} Authorized
          Representative/Tax Agent
          <br />
          <i>(Indicate Title/Designation and TIN)</i>
        </td>
      </tr>
      <tr style={{ height: 30 }}>
        <td style={firstLabelCell}>
          Tax Agent Accreditation No./
          <br />
          Attorney’s Roll No. (if applicable)
        </td>
        <td style={agentNoCell}>
          <EditableCell.Inline
            id={`${prefix}AgentNo`}
            wide
            style={{
              display: "block",
              backgroundColor: "#fff",
              border: THIN,
              boxSizing: "border-box",
              height: 23,
              lineHeight: "23px",
              // Slightly larger than the form base, like other populated data.
              fontSize: "0.72rem",
              // Breathing room above and below the white box inside its
              // gray cell — the box no longer touches the row borders.
              margin: "2px 0",
              padding: "0 4px",
            }}
          />
        </td>
        <td style={labelCell}>
          Date of Issue
          <br />
          <i style={{ fontSize: "0.55rem" }}>(MM/DD/YYYY)</i>
        </td>
        <td style={dateCell} className="tnr-scope">
          <EditableCell.Inline
            id={`${prefix}IssueDate`}
            initialValue={dateOfIssue}
            renderDisplay={dateDisplay}
          />
        </td>
        <td style={labelCell}>
          Date of Expiry
          <br />
          <i style={{ fontSize: "0.55rem" }}>(MM/DD/YYYY)</i>
        </td>
        <td style={lastDateCell} className="tnr-scope">
          <EditableCell.Inline
            id={`${prefix}ExpiryDate`}
            renderDisplay={dateDisplay}
          />
        </td>
      </tr>
    </>
  );
}

function DeclarationAndSignatures({ dateOfIssue, payerSignatory, payeeName }) {
  return (
    <table style={FLUSH_TABLE_STYLE}>
      {cols(6, [23, 21, 10.5, 18, 10.5, 17])}
      <tbody>
        <tr>
          <td
            colSpan={6}
            style={{
              ...graySx,
              // Same 1px side-border fix as the Part III header (FLUSH_TABLE_STYLE
              // pulls this table 1px out over the box frame).
              borderLeft: THIN,
              borderRight: THIN,
              padding: "4px 6px",
              textAlign: "justify",
              textIndent: 28,
              lineHeight: 1.35,
              fontSize: "0.66rem",
            }}
          >
            We declare under the penalties of perjury that this certificate has
            been made in good faith, verified by us, and to the best of our
            knowledge and belief, is true and correct, pursuant to the
            provisions of the National Internal Revenue Code, as amended, and
            the regulations issued under authority thereof. Further, we give
            our consent to the processing of our information as contemplated
            under the *Data Privacy Act of 2012 (R.A. No. 10173) for legitimate
            and lawful purposes.
          </td>
        </tr>
        <SignatureRow
          prefix="payer"
          dateOfIssue={dateOfIssue}
          signatory={payerSignatory}
        />
        <tr>
          <td
            colSpan={6}
            style={{
              ...graySx,
              // Same 1px side-border fix as the Part III header (FLUSH_TABLE_STYLE
              // pulls this table 1px out over the box frame).
              borderLeft: THIN,
              borderRight: THIN,
              borderTop: HEAVY,
              borderBottom: THIN,
              textAlign: "center",
              fontWeight: 700,
              fontSize: "0.7rem",
              lineHeight: 1.1,
              padding: "0 4px",
            }}
          >
            CONFORME:
          </td>
        </tr>
        <SignatureRow
          prefix="payee"
          dateOfIssue={dateOfIssue}
          signatory={payeeName}
        />
      </tbody>
    </table>
  );
}

// The 2307 must ALWAYS fit exactly one page, whatever sheet is picked in
// the PrintPreview menu (paper size / orientation / margin). Part III ships
// with 10 + 10 detail lines; when the rendered form is taller than the
// usable height of the CHOSEN sheet, trailing EMPTY lines come off first —
// starting from the last line of the form (business-9) upward. A line the
// user filled (description, ATC, or any amount) is never removed, and
// trimmed lines return as soon as there is room again (e.g. picking a
// taller sheet). If even the minimum form (no detail lines) is taller than
// the chosen sheet, the overflow is left to PrintPreview's own pagination
// rather than deleting filled content.
const DETAIL_ROW_COUNT = 10;
// One Part III detail line is 14px tall, but its inputs can make it taller
// (e.g. a wrapped description). Measure the line heights in the DOM and
// fall back to the nominal 14px.
const EMPTY_ROW_HEIGHT = 14;
const PAGE_FIT_EPSILON = 1;

function usablePageHeightPx(printControls) {
  // Height of the sheet the user actually picked in the menu — paper size,
  // orientation and margins all come from the live controls, so switching
  // to a shorter sheet (or Wide/Custom margins, or landscape) re-trims the
  // form to still fit one page. Falls back to Folio/Narrow only before the
  // first controls report arrives.
  const paperKey = printControls?.paperSize || "8.5x13";
  const marginKey = printControls?.margin || "Narrow";
  const size = PAPER_SIZES[paperKey] ?? FALLBACK_PRINT_LAYOUT_SIZE;
  const mmToPx = 96 / 25.4;
  const fullHeight =
    printControls?.orientation === "landscape" ? size.wPx : size.hPx;
  const mv = printControls?.marginValues;
  let marginTopMm;
  let marginBottomMm;
  if (mv && Number.isFinite(Number(mv.top)) && Number.isFinite(Number(mv.bottom))) {
    marginTopMm = Number(mv.top);
    marginBottomMm = Number(mv.bottom);
  } else {
    const presetMm = parseFloat(MARGINS[marginKey]?.print) || 0;
    marginTopMm = presetMm;
    marginBottomMm = presetMm;
  }
  return Math.max(
    1,
    fullHeight - (marginTopMm + marginBottomMm) * mmToPx,
  );
}

const FALLBACK_PRINT_LAYOUT_SIZE = { label: "8.5 × 13", wMm: 216, hMm: 330, wPx: 816, hPx: 1248 };

function rowTexts(root, kind, index) {
  const row = root.querySelector(`[data-detail-row="${kind}-${index}"]`);
  if (!row) return "";
  return Array.from(row.querySelectorAll(".print-editable-cell"))
    .map((cell) => {
      // Ignore the hovering "▾ Choose" hint of the ATC picker cell.
      if (cell.classList?.contains("atc-select-cell")) {
        const hint = cell.querySelector(".atc-select-cell-hint");
        if (hint) {
          const clone = cell.cloneNode(true);
          clone.querySelector(".atc-select-cell-hint")?.remove();
          return String(clone.textContent ?? "").trim();
        }
      }
      return String(cell.textContent ?? "").trim();
    })
    .filter(Boolean)
    .join(" ");
}

function averageRowHeight(root) {
  const heights = Array.from(root.querySelectorAll("[data-detail-row]"))
    .map((row) => row.getBoundingClientRect().height)
    .filter((height) => height > 0);
  if (!heights.length) return EMPTY_ROW_HEIGHT;
  return heights.reduce((sum, height) => sum + height, 0) / heights.length;
}

// True height of the form in unscaled layout pixels. `root` sits inside
// PrintPreview's clipped, translated preview box, so neither scrollHeight
// nor getBoundingClientRect().height is trustworthy on their own: the rect
// is scaled by the preview zoom and the clipped ancestor can cap
// scrollHeight. Measure instead as (bottom of the last form element, in
// rect coords) − (top of the form root), divided by the zoom scale — the
// same trick PrintPreview's band pagination uses. The result is what
// PrintPreview paginates against, so comparing it with the usable height
// of the picked sheet decides page 1 vs. page 2 correctly.
function measureFormHeightPx(root) {
  const rootRect = root.getBoundingClientRect();
  const scaleFactor = root.offsetHeight
    ? rootRect.height / root.offsetHeight
    : 1;
  const safeScale = scaleFactor > 0 && Number.isFinite(scaleFactor) ? scaleFactor : 1;
  let bottom = rootRect.top;
  root.querySelectorAll("*").forEach((el) => {
    const rect = el.getBoundingClientRect();
    if (rect.height > 0 || rect.bottom > bottom) {
      if (rect.bottom > bottom) bottom = rect.bottom;
    }
  });
  const heightPx = (bottom - rootRect.top) / safeScale;
  return Number.isFinite(heightPx) && heightPx > 0
    ? heightPx
    : root.offsetHeight || root.scrollHeight || 0;
}

export default function Preview2307View({
  periodFrom = "",
  periodTo = "",
  dateOfIssue = "",
  payeeTIN = "",
  payeeName = "",
  payeeAddress = "",
  payeeZip = "",
  payerTIN = "",
  payerName = "",
  payerAddress = "",
  payerZip = "",
  totalAmount = 0,
  totalTax = 0,
  monthSlot = 1,
  payerSignatory = "",
  pdfFileName,
}) {
  const navigate = useNavigate();
  const [printControls, setPrintControls] = React.useState(null);
  const [detailCounts, setDetailCounts] = React.useState({
    income: DETAIL_ROW_COUNT,
    business: DETAIL_ROW_COUNT,
  });
  const fitRootRef = React.useRef(null);
  const detailCountsRef = React.useRef(detailCounts);
  detailCountsRef.current = detailCounts;

  // Trim only trailing EMPTY Part III lines, alternating between the two
  // sections — one empty Business Tax line, then one empty Income Payments
  // line, then back to Business, and so on — so both sections keep a similar
  // number of blank lines instead of one section being stripped bare first.
  // Within each section the trim still comes off the last line upward, a line
  // the user filled is never removed, and trimmed lines are restored (also
  // alternating, in reverse order) as soon as there is room again (e.g. a
  // shorter address or a taller sheet picked in the menu).
  //
  // The budget is the usable height of the sheet picked in the menu
  // (`printControls.paperSize/orientation/margin`), so changing the picker
  // re-runs this fit against the new page height: a shorter sheet sheds more
  // empty lines, a taller one brings them back. Heights are measured in
  // unscaled layout pixels (see measureFormHeightPx) because the form lives
  // inside PrintPreview's zoom-scaled, clipped preview box.
  //
  // Trimming changes the row count, which re-renders the form and re-runs
  // this effect (detailCounts is a dependency) until the form fits — the
  // loop always terminates because counts only move toward the fit and a
  // filled line stops the trim.
  const fitSignatureValue = `${detailCounts.income}:${detailCounts.business}:${payeeAddress}:${payerAddress}:${payeeZip}:${payerZip}:${periodFrom}:${periodTo}:${dateOfIssue}`;
  const controlsSignature = printControls
    ? [
        printControls.viewMode,
        printControls.paperSize,
        printControls.orientation,
        printControls.margin,
        printControls.marginValues?.top,
        printControls.marginValues?.bottom,
        printControls.marginValues?.left,
        printControls.marginValues?.right,
        printControls.marginValues?.header,
        printControls.marginValues?.footer,
      ].join(":")
    : "";
  React.useLayoutEffect(() => {
    if (!printControls) return;
    const root = fitRootRef.current;
    if (!root) return;

    const counts = detailCountsRef.current;
    const available = usablePageHeightPx(printControls);
    const rootRect = root.getBoundingClientRect();
    const scaleFactor = root.offsetHeight
      ? rootRect.height / root.offsetHeight
      : 1;
    const safeScale =
      scaleFactor > 0 && Number.isFinite(scaleFactor) ? scaleFactor : 1;
    const rowHeightPx = (row) => {
      const h = row
        ? row.getBoundingClientRect().height / safeScale
        : EMPTY_ROW_HEIGHT;
      return h > 0 && Number.isFinite(h) ? h : EMPTY_ROW_HEIGHT;
    };
    const totalHeight = measureFormHeightPx(root);
    if (!totalHeight) return;
    const free = available - totalHeight;

    if (free < -PAGE_FIT_EPSILON) {
      const overBy = totalHeight - available;
      const next = { ...counts };
      let remaining = overBy;

      // Alternate between the sections: one trailing empty Business Tax
      // line, then one trailing empty Income Payments line, and so on, so
      // neither section is emptied while the other still has blanks. A
      // filled line (or an exhausted section) simply passes its turn to the
      // other section; filled lines themselves are never removed.
      let turn = "business";
      while (remaining > PAGE_FIT_EPSILON) {
        const other = turn === "business" ? "income" : "business";
        const tryTrim = (kind) => {
          if (next[kind] <= 0) return false;
          const index = next[kind] - 1;
          if (rowTexts(root, kind, index)) return false;
          const row = root.querySelector(
            `[data-detail-row="${kind}-${index}"]`,
          );
          remaining -= rowHeightPx(row);
          next[kind] -= 1;
          return true;
        };
        const trimmedTurn = tryTrim(turn);
        const trimmedOther = trimmedTurn ? false : tryTrim(other);
        if (!trimmedTurn && !trimmedOther) break;
        // Keep alternating from the section after the one just trimmed.
        turn = trimmedTurn ? other : turn;
      }

      if (
        next.income !== counts.income ||
        next.business !== counts.business
      ) {
        setDetailCounts(next);
      }
      return;
    }

    if (free <= PAGE_FIT_EPSILON) return;
    // Free space: bring back as many trimmed lines as fit. Row heights are
    // measured unscaled (rect height ÷ zoom) with the nominal fallback.
    const measured = Array.from(
      root.querySelectorAll("[data-detail-row]"),
    )
      .map((row) => row.getBoundingClientRect().height / safeScale)
      .filter((height) => height > 0 && Number.isFinite(height));
    const rowHeight = measured.length
      ? measured.reduce((sum, h) => sum + h, 0) / measured.length
      : EMPTY_ROW_HEIGHT;
    const back = Math.floor(free / (rowHeight || EMPTY_ROW_HEIGHT));
    if (back <= 0) return;

    const next = { ...counts };
    let add = back;
    // Restore alternating too, mirroring the trim: one Business Tax line,
    // then one Income Payments line, and so on, until the restored lines
    // would fill the free space.
    let restoreTurn = "business";
    while (add > 0) {
      const other = restoreTurn === "business" ? "income" : "business";
      const tryRestore = (kind) => {
        if (next[kind] >= DETAIL_ROW_COUNT) return false;
        next[kind] += 1;
        return true;
      };
      const restoredTurn = tryRestore(restoreTurn);
      const restoredOther = restoredTurn ? false : tryRestore(other);
      if (!restoredTurn && !restoredOther) break;
      if (restoredTurn) add -= 1;
      if (restoredOther) add -= 1;
      restoreTurn = restoredTurn ? other : restoreTurn;
    }

    if (next.income !== counts.income || next.business !== counts.business) {
      setDetailCounts(next);
    }
    // Re-run after every render that changes the form size or the page setup.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detailCounts, fitSignatureValue, controlsSignature]);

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
      title="2307 Preview"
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
        {...getPrintLayoutProps("2307")}
        onExport={() => console.log("wire up export")}
        onControlsReady={setPrintControls}
        hideHeaderControls={true}
        showSystemGenerated={false}
        pdfFileName={pdfFileName}
      >
        {/* Times New Roman is scoped to the Period row and the Part I/II
            populated data only (see .tnr-scope below) — everything else
            keeps the form's Arial face. */}
        <style>{`
          /* !important so this beats the cells' inline fontSize from cellSx. */
          .tnr-scope .print-editable-cell,
          .tnr-scope .print-editable-cell > span {
            font-family: "Times New Roman", Times, serif;
            font-size: 0.82rem !important;
          }
          /* Digit-box values (period dates, TINs, ZIPs) sit in DigitSlots
             spans — bump their digit glyphs proportionally too. */
          .tnr-scope .print-editable-cell span span {
            font-size: 0.95rem !important;
          }
          .tnr-scope .print-editable-cell input {
            font-size: 0.82rem !important;
          }
        `}</style>
        <div ref={fitRootRef}>
          <TopBanner />
          <div style={BOX_STYLE}>
            <TitleRow />
            <Section>
              <FillNote />
            </Section>
            <Section>
              <PeriodRow periodFrom={periodFrom} periodTo={periodTo} />
            </Section>
            <Section>
              <PartyTable
                part="Part I"
                number={2}
                role="Payee"
                tin={payeeTIN}
                name={payeeName}
                address={payeeAddress}
                zip={payeeZip}
                showForeign
              />
            </Section>
            <Section>
              <PartyTable
                part="Part II"
                number={6}
                role="Payor"
                tin={payerTIN}
                name={payerName}
                address={payerAddress}
                zip={payerZip}
              />
            </Section>
            <Section>
              <DetailsTable
                totalAmount={totalAmount}
                totalTax={totalTax}
                monthSlot={monthSlot}
                incomeRowCount={detailCounts.income}
                businessRowCount={detailCounts.business}
              />
            </Section>
            <Section>
              <DeclarationAndSignatures
                dateOfIssue={dateOfIssue}
                payerSignatory={payerSignatory}
                payeeName={payeeName}
              />
            </Section>
          </div>
          <div
            style={{
              fontFamily: "Arial, Helvetica, sans-serif",
              fontSize: FONT,
              color: INK,
              padding: "2px 6px",
            }}
          >
            *NOTE: The BIR Data Privacy is in the BIR website (www.bir.gov.ph)
          </div>
        </div>
      </PrintPreview>
    </PageLayout>
  );
}