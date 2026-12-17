import { useLocation } from "react-router-dom";
import getPostalPH from "use-postal-ph";
import useKeysLabels from "../../../../../hooks/useKeysLabels.js";
import { getItem } from "../../../../../utils/storage/localStorage.js";
import {
  ewtOfOption,
  totalEWT,
  phpRoundHalfUp,
} from "../../../../../utils/helpers/calculateEWT.js";

// PHLPost / PSGC postal codes compiled by use-postal-ph (updated Oct 2026).
const POSTAL_PLACES = getPostalPH().fetchDataLists({ limit: 20000 }).data ?? [];

const normalize = (value) =>
  String(value ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, " ")
    .trim();

/**
 * Resolve a ZIP from a registered address. A ZIP already written in the
 * address wins; otherwise the city / municipality is matched against the
 * postal dataset. Where a town name repeats across provinces, one whose
 * province also appears in the address is preferred.
 */
export function zipFromAddress(address) {
  const raw = String(address ?? "");
  const written = raw.match(/\b\d{4}\b/g);
  if (written?.length) return written[written.length - 1];

  const text = ` ${normalize(raw)} `;
  let best = null;
  for (const place of POSTAL_PLACES) {
    const town = normalize(place.municipality);
    if (town.length < 4) continue;
    if (!text.includes(` ${town} `) && !text.includes(` ${town} CITY `))
      continue;
    const province = normalize(place.location);
    const score =
      town.length +
      (province && text.includes(` ${province} `) ? 100 : 0) +
      Number(place.post_code || 0) / 10000;
    if (!best || score > best.score) best = { score, zip: place.post_code };
  }
  return best?.zip != null ? String(best.zip) : "";
}

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const pad = (n) => String(n).padStart(2, "0");
const mmddyyyy = (d) =>
  `${pad(d.getMonth() + 1)}/${pad(d.getDate())}/${d.getFullYear()}`;

/**
 * Which "Month of the Quarter" column the totals land in, based on the
 * voucher's created month: Jan–Apr → 1st Month, May–Aug → 2nd Month,
 * Sep–Dec → 3rd Month. When no voucher date was handed over (the editor
 * opened outside a voucher), the current month decides.
 */
function monthSlotOf(voucherCreatedDate) {
  const parsed = voucherCreatedDate ? new Date(voucherCreatedDate) : null;
  const month =
    parsed && !Number.isNaN(parsed.getTime())
      ? parsed.getMonth()
      : new Date().getMonth();
  if (month <= 3) return 1; // Jan–Apr
  if (month <= 7) return 2; // May–Aug
  return 3; // Sep–Dec
}

// The certificate period covers the current month — from its first day to
// its last day — regardless of the PO's own date.
function monthRange() {
  const now = new Date();
  return {
    from: new Date(now.getFullYear(), now.getMonth(), 1),
    to: new Date(now.getFullYear(), now.getMonth() + 1, 0),
  };
}

/**
 * Data for the BIR Form 2307 print preview.
 *
 * Everything arrives in the route state handed over by the Freight / EWT
 * modal: the PO, its options, and the EWT values/types currently on screen.
 * The payee is the supplier (recipient of the income); the payor is the
 * company doing the withholding.
 */
