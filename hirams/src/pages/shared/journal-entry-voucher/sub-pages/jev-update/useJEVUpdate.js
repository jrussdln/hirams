import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import VoucherAPI from "../../../../../api/endpoints/voucher.api.js";
import JevAPI from "../../../../../api/endpoints/jev.api.js";
import JevEntriesAPI from "../../../../../api/endpoints/jev-entries.api.js";
import InventoryAPI from "../../../../../api/endpoints/inventory.api.js";
import PricingAPI from "../../../../../api/endpoints/pricing.api.js";
import DirectCostAPI from "../../../../../api/endpoints/direct-cost.api.js";
import DirectCostOptionAPI from "../../../../../api/endpoints/direct-cost-option.api.js";
import { withSpinner, showSwal } from "../../../../../utils/helpers/swal.jsx";
import {
  mapInventoryItems,
  itemTotal,
  groupAddOns,
  isDeliveredRow,
  rowTransactionId,
} from "../../../inventory/itemRows.js";
import useJEVBalance, {
  computeJevBalance,
} from "../../../../../hooks/useJEVBalance.js";
import useSellingPrices from "../../../inventory/useSellingPrices.js";
import useKeysLabels from "../../../../../hooks/useKeysLabels.js";
import { openForPurchase } from "../../../../../utils/helpers/openForPurchase.js";
import { getItem, setItem } from "../../../../../utils/storage/localStorage.js";

// The lifecycle codes are resolved from config/mappings.php through
// useKeysLabels (P Draft · R Pending Clearance · A Active · C Cancelled).
// Only two automatic moves live here: an Active JEV left unbalanced by its
// own entries goes back to Draft on Back, and the finalize button writes an
// explicit code — Collection JEVs may land on Pending Clearance or Active.

