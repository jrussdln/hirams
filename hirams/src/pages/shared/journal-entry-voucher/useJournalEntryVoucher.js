import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import JevAPI from "../../../api/endpoints/jev.api.js";
import useKeysLabels from "../../../hooks/useKeysLabels.js";
import { fmtPHP } from "../../../utils/formatters/formatter.js";
import { fmtDateTime, getPhilippinesTime } from "../../../utils/helpers/timeZone.js";
import { getItem, setItem, hasItem } from "../../../utils/storage/localStorage.js";
import { withSpinner } from "../../../components/ui/swal";

// The sidebar owns the picked JEV type: JevNav writes it here and announces
// every change with a "jev_type_changed" event — the same contract the
// Voucher / Client sections use for their status codes.
const SESSION_KEY = "selectedJevTypeCode";

// "No Type" — the default JEV type this page CREATES: the view shows its
// Add JEV button on the No Type, Collection and Delivered Items lists, and
// Add writes the list's own code (Collection / Delivered there, this one
// here) before landing the new journal on /jev-update. Mirrors jev_types in
// apiHirams/config/mappings.php; JevNav picks the entry up from the same
// mapping, so the sidebar sub-item and this list always agree.
export const NO_TYPE_CODE = "N";

// ── LOCAL STORAGE CACHE ──────────────────────────────────────────────
// The cached copy is SLIM: a JEV row carries its entries array AND its
// voucher relations, which is far too heavy for the 5MB store. Only
// `entries` is dropped — replaced by the precomputed Amount the list
// actually displays. /jev-update fetches the full record itself.
const JEV_CACHE_KEY = "jevs_cache";

// Amount shown in the JEV list. For Delivered / CSI journals it is the
// LARGEST single debit (one account's amount), not the sum of all debits:
// a delivered JEV books one debit per delivery line, so debits of 50 and
// 60 must read 60 (not 110) in the Amount column. Every other type keeps
// the gross debit total. Credits are ignored (debits are stored positive).
const computeJevAmount = (entries, deliveredKey, linkType) => {
  const debits = (entries || [])
    .map((e) => (Number(e.dAmount) > 0 ? Number(e.dAmount) : 0));
  if (!debits.length) return 0;
  const isDelivered =
    !!deliveredKey && String(linkType ?? "") === String(deliveredKey);
  return isDelivered
    ? Math.max(...debits)
    : debits.reduce((sum, v) => sum + v, 0);
};

const slimRows = (rows, deliveredKey) =>
  (rows || []).map(({ entries, ...rest }) => ({
    ...rest,
    dEntriesTotal: entries
      ? computeJevAmount(entries, deliveredKey, rest.cJEVLinkType)
      : Number(rest.dEntriesTotal) || 0,
  }));

