import { fmtDateTime } from "../../../utils/helpers/timeZone.js";

// ─────────────────────────────────────────────────────────────────────
// INVENTORY ROW SHAPE — one mapper, every consumer.
//
// Raw getInventory() entries → the row the shared Items table paints
// (brand/model, ABS quantity, formatted date). Used by the inventory page
// and by the shared JEV viewer, so the two can never drift apart.
//
//   qty > 0 → received batch,  qty < 0 → delivered batch.
//   Status 'A' rows arrive already aggregated by the API (one entry per
//   purchase item per direction, carrying that group's nJEVId).
// ─────────────────────────────────────────────────────────────────────
// The TRANSACTION ITEM a batch was bought/sold as. Laravel serialises the
// relation under its snake_case name ("transaction_item"), so both
// spellings are read — the mapper and the helpers below share this one
// lookup.
export const purchaseOptionOf = (r) => {
  const raw = r?._raw ?? r;
  return raw?.purchaseOption ?? raw?.purchase_option ?? null;
};

const txnItemOf = (r) => {
  const opt = purchaseOptionOf(r);
  return opt?.transactionItem ?? opt?.transaction_item ?? null;
};

// Add-on lines are their own item line and carry the ADD-ONS badge. The API
// ships the full purchaseOption on every inventory row, so this needs no
// extra request.
export const isAddOnRow = (r) => {
  const opt = purchaseOptionOf(r);
  return Number(opt?.bAddOn) === 1 || opt?.bAddOn === true;
};

export const mapInventoryItems = (items = []) =>
  (items ?? []).map((i) => {
    // Two shapes reach here: the aggregated inventory list (camelCase
    // relations) and a JEV's raw `inventories` (serialized snake_case by
    // Laravel). Read both so the fallback rows are not blank.
    const opt = purchaseOptionOf(i);
    const ti = txnItemOf(i);
    const txn = ti?.transaction ?? null;

    return {
      _raw: i,
      id: i.nInventoryId,
      nInventoryId: i.nInventoryId,
      // The ITEM NAME the batch was bought as — the transaction item's own
      // strName. The Items table prints it UPPERCASE under brand · model.
      strItemName: ti?.strName ?? "",
      // "·" (U+00B7 middle dot) sits on the x-height, so it reads as a
      // centred separator where a "|" looked like a table edge.
      strBrandModel:
        [opt?.strBrand, opt?.strModel]
          .map((v) => v?.trim())
          .filter(Boolean)
          .join(" · ") || "—",
      strUOM: opt?.strUOM ?? "—",
      dUnitPrice: Number(opt?.dUnitPrice ?? 0).toLocaleString("en-PH", {
        minimumFractionDigits: 2,
      }),
      nQuantity: Math.abs(i.nQuantity),
      isAddOn: isAddOnRow(i),
      // The JEV stamped on the batch — the Pending JEV group split and the
      // group's JEV section both read this from the mapped row.
      nJEVId: i.nJEVId ?? null,
      cStatus: i.cStatus,
      dtLog: fmtDateTime(i.dtLog),
      strSupplierNickName:
        i.strSupplierNickName ?? opt?.supplier?.strSupplierNickName ?? "—",
      strClientNickName:
        i.strClientNickName ?? txn?.client?.strClientNickName ?? "—",
      strCompanyNickName:
        i.strCompanyNickName ?? txn?.company?.strCompanyNickName ?? "—",
      strAONickName: i.strAONickName ?? txn?.user?.strNickName ?? "—",
      // The PO the batch was bought on — every row prints it above its
      // brand · model, as the link into Item Purchasing.
      strPurchaseOrderNo: i.strPurchaseOrderNo ?? "—",
      // …and its id — the PO code is a link to the PO in Item Purchasing.
      nPurchaseOrderId: i.nPurchaseOrderId ?? null,
      // The TRANSACTION the batch belongs to — what the items header card
      // prints on BOTH sides (a received batch was bought for it, a
      // delivered batch left on it).
      strTransactionCode: txn?.strCode ?? "—",
      // The transaction's own title — used as the label of a transaction
      // section when a table spans more than one transaction.
      strTransactionTitle: txn?.strTitle ?? "",
    };
  });

// Worth of ONE row = |qty| × unit price. Shared by the group total, the
// per-JEV expected total (the cap an entry form may reach) and the Grand
// Total the Items table prints.
export const itemTotal = (r) => {
  const lineTotal = (line) =>
    Math.abs(Number(line?._raw?.nQuantity ?? 0)) *
    Number(purchaseOptionOf(line)?.dUnitPrice ?? 0);
  const mainTotal = lineTotal(r);
  const addOnsTotal = (r?.addOns ?? []).reduce(
    (sum, a) => sum + lineTotal(a),
    0,
  );
  return mainTotal + addOnsTotal;
};

// ─────────────────────────────────────────────────────────────────────
// DELIVERED SIDE — where the two SELLING price columns belong. A selling
// price is what a client was charged, so it only means anything once the
// batch has gone OUT; a received batch only ever has its cost.
//
// Two shapes reach the table: a pending delivery (raw nQuantity < 0) and
// the API's aggregated entry after finalizing (cStatus 'D', quantity
// already turned positive) — so the status is checked first.
// ─────────────────────────────────────────────────────────────────────
export const isDeliveredRow = (r) => {
  const raw = r?._raw ?? r;
  if (String(raw?.cStatus ?? "").toUpperCase() === "D") return true;
  return Number(raw?.nQuantity ?? 0) < 0;
};

export const hasDeliveredRows = (rows = []) =>
  (rows ?? []).some(isDeliveredRow);

// ─────────────────────────────────────────────────────────────────────
// THE HOOKUP TO THE SELLING PRICE — tblitempricings is keyed by the
// TRANSACTION ITEM a batch was bought as, and the price itself sits on
// the CHOSEN pricing set of that item's TRANSACTION (see
// useSellingPrices.js, which mirrors how item-purchasing's ArrivePanel
// reads it).
// ─────────────────────────────────────────────────────────────────────
export const rowTransactionId = (r) => {
  const opt = purchaseOptionOf(r);
  const ti = txnItemOf(r);
  return (
    ti?.transaction?.nTransactionId ??
    ti?.nTransactionId ??
    opt?.nTransactionId ??
    null
  );
};

// The human-facing code of that same transaction — Pending JEV groups are
// keyed by transaction, so the group row prints which sale/movement it is.
export const rowTransactionCode = (r) => {
  const txn = txnItemOf(r)?.transaction ?? null;
  return txn?.strCode ?? "—";
};

export const rowTransactionItemId = (r) => {
  const opt = purchaseOptionOf(r);
  return txnItemOf(r)?.nTransactionItemId ?? opt?.nTransactionItemId ?? null;
};

// Add-ons arrive as their own inventory lines. Fold each one into the
// item it was bought/sold with — same transaction item and same log date
// — so every Items table shows one item with an ADD-ONS group beneath it
// instead of a flat row per add-on. A journal made up of add-ons only
// keeps them as plain rows (the table prints the badge on the PO line).
export const groupAddOns = (rows = []) => {
  const mains = rows.filter((r) => !r.isAddOn);
  const addons = rows.filter((r) => r.isAddOn);
  if (!mains.length) return addons;
  return mains.map((m) => {
    const tiId = rowTransactionItemId(m);
    const mDate = m.dtLog;
    return {
      ...m,
      addOns: addons.filter(
        (a) => rowTransactionItemId(a) === tiId && a.dtLog === mDate,
      ),
    };
  });
};