// Full-page viewer for ONE JEV — the list page's View opens it as
// /jev-update?id=… instead of a modal (the viewer body is the very one
// JevEntriesViewModal shows: particulars on top, the inventory Items
// table for R / D types, then JevViewPanel with its entries).
//
// What the top block holds depends on what the JEV was made from:
//
//   • V / C types → the voucher's Particulars, loaded on open and cached
//     per JEV id. Only printed when it has rows.
//   • R / D types (Received Purchases / Delivered Items) → NO voucher
//     exists behind them, so the block is the inventory Items table.
//     Each lists ONLY the batches its own JEV id is stamped on (the R
//     side including the purchase's later aggregates).
//   • N (No Type / Other JEV) → neither a voucher nor inventory stands
//     behind it, so the JEV names ITSELF: `strTitle` is edited right in
//     the JEV Info row, alongside the date, and is required there.
//
// Entries are managed only for Management / Finance Officer — same gate
// the list page passed the modal ({ isManagement, isFinanceOfficer }),
// which unlocks the Add / Edit / Delete Entry controls and lifts the
// panel's pending-only status gate.
//
// Adding or editing an entry opens JEVEntryAEModal — the standalone entry
// form modal, owned entirely by JevViewPanel's built-in form path.
export default function useJEVUpdate({ jevId: jevIdOverride } = {}) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // /jev-update?id=… — the very deep link list page's View writes. A call
  // that hands its own jevId (embedded uses outside this route) wins over
  // the URL, so the same content powers both the full page and any host.
  const jevIdParam = searchParams.get("id");
  const jevId =
    jevIdOverride != null
      ? String(jevIdOverride)
      : jevIdParam
        ? String(jevIdParam)
        : "";

  const {
    jev_types,
    jev_status,
    jevCollectionKey,
    jevDraftKey,
    jevPendingClearanceKey,
    jevActiveKey,
    jevPendingKey,
    // The transaction status keys — the brand · model opens the transaction
    // in the For Purchase workspace, and that workspace is driven by them.
    isManagement,
    // The clickable navigations (DV code → voucher, brand · model →
    // transaction) are finance / management only.
    isFinanceOfficer,
    isAccountOfficer,
    isAOTL,
    isProcurement,
    transacstatus,
    ao_status,
    itemType,
    procMode,
    procSource,
    statusTransaction,
    archiveStatus,
    forPurchaseKey,
    forCollectionKey,
    forCanvasKey,
    canvasFinalizeKey,
    canvasVerificationKey,
    itemsManagementKey,
    forPricingKey,
    priceVerificationKey,
    priceApprovalKey,
    priceSettingKey,
    priceFinalizeVerificationKey,
    cartKey,
    forApprovalKey,
    forPaymentKey,
    pendingReceiptKey,
    forDeliveryKey,
    deliveredKey,
    cancelledPOKey,
    removedFromCartKey,
  } = useKeysLabels();

  // Mapping-resolved lifecycle codes, with the mapping's own letters as
  // fallbacks while the mapping is still loading.
  const draftStatus = jevDraftKey || jevPendingKey || "P";
  const pendingClearanceStatus = jevPendingClearanceKey || "R";
  const activeStatus = jevActiveKey || "A";

  // ── The JEV itself ───────────────────────────────────────────────────
  // Rebuilt WITHOUT `entries` → JevViewPanel fetches them fresh with
  // their journal_account data (same trick the viewer modal and
  // LedgerPanel use). The stripped shape is tiny, so the whole record is
  // cached per JEV (jev_<id>) — instant render on revisit, silent
  // refresh keeps status / title / date accurate.
  const initialJev = jevId ? getItem(`jev_${jevId}`, null) : null;
  const [jev, setJev] = useState(initialJev);
  const [loadingJev, setLoadingJev] = useState(
    () => Boolean(jevId) && !initialJev,
  );

  const fetchJev = useCallback(
    async ({ silent = false } = {}) => {
      if (!jevId) {
        setLoadingJev(false);
        return;
      }
      if (!silent) setLoadingJev(true);
      try {
        // 25s — a page must never hang on one endpoint for the axios-wide
        // 120s; past it this reads as a failed load, not an eternal spin.
        const res = await JevAPI.getById(jevId, { timeout: 25000 });
        const data = Array.isArray(res) ? res[0] : (res?.data ?? res);
        // Rebuilt WITHOUT `entries` — the panel fetches those itself.
        if (data?.nJEVId) {
          // A Collection (C) JEV is raised against a transaction — its
          // receipt (the client, the company, the collectible figures)
          // hangs off that transaction. The show() payload carries it
          // through the transactions relation, so the FIRST one is kept
          // (one collection row per journal) on the stripped shape.
          const txn = data.transactions?.[0] ?? null;
          const collectionTransaction = txn
            ? {
                nTransactionId: txn.nTransactionId,
                strTitle: txn.strTitle ?? "",
                cItemType: txn.cItemType ?? "",
                client: txn.client ?? null,
                company: txn.company ?? null,
              }
            : null;
          const stripped = {
            nJEVId: data.nJEVId,
            strJEVNumber: data.strJEVNumber ?? "",
            // Only a No Type JEV carries one; the panel's header edits it
            // in place — dropping this and its title never renders.
            strTitle: data.strTitle ?? "",
            dtOccur: data.dtOccur ?? "",
            cStatus: data.cStatus ?? "",
            cJEVLinkType: data.cJEVLinkType ?? "",
            collectionTransaction,
            // The raw batches booked on this journal. Used when every
            // aggregated row carrying its id is a DELIVERED aggregate
            // (which lists both its R and D JEV ids) — see itemRows.
            inventories: data.inventories ?? [],
          };
          setJev(stripped);
          setItem(`jev_${jevId}`, stripped);
        } else {
          setJev(null);
        }
      } catch (err) {
        console.error("Failed to fetch the JEV:", err);
        setJev(null);
      } finally {
        if (!silent) setLoadingJev(false);
      }
    },
    [jevId],
  );

  // Initial load — cache hit (record seeded from jev_<id>) → silent
  // refresh, no skeleton; miss → visible load.
  const loadedForRef = useRef(null);
  useEffect(() => {
    if (!jevId || loadedForRef.current === jevId) return;
    loadedForRef.current = jevId;
    fetchJev({ silent: Boolean(initialJev) });
  }, [fetchJev, jevId]);

  // ── Title / status writes made inside the panel keep the hook honest ──
  // The JEV Info card's save (JevViewPanel dispatches jev_data_updated
  // after JevAPI.update) and the realtime channel's re-dispatch both land
  // here: a SILENT refetch pulls the new strTitle / cStatus into the
  // hook's `jev` copy. Without it, jevHasTitle stayed stale — the Finalize
  // button never re-enabled after the title was added until a refresh.
  // (fetchJev dispatches nothing, so this cannot loop. Events naming a
  // DIFFERENT journal are skipped; same-tab saves carry no detail.)
  useEffect(() => {
    if (!jevId) return;
    const handler = (e) => {
      if (e.detail?.jevId && String(e.detail.jevId) !== String(jevId)) return;
      fetchJev({ silent: true });
    };
    window.addEventListener("jev_data_updated", handler);
    return () => window.removeEventListener("jev_data_updated", handler);
  }, [jevId, fetchJev]);

  // ── Roles ────────────────────────────────────────────────────────────
  // The viewer's entry CRUD gate — Management / Finance Officer, PLUS the
  // Account Officers (plain AO and the AOTL alike), who build the journal:
  // title, date and entries. The status rule further narrows Account
  // Officers to DRAFT journals (see JEVUpdatePanel / JevViewPanel);
  // finalized (Pending Clearance / Active) or cancelled journals stay
  // read-only for them.
  const canManage = Boolean(
    isManagement || isFinanceOfficer || isAccountOfficer,
  );
  // Finalizing (and Undo Finalize) is the accounting close — it stays with
  // Management / Finance even though an Account Officer may edit.
  const canFinalize = Boolean(isManagement || isFinanceOfficer);

  // Who gets the blue navigation links — every "open this voucher / this
  // transaction / this PO" is a jump only finance and management make; the
  // other roles read the particulars as plain text.
  const canNavigate = isFinanceOfficer || isManagement;

  // The signed-in user — the workspace needs it to load the transaction the
  // way this role sees it.
  const currentUserId = useMemo(() => getItem("user", {})?.nUserId, []);

  // ── The voucher behind the JEV (V / C types) ─────────────────────────
  const [voucher, setVoucher] = useState(null);
  const [loadingVoucher, setLoadingVoucher] = useState(false);

  useEffect(() => {
    if (!jevId) return;
    let active = true;
    (async () => {
      setLoadingVoucher(true);
      try {
        const res = await VoucherAPI.getVouchers({ timeout: 25000 });
        const list = Array.isArray(res) ? res : res?.data || [];
        if (active) {
          setVoucher(list.find((v) => String(v.nJEVId) === jevId) || null);
        }
      } catch (err) {
        console.error("Failed to load the voucher behind this JEV:", err);
        if (active) setVoucher(null);
      } finally {
        if (active) setLoadingVoucher(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [jevId]);

  // ── Inventory-backed JEVs ──────────────────────────────────────────
  // R (Received Purchases) and D (Delivered Items) are stamped onto
  // inventory rows by InventoryController::bulkCreateJev — there is no
  // voucher for them, so their top block is that Items table instead.
  //
  // The fetch waits until the JEV ITSELF has loaded (loadingJev guard):
  // with `jev` still null the type reads unknown, and fetching on that
  // guess would start a request that the arriving type then cancels —
  // whose skipped `finally` (the cancelled guard) leaves loadingInventory
  // latched true forever. For the same reason only a REAL R / D type
  // starts the fetch; an unknown type after the load is simply not
  // inventory-backed and shows nothing here.
  const linkType = String(jev?.cJEVLinkType ?? "").toUpperCase();
  const isInventoryBacked = linkType === "R" || linkType === "D";
  // Link type alone — the finalize choice is a Collection rule, whether or
  // not the receipt / transaction payload has finished loading.
  const isCollectionLinkType = linkType === "C";

  const [inventory, setInventory] = useState(null);
  const [loadingInventory, setLoadingInventory] = useState(false);

  useEffect(() => {
    if (loadingJev) return;
    if (!jevId || !isInventoryBacked) return;
    if (inventory !== null) return;
    let cancelled = false;
    (async () => {
      setLoadingInventory(true);
      try {
        const res = await InventoryAPI.getInventory({ timeout: 25000 });
        if (!cancelled) setInventory(res?.inventories ?? []);
      } catch (err) {
        console.error("Failed to load the inventory behind this JEV:", err);
        if (!cancelled) setInventory([]);
      } finally {
        if (!cancelled) setLoadingInventory(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [jevId, isInventoryBacked, inventory, loadingJev]);

  // Every inventory row this JEV actually covers: the pending batches
  // before it is finalized, the API's already-aggregated 'A' entry after.
  // (A D JEV is scoped to its own rows too — it never widens to the
  // whole delivered group, see the branch below.)
  // Rows cancelled later keep their nJEVId and stay listed — dropping them
  // would silently shrink the total this JEV was built on.
  //
  // An aggregated entry (Stock / Delivered) sums several rows that can
  // carry DIFFERENT JEVs — a received batch paid by voucher gets the V
  // JEV, a later one its own R JEV — and only the FIRST row's id sits on
  // nJEVId, so nJEVIds (every JEV of the rows behind the entry) has to be
  // consulted too or that JEV's Items block comes up empty.
  const itemRows = useMemo(() => {
    if (!jevId || !isInventoryBacked || !inventory) return [];

    const idsOf = (i) =>
      Array.isArray(i.nJEVIds) && i.nJEVIds.length
        ? i.nJEVIds.map(String)
        : [String(i.nJEVId ?? "")];

    const matched = inventory.filter((i) => idsOf(i).includes(jevId));
    // A batch that was fully delivered has no positive / stock row left in
    // the aggregated list — only a DELIVERED aggregate whose nJEVIds names
    // BOTH its received and delivered journals. The journal's show payload
    // still carries the original batches, so use them when the aggregated
    // direction filter leaves nothing.
    const rawBatches = Array.isArray(jev?.inventories) ? jev.inventories : [];

    // ── D (Delivered Items) ─────────────────────────────────────────
    // ONLY the rows this JEV itself covers — the same JEV id stamped on
    // the inventory rows by bulkCreateJev (nJEVId, or any id inside the
    // aggregated entry's nJEVIds). Two JEVs can stand behind one
    // transaction, and widening to the delivered GROUP (same client +
    // company) made every one of them list the entire group — identical
    // item tables on journals that were booked for different batches.
    // The rows this JEV carries are always delivered rows; the direction
    // guard only keeps a received-side row out should one ever carry the
    // id (a delivered aggregate also names the purchase's R JEV — those
    // rows belong to that R JEV's table, never to this one).
    // isDeliveredRow knows both shapes: raw rows by their negative qty,
    // the aggregated one by its 'D' status (its qty is already abs).
    if (linkType === "D") {
      const delivered = matched.filter((i) => isDeliveredRow({ _raw: i }));
      if (!delivered.length) return []; // nothing delivered carries this JEV
      return groupAddOns(mapInventoryItems(delivered));
    }

    if (linkType === "R") {
      const received = matched.filter((i) => !isDeliveredRow({ _raw: i }));
      const source = received.length ? received : rawBatches;
      if (!source.length) return [];

      return groupAddOns(mapInventoryItems(source));
    }

    // ── Default / unknown type ──────────────────────────────────────
    const rows = [];
    const aggregateAt = new Map(); // nPurchaseItemId → slot in `rows`
    matched.forEach((i) => {
      const isAggregate = i.cStatus === "S" || i.cStatus === "D";
      if (!isAggregate) {
        rows.push(i);
        return;
      }

      const key = String(i.nPurchaseItemId ?? i.nInventoryId);
      const at = aggregateAt.get(key);
      if (at === undefined) {
        aggregateAt.set(key, rows.length);
        rows.push(i);
        return;
      }

      const prev = rows[at];
      const base = prev.cStatus === "S" ? prev : i;
      rows[at] = {
        ...base,
        nQuantity: Number(prev.nQuantity ?? 0) + Number(i.nQuantity ?? 0),
        nInventoryIds: [
          ...(prev.nInventoryIds ?? []),
          ...(i.nInventoryIds ?? []),
        ],
        nJEVIds: [...new Set([...(prev.nJEVIds ?? []), ...(i.nJEVIds ?? [])])],
      };
    });

    return mapInventoryItems(rows);
  }, [inventory, jev?.inventories, jevId, isInventoryBacked, linkType]);

  // An R JEV's table is the RECEIVED side: its rows are valued at cost,
  // so the selling columns — which only mean something once a batch has
  // gone OUT — stay hidden even when the batch shown is one that has
  // since been delivered. No prices are fetched for it either.
  const isReceivedSide = linkType === "R";

  const itemsTotal = useMemo(
    () =>
      itemRows.reduce((sum, r) => {
        // itemTotal already folds in a row's add-ons — adding them again
        // double-counts them now that D rows are grouped like R rows.
        return sum + itemTotal(r);
      }, 0),
    [itemRows],
  );

  // Unit selling price for a DELIVERED JEV's table — resolves through the
  // chosen pricing set of each row's transaction (see useSellingPrices).
  // A received JEV fetches nothing here: the table hides those columns
  // (isReceivedSide), so handing it an empty list keeps the lookup off.
  const sellingPrices = useSellingPrices(isReceivedSide ? [] : itemRows);

  // ── The transaction behind a Collection (C) JEV ───────────────────────
  // The receipt the page prints above the journal — the same
  // CollectionReceiptCard the For Collection workspace shows — needs the
  // transaction's COLLECTIBLE total (the chosen pricing set's selling
  // price) and its RETENTION (the direct-cost rows named "Retention").
  // The same two lookups useTransactionWorkspace runs for the collection
  // page, scoped to the one transaction this JEV was raised against.
  const collectionTransaction = jev?.collectionTransaction ?? null;
  const collectionTransactionId = collectionTransaction?.nTransactionId ?? null;
  const isCollectionJev = linkType === "C" && !!collectionTransactionId;

  const [collectibleAmount, setCollectibleAmount] = useState(0);
  const [retentionAmount, setRetentionAmount] = useState(0);

  // The chosen pricing set's total — the receipt's "Amount".
  useEffect(() => {
    if (!isCollectionJev) return;
    let active = true;
    PricingAPI.getPricingSets(collectionTransactionId)
      .then((res) => {
        if (!active) return;
        const chosen = (res.data ?? []).find((s) => s.bChosen === 1);
        setCollectibleAmount(chosen?.totalSellingPrice ?? 0);
      })
      .catch((err) => {
        console.error("Failed to fetch the chosen pricing set total:", err);
        if (active) setCollectibleAmount(0);
      });
    return () => {
      active = false;
    };
  }, [isCollectionJev, collectionTransactionId]);

  // The retention rows — the receipt's "Less: Retention". A cached option
  // list can be stale when a Retention option was added after the cache
  // was created, so the option names are fetched fresh (the same rule the
  // For Collection workspace follows).
  useEffect(() => {
    if (!isCollectionJev) {
      setRetentionAmount(0);
      return;
    }
    let active = true;
    (async () => {
      setRetentionAmount(0);
      try {
        const optionResponse = await DirectCostOptionAPI.getDirectCostOptions();
        const options = Array.isArray(optionResponse)
          ? optionResponse
          : optionResponse?.data ||
            optionResponse?.directCostOptions ||
            [];

        const costsRes = await DirectCostAPI.getDirectCosts({
          nTransactionID: collectionTransactionId,
          withEWT: 1,
        });
        if (!active) return;

        const nameOf = (id, cost) => {
          const f = options.find(
            (o) => String(o.nDirectCostOptionID || o.id) === String(id),
          );
          return String(
            f?.strName ||
              f?.name ||
              cost?.option?.strName ||
              cost?.option?.name ||
              "",
          )
            .trim()
            .toLowerCase();
        };

        const costs = costsRes.directCosts || costsRes.data || costsRes || [];
        let retention = 0;
        costs.forEach((c) => {
          const name = nameOf(c.nDirectCostOptionID, c);
          const amt = Number(c.dAmount || 0);
          if (name.includes("retention")) retention += amt;
        });

        setRetentionAmount(retention);
      } catch (err) {
        console.error("Failed to fetch the collection retention:", err);
      }
    })();
    return () => {
      active = false;
    };
  }, [isCollectionJev, collectionTransactionId]);

  // Same rule VoucherUpdateView uses to pick its particulars panel.
  const isAssigneeType =
    (voucher?.voucher_assignees?.length ?? 0) > 0 &&
    !(voucher?.voucher_suppliers?.length > 0);
  const assigneeLinks = voucher?.voucher_assignees ?? [];
  const supplierLinks = voucher?.voucher_suppliers ?? [];

  // ── The voucher's identity ──────────────────────────────────────────
  // The particulars card prints the voucher's number, the supplier's name,
  // its address and its TIN — the same header the voucher page shows. The
  // supplier's details ride on the voucher's own relation (the list
  // endpoint loads it); without them the card fell back to "No Address &
  // TIN attached.".
  const voucherNumber = voucher?.strNumber ?? "";
  const supplierNickName = voucher?.supplier?.strSupplierNickName ?? "";
  const supplierAddress = voucher?.supplier?.strAddress ?? "";
  const supplierTIN = voucher?.supplier?.strTIN ?? "";

  // Only print a Particulars block that has rows in it — an empty panel
  // tells the reader nothing about what this JEV covers.
  const particularsCount = isAssigneeType
    ? assigneeLinks.length
    : supplierLinks.length;
  const showParticulars = Boolean(voucher) && particularsCount > 0;

  // ── Balance banner ──────────────────────────────────────────────────
  // From and To must square for this JEV to be balanced; the banner says
  // so while they don't. The hook re-checks on every entry added, edited
  // or deleted (JevViewPanel publishes those events), so the warning
  // clears itself the moment the JEV balances.
  //
  // Strictness is OFF on purpose: the figure this page holds (itemsTotal)
  // is the batches' PURCHASE value, while a delivered JEV is booked at the
  // SELLING price and a voucher / No Type JEV has no Items total at all —
  // insisting on a match would flag perfectly balanced JEVs as wrong.
  const balance = useJEVBalance(jevId, itemsTotal, false);

  // Dismissed text of the unbalanced-JEV banner — cleared whenever the
  // page opens or switches JEV, and per-message so a NEW problem (e.g.
  // "Entries not yet added" → "not balanced yet") resurfaces even if the
  // earlier one was dismissed.
  const [dismissedBalanceMsg, setDismissedBalanceMsg] = useState(null);
  useEffect(() => {
    setDismissedBalanceMsg(null);
  }, [jevId]);

  const dismissBalanceMsg = useCallback(
    () => setDismissedBalanceMsg(balance.message),
    [balance.message],
  );

  const showBalanceBanner =
    !balance.loading && !!balance.message && dismissedBalanceMsg !== balance.message;

  // ── Active → Draft on leaving an unbalanced JEV ──────────────────────
  // The one automatic status move this page makes — the same rule the
  // viewer modal ran on close (demoteIfUnbalanced): a JEV that was ACTIVE
  // when it was opened and whose From / To sides no longer square is put
  // back to DRAFT when it is left through this page's Back button, so a
  // half-edited JEV can never sit in the list wearing an Active badge.
  // Any other status the JEV was opened with is left exactly as it is —
  // including Pending Clearance, which is already finalized.
  //
  // Other JEV (N) is EXEMPT: it finalizes from this very page now, and
  // the user asked for the automatic demote gone for it — whatever status
  // it walks in with, it walks out with.
  //
  // The verdict is fetched FRESH rather than read off `balance`: that
  // state can still be mid-flight from the last entry save when Back is
  // clicked, and "no verdict yet" must never pass for "balanced".
  // Strictness stays OFF for the same reason it is off on the banner.
  //
  // Silent by contract: no toast, no dialog. The list refetches off the
  // dispatched jev_data_updated (and JevNav recounts its badge from it).
  const demotedRef = useRef(false);
  useEffect(() => {
    // A fresh opening must be able to demote again — the ref only guards
    // ONE leaving of ONE JEV.
    demotedRef.current = false;
  }, [jevId]);

  const demoteIfUnbalanced = useCallback(async () => {
    if (demotedRef.current) return; // one leaving, one check
    if (!jevId || String(jev?.cStatus ?? "") !== activeStatus) return;
    if (linkType === "N") return; // Other JEV: no automatic demote on leave
    demotedRef.current = true;
    try {
      const res = await JevEntriesAPI.getByJevId(jevId);
      const list = Array.isArray(res) ? res : res?.data ?? [];
      const verdict = computeJevBalance(list, itemsTotal, {
        requireTotalMatch: false,
      });
      if (verdict.balanced) return;
      await JevAPI.update(jevId, { cStatus: draftStatus });
      window.dispatchEvent(new CustomEvent("jev_data_updated"));
      if (["R", "D"].includes(linkType)) {
        window.dispatchEvent(new CustomEvent("inventory_data_updated"));
      }
    } catch (err) {
      console.error("Failed to set the unbalanced JEV back to Draft:", err);
    }
  }, [jevId, jev?.cStatus, itemsTotal, linkType, activeStatus, draftStatus]);

  // Whether leaving now would demote the JEV — the banner prints its
  // Draft note from the very same condition, so the promise shown to
  // the reader can never drift from what goBack actually does. Other JEV
  // (N) never demotes, so it never shows the note either.
  const willDemoteOnLeave =
    !!jevId &&
    linkType !== "N" &&
    String(jev?.cStatus ?? "") === activeStatus;

  // The Back button: the unbalanced Active → Pending check runs first,
  // then the page returns to the list (the same funnel every close path
  // of the old modal used — Cancel / X / backdrop / Escape).
  // Where Back returns to. Only a journal OPENED from the Pending Clearance
  // view goes back there — the list passes `from=pending` in the deep link.
  // A Collection JEV opened from the plain list (or from a ledger) returns to
  // the plain list; its type alone must not decide the destination.
  const goBack = useCallback(async () => {
    await demoteIfUnbalanced();
    if (searchParams.get("from") === "pending") {
      navigate("/journal-entry-voucher?pending=1");
    } else {
      navigate("/journal-entry-voucher");
    }
  }, [demoteIfUnbalanced, navigate, searchParams]);

  // ── Finalize / Undo Finalize — every JEV type ───────────────────────
  // The write is an EXPLICIT status, never the old "toggle": a Collection
  // (C) JEV finalizes to Pending Clearance (R) or Cleared (A), depending on
  // the choice dialog, while every other type goes straight to Active (A).
  // Undo (from R or A) returns the journal to Draft (P). A Cancelled journal
  // is excluded from the buttons: changing it would resurrect it.
  const [finalizingJev, setFinalizingJev] = useState(false);
  const [finalizeChoiceOpen, setFinalizeChoiceOpen] = useState(false);
  // Same title rule every finalize path follows (voucher, Inventory):
  // an unnamed journal cannot leave Draft.
  const jevHasTitle = Boolean(String(jev?.strTitle ?? "").trim());
  const isNoTypeJev = linkType === "N";
  const currentJevStatus = String(jev?.cStatus ?? "");
  const isDraftJev = currentJevStatus === draftStatus;
  // Legacy name kept for the panel / view: "pending" now means Draft.
  const isPendingJev = isDraftJev;
  const isPendingClearanceJev = currentJevStatus === pendingClearanceStatus;
  const isActiveJev = currentJevStatus === activeStatus;
  const isFinalizableStatus =
    isDraftJev || isPendingClearanceJev || isActiveJev;

  const toggleJevFinalize = useCallback(
    async (targetStatus) => {
      if (!jevId || finalizingJev) return false;

      // No explicit target: Draft -> Active, every finalized state -> Draft.
      // That keeps the old two-state callers working while the Collection
      // dialog passes R or A itself.
      const nextStatus =
        targetStatus ||
        (String(jev?.cStatus ?? "") === draftStatus
          ? activeStatus
          : draftStatus);
      if (!nextStatus || nextStatus === String(jev?.cStatus ?? "")) {
        return false;
      }

      setFinalizingJev(true);
      try {
        await withSpinner("JEV", async () => {
          await JevAPI.update(jevId, { cStatus: nextStatus });
          await fetchJev();
          window.dispatchEvent(new CustomEvent("jev_data_updated"));
          // Finalize / Undo Finalize on a Received / Delivered JEV also moves
          // its inventory batches (server-side in JevService). Refresh this
          // tab's inventory panels — the realtime broadcast only reaches the
          // OTHER tabs.
          if (["R", "D"].includes(linkType)) {
            window.dispatchEvent(new CustomEvent("inventory_data_updated"));
          }
        });
        await showSwal(
          "SUCCESS",
          {},
          {
            entity: "JEV",
            action:
              nextStatus === activeStatus ||
              nextStatus === pendingClearanceStatus
                ? "finalized"
                : "status updated",
          },
        );
        return true;
      } catch (err) {
        console.error("JEV finalize update failed:", err);
        await showSwal("ERROR", {}, { entity: "JEV" });
        return false;
      } finally {
        setFinalizingJev(false);
      }
    },
    [
      jevId,
      finalizingJev,
      jev?.cStatus,
      draftStatus,
      pendingClearanceStatus,
      activeStatus,
      linkType,
      fetchJev,
    ],
  );

  // ── The clickable navigations ───────────────────────────────────────
  // The DV code opens the voucher itself — the same /voucher-update?id=
  // route the voucher list's View uses.
  const openVoucher = useCallback(() => {
    if (!voucher?.nVoucherId) return;
    // voucherStatusCode → the Vouchers sidebar highlights the voucher's
    // real status filter instead of the last-clicked one.
    navigate(`/voucher-update?id=${voucher.nVoucherId}`, {
      state: { voucherStatusCode: voucher.cStatus },
    });
  }, [voucher, navigate]);

  // ── The brand · model opens its transaction ─────────────────────────
  // The item's brand · model is a link: it opens the transaction the item
  // belongs to, in the same For Purchase workspace the item-purchasing and
  // voucher pages open.
  const openTransactionForPurchase = useCallback(
    async (transaction) => {
      if (!transaction?.nTransactionId) return;
      await openForPurchase(navigate, {
        transaction,
        currentUserId,
        keys: {
          isManagement,
          isAccountOfficer,
          isAOTL,
          isProcurement,
          transacstatus,
          ao_status,
          itemType,
          procMode,
          procSource,
          statusTransaction,
          archiveStatus,
          forPurchaseKey,
          forCollectionKey,
          forCanvasKey,
          canvasFinalizeKey,
          canvasVerificationKey,
          itemsManagementKey,
          forPricingKey,
          priceVerificationKey,
          priceApprovalKey,
          priceSettingKey,
          priceFinalizeVerificationKey,
          cancelledPOKey,
          cartKey,
          forApprovalKey,
          forPaymentKey,
          pendingReceiptKey,
          forDeliveryKey,
          deliveredKey,
          removedFromCartKey,
        },
      });
    },
    [
      navigate,
      currentUserId,
      isManagement,
      isAccountOfficer,
      isAOTL,
      isProcurement,
      transacstatus,
      ao_status,
      itemType,
      procMode,
      procSource,
      statusTransaction,
      archiveStatus,
      forPurchaseKey,
      forCollectionKey,
      forCanvasKey,
      canvasFinalizeKey,
      canvasVerificationKey,
      itemsManagementKey,
      forPricingKey,
      priceVerificationKey,
      priceApprovalKey,
      priceSettingKey,
      priceFinalizeVerificationKey,
      cancelledPOKey,
      cartKey,
      forApprovalKey,
      forPaymentKey,
      pendingReceiptKey,
      forDeliveryKey,
      deliveredKey,
      removedFromCartKey,
    ],
  );

  // The journal's type in words, plus "/ Pending Clearance" if this is a
  // Collection JEV in Pending Clearance status.
  const jevTypeLabel = useMemo(() => {
    const base = jev_types?.[jev?.cJEVLinkType] ?? linkType;
    if (String(linkType ?? "") === String(jevCollectionKey) && currentJevStatus === pendingClearanceStatus) {
      return `${base} / Pending Clearance`;
    }
    return base;
  }, [jev_types, jev?.cJEVLinkType, linkType, linkType, jevCollectionKey, currentJevStatus, pendingClearanceStatus]);

  // An inventory row carries only the transaction's ID — the workspace
  // fetches the rest itself.
  const openInventoryRowTransaction = useCallback(
    (row) => openTransactionForPurchase({ nTransactionId: rowTransactionId(row) }),
    [openTransactionForPurchase],
  );

  return {
    // Page
    loading: loadingJev || loadingVoucher || loadingInventory,
    jev,
    jevId,
    linkType,
    jevTypeLabel,
    // Roles
    isManagement,
    isFinanceOfficer,
    canManage,
    canFinalize,
    canNavigate,
    // Mappings for the panel header
    jev_types,
    jev_status,
    jevPendingKey,
    // Particulars / items blocks
    voucher,
    showParticulars,
    isAssigneeType,
    assigneeLinks,
    supplierLinks,
    voucherNumber,
    supplierNickName,
    supplierAddress,
    supplierTIN,
    itemRows,
    itemsTotal,
    sellingPrices,
    isReceivedSide,
    // Collection (C) JEV — the transaction behind it and the receipt
    // figures the page prints above the journal.
    isCollectionJev,
    isCollectionLinkType,
    collectionTransaction,
    collectibleAmount,
    retentionAmount,
    // Balance banner
    balance,
    showBalanceBanner,
    dismissBalanceMsg,
    willDemoteOnLeave,
    // Leaving an unbalanced Active JEV puts it back to Draft — exported
    // for embedded hosts: their Back button runs it BEFORE dropping this
    // panel, exactly what goBack does before its own navigate.
    demoteIfUnbalanced,
    // Finalize / Undo Finalize — every JEV type
    isNoTypeJev,
    isDraftJev,
    // Legacy alias kept for the panel/view: "pending" now means Draft.
    isPendingJev,
    isPendingClearanceJev,
    isActiveJev,
    isFinalizableStatus,
    jevHasTitle,
    finalizingJev,
    finalizeChoiceOpen,
    setFinalizeChoiceOpen,
    toggleJevFinalize,
    // Lifecycle codes resolved from the mapping.
    draftStatus,
    pendingClearanceStatus,
    activeStatus,
    // Actions
    goBack,
    openVoucher,
    openTransactionForPurchase,
    openInventoryRowTransaction,
  };
}