export default function usePreview2307() {
  const location = useLocation();
  const { userTypes, defaultUserType } = useKeysLabels();
  const routeState = location.state || {};
  const {
    po = null,
    options = [],
    assigneeLinks = [],
    isAssigneeType = false,
    supplier = null,
    company = null,
    ewtValues = {},
    ewtTypes = {},
    voucherCreatedDate = null,
  } = location.state || {};

  const opts = Array.isArray(options) ? options : [];
  const first = opts[0]?.purchase_option ?? null;
  const payee = isAssigneeType
    ? (assigneeLinks[0]?.assignee ?? {})
    : (supplier ?? first?.supplier ?? {});
  const payer = company ?? first?.transaction_item?.transaction?.company ?? {};

  const poNo = po?.strPurchaseOrderNo ?? "—";

  // One certificate line per PO option.
  const isVatSupplier = !isAssigneeType && (Number(payee?.bVAT) === 1 || payee?.bVAT === true);

  const rows = isAssigneeType
    ? assigneeLinks.map((a, idx) => ({
        id: a.nAssigneeLinkId ?? idx,
        description: a.strParticular ?? "—",
        subline: "",
        atc: "",
        amount: Number(a.dAmount ?? 0) * Number(a.nQuantity ?? 1),
        gross: Number(a.dAmount ?? 0) * Number(a.nQuantity ?? 1),
        tax: Number(a.dEWT ?? 0),
        ewtType: "",
      }))
    : opts.map((opt, idx) => {
        const p = opt?.purchase_option ?? {};
        const id = p.nPurchaseItemId ?? idx;
        const brandModel = [p.strBrand, p.strModel].filter(Boolean).join(" · ");
        const itemName = p.transaction_item?.strName ?? "";
        const edited = ewtValues[id];
        const totalCost = num(p.nQuantity) * num(p.dUnitPrice);
        const birIncomeBase = isVatSupplier
          ? phpRoundHalfUp(totalCost / 1.12, 2)
          : phpRoundHalfUp(totalCost, 2);

        return {
          id,
          description: brandModel || itemName || poNo,
          subline: brandModel && itemName ? itemName : "",
          atc: "",
          amount: birIncomeBase,
          gross: totalCost,
          tax:
            edited !== undefined && edited !== ""
              ? num(edited)
              : ewtOfOption(opt),
          ewtType: ewtTypes[id] ?? p.cEWTType ?? "",
        };
      });

  // ── The 2307's Income Payment total ──────────────────────────────────
  const incomePaymentTotal = isAssigneeType
    ? assigneeLinks.reduce(
        (sum, a) => sum + Number(a.dAmount ?? 0) * Number(a.nQuantity ?? 1),
        0,
      )
    : phpRoundHalfUp(
        opts.reduce((sum, opt) => {
          const p = opt?.purchase_option ?? {};
          const tc = num(p.nQuantity) * num(p.dUnitPrice);
          return sum + (isVatSupplier ? tc / 1.12 : tc);
        }, 0),
        2,
      );
  const voucherEwtDerived = isAssigneeType
    ? assigneeLinks.reduce((sum, a) => sum + Number(a.dEWT ?? 0), 0)
    : totalEWT(opts);

  const totalAmount = incomePaymentTotal;
  const totalTax = routeState?.voucherEwt != null
    ? num(routeState.voucherEwt)
    : voucherEwtDerived;

  const { from, to } = monthRange();

  const payeeNickname = isAssigneeType
    ? (payee?.strAssigneeNickName ?? "")
    : (payee?.strSupplierNickName ?? payee?.strSupplierName ?? "");
  const companyNick =
    payer?.strCompanyNickName ?? payer?.strCompanyName ?? "";
  const pdfFileName = `${isAssigneeType ? "Assignee" : poNo}(${payeeNickname})-2307(${companyNick})`
    .replace(/[\\/:*?"<>|]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  // The payor's signature line carries the user who is printing the form
  // and that user's role/designation from the mappings.
  const currentUser = getItem("user", {});
  const userFullName = [currentUser?.strFName, currentUser?.strLName]
    .filter(Boolean)
    .join(" ")
    .trim();
  const userRole =
    userTypes?.[currentUser?.cUserType] ??
    defaultUserType?.[currentUser?.cUserType] ??
    "";
  const payerSignatory = [userFullName, userRole].filter(Boolean).join(" / ");

  return {
    poNo,

    periodFrom: mmddyyyy(from),
    periodTo: mmddyyyy(to),
    dateOfIssue: mmddyyyy(new Date()),

    // Part I — Payee (the supplier or assignee).
    payeeTIN: payee?.strTIN ?? "",
    payeeName: String(payee?.strSupplierName ?? payee?.strAssigneeName ?? "").toUpperCase(),
    payeeAddress: String(payee?.strAddress ?? "").toUpperCase(),
    payeeZip: zipFromAddress(payee?.strAddress),

    // Part II — Payor (the withholding company).
    payerTIN: payer?.strTIN ?? "",
    payerName: String(payer?.strCompanyName ?? "").toUpperCase(),
    payerAddress: String(payer?.strAddress ?? "").toUpperCase(),
    payerZip: zipFromAddress(payer?.strAddress),

    // Part III — one row per PO line plus its totals. `monthSlot` (1/2/3)
    // is the "Month of the Quarter" column the totals populate when an ATC
    // is picked, from the voucher's created month.
    rows,
    totalAmount,
    totalTax,
    monthSlot: monthSlotOf(voucherCreatedDate),

    payerSignatory,
    pdfFileName,
  };
}