// Listing of the JEVs of ONE type — the type is chosen in the sidebar's
// "Journal Entry Voucher" section, not by a filter on the page.
//
// Each row opens the journal on its own page (/jev-update?id=…) and carries a
// Delete — the JEV itself may be removed ONLY while it is Draft or
// Cancelled; a finalized one (Pending Clearance / Active) shows nothing
// (the view withholds the button, this hook re-checks it too so a stale row
// can't slip past).
export default function useJournalEntryVoucher() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    jev_types,
    jev_status,
    jev_status_common,
    jev_status_pending_clearance,
    jevCollectionKey,
    jevDeliveredItemsKey,
    jevDraftKey,
    jevPendingClearanceKey,
    jevActiveKey,
    jevPendingKey,
    jevCancelledKey,
    jevPendingClearanceLabel,
    // The viewer's entry CRUD is role-gated the same way every other
    // screen gates it — Management or Finance Officer only.
    isManagement,
    isFinanceOfficer,
    loading: mappingLoading,
  } = useKeysLabels();

  // Seeded from cache — instant render on revisit, silent refresh follows.
  const [jevs, setJevs] = useState(() => getItem(JEV_CACHE_KEY, []));
  const [itemsLoading, setItemsLoading] = useState(() =>
    !hasItem(JEV_CACHE_KEY),
  );
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(50);
  const [selectedTypeCode, setSelectedTypeCode] = useState("");
  // "all" or a raw jev_status code (P / R / A / C) — page-local, unlike the
  // type, which the sidebar owns.
  const [statusFilter, setStatusFilter] = useState("all");
  // Collection-only view: show Pending Clearance journals exclusively. The
  // footer toggles it; leaving the Collection type turns it off.
  const [collectionPendingOnly, setCollectionPendingOnly] = useState(false);
  // Carry the list's view in the deep link so the JEV page's Back returns to
  // the Pending Clearance list ONLY when that's where the journal was opened
  // from. Key off the VIEW STATE, not just the URL: the pending view is also
  // entered by the Collection footer button, which doesn't change the URL.
  const jevUpdateUrl = useCallback(
    (id) => `/jev-update?id=${id}${collectionPendingOnly ? "&from=pending" : ""}`,
    [collectionPendingOnly],
  );
  // ── Delete ───────────────────────────────────────────────────────────
  // The view only offers the button for a Draft / Cancelled row; the
  // guard repeats here because the list re-renders off a payload fetched
  // once (the status could have moved to a finalized state since).
  const [openDeleteModal, setOpenDeleteModal] = useState(false);
  const [entityToDelete, setEntityToDelete] = useState(null);

  // ── Status update ─────────────────────────────────────────────────────
  // The JEV whose status the tooltip is editing — null while closed. The
  // tooltip writes through JevAPI.update and raises jev_data_updated itself,
  // which the listener above turns into a refetch, so no handler lives here.
  // `statusAnchorEl` is the button the panel opens against (an anchored
  // tooltip needs somewhere to sit), cleared together with the target.
  const [statusTarget, setStatusTarget] = useState(null);
  const [statusAnchorEl, setStatusAnchorEl] = useState(null);

  // Confirmations
  // Same contract as inventory's / settings': the button only opens the
  // dialog, handleConfirmAction runs the action it was opened for.
  const [confirmAction, setConfirmAction] = useState(null);

  const typeCodes = useMemo(() => Object.keys(jev_types || {}), [jev_types]);
  const firstCode = typeCodes[0] ?? "";
  const isCollectionType =
    !!selectedTypeCode &&
    String(selectedTypeCode) === String(jevCollectionKey);
  const isDeliveredType =
    !!selectedTypeCode &&
    String(selectedTypeCode) === String(jevDeliveredItemsKey);
  const isPendingClearanceView = isCollectionType && collectionPendingOnly;

  useEffect(() => {
    if (!isCollectionType) {
      if (collectionPendingOnly) setCollectionPendingOnly(false);
      // Pending Clearance is Collection-only; drop it if it was selected.
      if (
        statusFilter !== "all" &&
        String(statusFilter) === String(jevPendingClearanceKey)
      ) {
        setStatusFilter("all");
      }
    }
  }, [
    isCollectionType,
    collectionPendingOnly,
    statusFilter,
    jevPendingClearanceKey,
  ]);

  const toggleCollectionPendingClearance = useCallback(() => {
    setCollectionPendingOnly((prev) => !prev);
    setPage(0);
  }, []);

  // ── Fetch ────────────────────────────────────────────────────────────
  // Persists a slim copy (entries stripped) — see slimRows above.
  const fetchJevs = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setItemsLoading(true);
    try {
      const res = await JevAPI.getAll();
      const data = Array.isArray(res) ? res : res?.data || [];
      setJevs(data);
      setItem(JEV_CACHE_KEY, slimRows(data, jevDeliveredItemsKey));
    } catch (err) {
      console.error("Failed to fetch JEVs:", err);
    } finally {
      if (!silent) setItemsLoading(false);
    }
  }, [jevDeliveredItemsKey]);

  // Initial load — cache hit → silent refresh (no skeleton);
  // miss → visible load. Runs exactly once per visit.
  const initialLoadRef = useRef(false);
  useEffect(() => {
    if (mappingLoading || initialLoadRef.current) return;
    initialLoadRef.current = true;
    if (hasItem(JEV_CACHE_KEY)) {
      fetchJevs({ silent: true });
    } else {
      fetchJevs();
    }
  }, [mappingLoading, fetchJevs]);

  // Rows can go stale from another tab / user too: JevController broadcasts
  // every JEV write and RealtimeProvider turns it into jev_data_updated /
  // jev_data_deleted here. The local delete path dispatches the same
  // jev_data_deleted, so this doubles as a confirmation that the row is
  // really gone server-side (the filter above already dropped it).
  useEffect(() => {
    const refresh = () => fetchJevs({ silent: true });
    const onDeleted = (e) => {
      const id =
        e.detail?.jevId ?? e.detail?.id ?? e.detail?.data?.nJEVId ?? null;
      if (id) {
        setJevs((prev) => {
          const next = prev.filter((j) => String(j.nJEVId) !== String(id));
          setItem(JEV_CACHE_KEY, slimRows(next, jevDeliveredItemsKey));
          return next;
        });
      } else refresh();
    };
    window.addEventListener("jev_data_updated", refresh);
    window.addEventListener("jev_data_deleted", onDeleted);
    return () => {
      window.removeEventListener("jev_data_updated", refresh);
      window.removeEventListener("jev_data_deleted", onDeleted);
    };
  }, [fetchJevs, jevDeliveredItemsKey]);

  // ── Selected type — follow the sidebar ───────────────────────────────
  useEffect(() => {
    if (mappingLoading) return;
    const saved = getItem(SESSION_KEY, "");
    if (saved) {
      setSelectedTypeCode(saved);
      return;
    }
    if (firstCode) {
      setItem(SESSION_KEY, firstCode);
      setSelectedTypeCode(firstCode);
    }
  }, [mappingLoading, firstCode]);

  useEffect(() => {
    const handler = (e) => {
      const code = e.detail?.code;
      if (!code) return;
      setItem(SESSION_KEY, code);
      setSelectedTypeCode(code);
      setPage(0);
    };
    window.addEventListener("jev_type_changed", handler);
    return () => window.removeEventListener("jev_type_changed", handler);
  }, []);

  // ── Filter — the sidebar's type, then status, then the search box ─────
  const filteredJevs = useMemo(() => {
    const pendingCode = String(jevPendingClearanceKey ?? "");
    const effectiveStatusFilter = isPendingClearanceView
      ? pendingCode
      : statusFilter;
    const byType = jevs.filter((j) => {
      if (
        selectedTypeCode &&
        String(j.cJEVLinkType) !== String(selectedTypeCode)
      ) {
        return false;
      }

      const status = String(j.cStatus ?? "");

      // Collection Pending Clearance is viewed only via the footer button.
      if (isPendingClearanceView) {
        return status === pendingCode;
      }
      if (isCollectionType && status === pendingCode) {
        return false;
      }

      return (
        effectiveStatusFilter === "all" ||
        status === String(effectiveStatusFilter)
      );
    });

    // Status first (Draft → Pending Clearance → Active → Cancelled), then
    // newest first within each status — dtOccur is "YYYY-MM-DD HH:mm:ss",
    // so a plain string compare already sorts correctly.
    const statusRank = {
      [jevDraftKey || jevPendingKey]: 0,
      [jevPendingClearanceKey]: 1,
      [jevActiveKey]: 2,
      [jevCancelledKey]: 3,
    };
    const rankOf = (j) => statusRank[j.cStatus] ?? 3;

    const sorted = [...byType].sort(
      (a, b) =>
        rankOf(a) - rankOf(b) ||
        String(b.dtOccur ?? "").localeCompare(String(a.dtOccur ?? "")),
    );

    const q = search.trim().toLowerCase();
    if (!q) return sorted;

    return sorted.filter((j) => {
      const entries = j.entries ?? [];
      const total = entries.length
        ? computeJevAmount(entries, jevDeliveredItemsKey, j.cJEVLinkType)
        : Number(j.dEntriesTotal) || 0;

      // JEV · Amount · Created — every rendered cell value in the list
      return [
        j.strJEVNumber, // JEV (number)
        j.strTitle, // JEV (title)
        // Derived for Received / Delivered, so their supplier or client
        // nickname is searchable even though no strTitle is stored.
        j.strDisplayTitle, // JEV (counterparty / payee)
        j.strPayeeName,
        j.strCompanyName,
        j.strVoucherNumber,
        jev_status?.[j.cStatus] ?? j.cStatus, // JEV (status badge)
        fmtPHP(total), // Amount
        j.strCreatedBy && j.strCreatedBy !== "—" ? j.strCreatedBy : null, // Created (by)
        j.dtOccur ? fmtDateTime(j.dtOccur) : null, // Created (at)
        j.dtOccur, // Created (raw timestamp)
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q));
    });
  }, [
    jevs,
    selectedTypeCode,
    statusFilter,
    isCollectionType,
    isPendingClearanceView,
    search,
    jev_status,
    jevDeliveredItemsKey,
    jevDraftKey,
    jevPendingClearanceKey,
    jevActiveKey,
    jevPendingKey,
    jevCancelledKey,
  ]);

  // Badge for the Collection footer's "Pending Clearance" button. Counted
  // from the full list (not the filtered rows), so the number stays steady
  // while the reader searches or switches statuses.
  const pendingClearanceCount = useMemo(() => {
    if (!jevCollectionKey || !jevPendingClearanceKey) return 0;
    const cType = String(jevCollectionKey);
    const rStatus = String(jevPendingClearanceKey);
    return jevs.filter(
      (j) =>
        String(j?.cJEVLinkType ?? "") === cType &&
        String(j?.cStatus ?? "") === rStatus,
    ).length;
  }, [jevs, jevCollectionKey, jevPendingClearanceKey]);

  const tableRows = useMemo(
    () =>
      filteredJevs.map((j) => {
        const entries = j.entries ?? [];
        // Amount shown in the list. Delivered / CSI rows show the LARGEST
        // single debit (one account's amount), not the sum of all debits —
        // debits of 50 and 60 read 60, not 110. Every other type keeps the
        // gross debit total. A row seeded from the slim cache carries no
        // entries — its Amount was precomputed at fetch time (dEntriesTotal).
        const total = entries.length
          ? computeJevAmount(entries, jevDeliveredItemsKey, j.cJEVLinkType)
          : Number(j.dEntriesTotal) || 0;

        return {
          _raw: j,
          id: j.nJEVId,
          // Empty string (not "—") so the table can detect a missing
          // number and render the shared DEFAULT_FALLBACK.
          strJEVNumber: j.strJEVNumber ?? "",
          // The journal's OWN title — every link type carries one now. The
          // API additionally derives a name per type (strDisplayTitle: the
          // supplier for Received, the client for Delivered, the voucher's
          // assignee / supplier for DV and Collection); the view prints it
          // as the secondary line under the title.
          strTitle: j.strTitle ?? "",
          strPayee: j.strDisplayTitle ?? "",
          total,
          totalLabel: fmtPHP(total),
          statusLabel: jev_status?.[j.cStatus] ?? j.cStatus ?? "—",
          cStatus: j.cStatus ?? "",
          // No Type / Collection / Delivered rows are the kinds this page
          // can create — the gate the Add button keys off.
          cJEVLinkType: j.cJEVLinkType ?? "",
          dtOccur: fmtDateTime(j.dtOccur),
          // Who created the journal — "BY: <nickname>" over the date in the
          // Created column (tbljevs.nUserId → tblusers.strNickName, shipped
          // by the API as strCreatedBy). A dash from the API (or a null for
          // a pre-column row) means "no creator" — blank so the view can
          // print the shared DEFAULT_FALLBACK placeholder.
          strCreatedByName:
            j.strCreatedBy && j.strCreatedBy !== "—" ? j.strCreatedBy : "",
          // Whether this row may be deleted, and why not when it may not.
          // The API decides (a paid voucher, a live Purchase Order, a
          // completed transaction all keep their journal), so the button
          // and the API can never disagree.
          bDeletable: j.bDeletable !== false,
          strDeleteBlockReason: j.strDeleteBlockReason ?? "",
        };
      }),
    [filteredJevs, jev_status, jevDeliveredItemsKey],
  );

  // ── Viewer — every open lands on the journal's own page ──────────────
  // The list's View (and the shared openJevModal entry point) open
  // /jev-update?id=… — the full-page updater — not the viewer modal.
  const openJevModal = useCallback(
    (row) => {
      const j = row?._raw ?? row;
      if (!j?.nJEVId) return;
      navigate(jevUpdateUrl(j.nJEVId));
    },
    [navigate, jevUpdateUrl],
  );

  // ── Deep link — /journal-entry-voucher?id=… opens that very journal ──
  // The JEV number printed by the panel header (JevViewPanel) links
  // here, so the list answers the id: it hands the journal straight to
  // its own page.
  const isPendingParam = searchParams.get("pending") === "1";
  useEffect(() => {
    if (isPendingParam && jevCollectionKey) {
      setSelectedTypeCode(String(jevCollectionKey));
      setCollectionPendingOnly(true);
    }
  }, [isPendingParam, jevCollectionKey]);
  const deepLinkId = searchParams.get("id");
  // The id already handled — one opening per id, so a refetch (or the
  // close of the modal) never re-opens the journal behind the reader.
  const deepLinkOpenedRef = useRef("");

  useEffect(() => {
    const id = String(deepLinkId ?? "");
    if (!id || deepLinkOpenedRef.current === id) return;
    deepLinkOpenedRef.current = id;
    navigate(jevUpdateUrl(id));
  }, [deepLinkId, navigate, jevUpdateUrl]);

  const handleDeleteClick = useCallback(
    (row) => {
      const j = row?._raw ?? row;
      if (!j?.nJEVId) return;
      const removable = [jevPendingKey, jevCancelledKey].includes(j.cStatus);
      if (!removable) return;
      // The API has the last word — a journal that is still on the books
      // (a paid voucher, a live Purchase Order, a completed transaction)
      // is refused there, and the row's disabled button already says so.
      if (j.bDeletable === false) return;

      const num = String(j.strJEVNumber ?? "").trim();

      setEntityToDelete({
        type: "jev",
        data: { id: j.nJEVId, name: num || `JEV ${j.nJEVId}` },
      });
      setOpenDeleteModal(true);
    },
    [jevPendingKey, jevCancelledKey],
  );

  const handleCloseDeleteModal = useCallback(() => {
    setOpenDeleteModal(false);
    setEntityToDelete(null);
  }, []);

  // ── Add JEV — confirm, then NAME it before it exists ──────────────────
  // Confirming "Create JEV?" opens JEVAEModal — the Title / Date card in a
  // modal, Title already focused. Save is what actually creates the record
  // (today's date prefilled, like the old direct create), then the journal
  // opens on /jev-update?id=…. The picked date is stored with the current
  // PHT time so the Created column shows a real clock time (not 12:00 AM).
  //
  // The type Add writes is the LIST's type: Collection on the Collection
  // list, Delivered Items on the Delivered list, No Type on the No Type
  // list — the only three that offer the button (every other type is
  // written by the flow that owns it).
  const createTypeCode = isCollectionType
    ? jevCollectionKey
    : isDeliveredType
      ? jevDeliveredItemsKey
      : NO_TYPE_CODE;
  const createTypeLabel = jev_types?.[createTypeCode] ?? "";
  const [createJevOpen, setCreateJevOpen] = useState(false);
  const [createTitle, setCreateTitle] = useState("");
  const [createDate, setCreateDate] = useState("");
  const [createTitleError, setCreateTitleError] = useState("");
  const [createDateError, setCreateDateError] = useState("");
  // The modal focuses the Title field through this ref on open.
  const createTitleRef = useRef(null);

  const openAddJev = useCallback(() => {
    const pad = (n) => String(n).padStart(2, "0");
    const d = new Date();
    // Local today — never toISOString(), which can already be tomorrow.
    const today = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(
      d.getDate(),
    )}`;
    // A fresh card every open — no leftovers from a discarded edit.
    setCreateDate(today);
    setCreateTitle("");
    setCreateTitleError("");
    setCreateDateError("");
    setCreateJevOpen(true);
  }, []);

  const handleCloseCreateJev = useCallback(() => {
    setCreateJevOpen(false);
  }, []);

  // Save on the naming modal. The create runs under the global
  // withSpinner overlay (no loading inside the modal): the modal closes
  // first, the spinner covers the request, and the JEV opens on
  // /jev-update?id=… inside it — with the usual SUCCESS / ERROR Swal.
  const handleCreateJev = useCallback(async () => {
    const title = String(createTitle ?? "").trim();
    const date = String(createDate ?? "").trim();

    const titleMsg = !title ? "Title is required." : "";
    const dateMsg = !date ? "Date is required." : "";
    setCreateTitleError(titleMsg);
    setCreateDateError(dateMsg);
    if (titleMsg || dateMsg) return;

    setCreateJevOpen(false);
    try {
      await withSpinner("JEV", async () => {
        // Keep the date the user picked, but stamp the current PHT clock time
        // onto it. A bare "00:00:00" renders as "12:00 AM" in the Created
        // column, unlike JEVs written by the other flows (real datetime).
        const now = getPhilippinesTime();
        const pad = (n) => String(n).padStart(2, "0");
        const time = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
        const res = await JevAPI.create({
          cJEVLinkType: createTypeCode,
          strTitle: title,
          dtOccur: `${date} ${time}`,
        });
        const created = res?.nJEVId
          ? res
          : res?.data?.nJEVId
            ? res.data
            : (res?.jev ?? null);
        window.dispatchEvent(new CustomEvent("jev_data_updated"));
        if (created?.nJEVId) navigate(jevUpdateUrl(created.nJEVId));
      });
    } catch (err) {
      console.error("Failed to create the JEV:", err);
      // No Swal — the naming modal comes back with the failure message in
      // the Title field, so the values stay and the save can be retried.
      setCreateTitleError("Failed to create. Please try again.");
      setCreateJevOpen(true);
    }
  }, [createTitle, createDate, createTypeCode, navigate, jevUpdateUrl]);

  // The "Add JEV" button only opens the dialog; this is what actually
  // creates it (same contract as inventory's handleConfirmAction).
  const handleConfirmAction = useCallback(() => {
    const action = confirmAction;
    setConfirmAction(null);
    if (action === "create_jev") openAddJev();
  }, [confirmAction, openAddJev]);

  // The row is already gone server-side: drop it locally so the table
  // doesn't flicker, then tell the sidebar its per-type badge is stale.
  const handleDeleteSuccess = useCallback(() => {
    if (!entityToDelete?.data) return;
    setJevs((prev) => {
      const next = prev.filter((j) => j.nJEVId !== entityToDelete.data.id);
      setItem(JEV_CACHE_KEY, slimRows(next, jevDeliveredItemsKey));
      return next;
    });
    window.dispatchEvent(new CustomEvent("jev_data_deleted"));
  }, [entityToDelete, jevDeliveredItemsKey]);

  // "Voucher · Petty Cash · Sep 15, 2026" — removed with the viewer modal;
  // /jev-update titles itself.

  const handlePageChange = useCallback((_, p) => setPage(p), []);

  const handleRowsPerPageChange = useCallback((e) => {
    setRowsPerPage(parseInt(e.target.value, 10));
    setPage(0);
  }, []);

  // ── Row click / View ────────────────────────────────────────────────
  // Opens the journal on its own page (/jev-update?id=…), not the viewer
  // modal — the full-page updater is this page's View. The deep link
  // below keeps going through the viewer modal (see openJevModal).
  const handleRowClick = useCallback(
    (row) => {
      const j = row?._raw ?? row;
      if (!j?.nJEVId) return;
      navigate(jevUpdateUrl(j.nJEVId));
    },
    [navigate, jevUpdateUrl],
  );

  const handleStatusFilterChange = useCallback((e) => {
    setStatusFilter(e.target.value);
    setPage(0);
  }, []);

  return {
    itemsLoading,
    search,
    setSearch,
    page,
    rowsPerPage,
    selectedTypeCode,
    statusFilter,
    handleStatusFilterChange,
    mappingLoading,
    jev_types,
    jev_status,
    jev_status_common,
    jev_status_pending_clearance,
    jevCollectionKey,
    jevDraftKey,
    jevPendingClearanceKey,
    jevActiveKey,
    jevPendingKey,
    jevCancelledKey,
    jevPendingClearanceLabel,
    isCollectionType,
    isDeliveredType,
    isPendingClearanceView,
    pendingClearanceCount,
    toggleCollectionPendingClearance,
    // Role flags for the viewer's entry CRUD (Management / Finance Officer)
    isManagement,
    isFinanceOfficer,
    tableRows,
    fetchJevs,
    handlePageChange,
    handleRowsPerPageChange,
    handleRowClick,
    openJevModal,
    // Add JEV — the naming modal opened directly by the Add JEV button
    createTypeLabel,
    createJevOpen,
    createTitle,
    createDate,
    setCreateTitle,
    setCreateDate,
    createTitleError,
    createDateError,
    setCreateTitleError,
    setCreateDateError,
    createTitleRef,
    openAddJev,
    handleCreateJev,
    handleCloseCreateJev,
    // Delete — pending / cancelled JEVs only (see handleDeleteClick)
    openDeleteModal,
    entityToDelete,
    handleDeleteClick,
    handleCloseDeleteModal,
    handleDeleteSuccess,
    // Status — any of P / R / A / C (see JevStatusUpdateTooltip)
    statusTarget,
    setStatusTarget,
    statusAnchorEl,
    setStatusAnchorEl,
    // Confirmation - create_jev (see handleConfirmAction)
    confirmAction,
    setConfirmAction,
    handleConfirmAction,
  };
}
