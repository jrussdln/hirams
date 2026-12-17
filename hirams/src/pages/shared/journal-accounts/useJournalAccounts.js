import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import JournalAccountAPI from "../../../api/endpoints/journal-account.api.js";
import JevEntriesAPI from "../../../api/endpoints/jev-entries.api.js";
import useKeysLabels from "../../../hooks/useKeysLabels.js";
import { withSpinner } from "../../../components/ui/swal";
import {
  getItem,
  setItem,
  hasItem,
} from "../../../utils/storage/localStorage.js";

// The sidebar item's route — the re-click signal below only answers for it.
const JOURNAL_ACCOUNT_ROUTE = "/journal-account";

// ── LOCAL STORAGE CACHE ──────────────────────────────────────────────
const ACCOUNTS_CACHE_KEY = "journal_accounts_cache";
const JEV_ENTRIES_CACHE_KEY = "jev_entries_cache";

// ── Main Hook ─────────────────────────────────────────────────────────────
export default function useJournalAccounts() {
  // Table / Search State
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(50);

  // Data State — seeded from cache, instant render on revisit.
  const [journalAccounts, setJournalAccounts] = useState(() =>
    getItem(ACCOUNTS_CACHE_KEY, []),
  );
  const [jevEntries, setJevEntries] = useState(() =>
    getItem(JEV_ENTRIES_CACHE_KEY, []),
  );
  const [loading, setLoading] = useState(() =>
    !hasItem(ACCOUNTS_CACHE_KEY),
  );

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [modalMode, setModalMode] = useState("add");
  const [openDeleteModal, setOpenDeleteModal] = useState(false);
  const [entityToDelete, setEntityToDelete] = useState(null);

  // Flash Import Modals
  const [flashImportOpen, setFlashImportOpen] = useState(false);
  const [flashImportTarget, setFlashImportTarget] = useState(null);
  const [flashImportSupplierOpen, setFlashImportSupplierOpen] = useState(false);
  const [flashImportSupplierTarget, setFlashImportSupplierTarget] =
    useState(null);

  // Account Report panel (view the accounts linked to one account)
  // The report only opens after its date filter has been applied — until
  // then `reportFilterOpen` holds the modal in front of the panel.
  const [reportOpen, setReportOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState(null);
  const [reportFilterOpen, setReportFilterOpen] = useState(false);
  // { from, to, quick, companyIds } — window the report is built on (nulls = all history)
  const [reportDateRange, setReportDateRange] = useState({
    from: null,
    to: null,
    quick: null,
    companyIds: ["all"],
  });

  // Tree Expand State
  const [expandedAccountIds, setExpandedAccountIds] = useState(new Set());

  // Mappings
  const {
    // ─── JEV Raw ───
    jevDisbursementVoucherKey,
    jevReceivedPurchasesKey,
    jevDeliveredItemsKey,
    jevCollectionKey,
    jevActiveKey,
    jevCancelledKey,
    jevPendingKey,
    jevPendingClearanceKey,
    // ─── JEV Labels ───
    jevDisbursementVoucherLabel,
    jevReceivedPurchasesLabel,
    jevDeliveredItemsLabel,
    jevCollectionLabel,
    jevActiveLabel,
    jevCancelledLabel,
    jevPendingLabel,
    jev_types,
    loading: mappingLoading,
    isManagement,
    isFinanceOfficer,
  } = useKeysLabels();

  // ─── JEV key → label pairs (Account Report panel) ──────────────────────
  // jev.jev.cJEVLinkType carries the raw key (V / R / D / C), the pair
  // gives the matching label to display on each entry.
  const jevTypeOptions = [
    { key: jevDisbursementVoucherKey, label: jevDisbursementVoucherLabel },
    { key: jevReceivedPurchasesKey, label: jevReceivedPurchasesLabel },
    { key: jevDeliveredItemsKey, label: jevDeliveredItemsLabel },
    { key: jevCollectionKey, label: jevCollectionLabel },
  ];
  const jevStatusOptions = [
    { key: jevActiveKey, label: jevActiveLabel },
    { key: jevCancelledKey, label: jevCancelledLabel },
    { key: jevPendingKey, label: jevPendingLabel },
  ];

  // ── API Fetch ──────────────────────────────────────────────────────────
  const fetchJournalAccounts = async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const response = await JournalAccountAPI.getAll();
      const journalAccountsArray = response.data || response || [];

      const formatted = journalAccountsArray.map((account) => ({
        ...account,
        id: account.nJournalAccountId,
        accountName: account.strAccountName, // was account.display_name
      }));

      setJournalAccounts(formatted);
      setItem(ACCOUNTS_CACHE_KEY, formatted);
    } catch (error) {
      console.error("Error fetching journal accounts:", error);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  // JEV entries feed the Account Report panel (linked-account activity)
  const fetchJevEntries = async () => {
    try {
      const response = await JevEntriesAPI.getAll();
      const data = response.data || response || [];
      setJevEntries(data);
      setItem(JEV_ENTRIES_CACHE_KEY, data);
    } catch (error) {
      console.error("Error fetching JEV entries:", error);
    }
  };
  // Re-homes an account — BOTH the drag & drop dialog and
  // TransferAccountModal go through here. Errors are left to the caller:
  // the modal shows the API's message, the drag dialog only logs it.
  const handleMoveAccount = async (accountId, newParentId) => {
    // Spinner covers the move + refetch so the drag shows feedback
    await withSpinner("Account", async () => {
      await JournalAccountAPI.move(accountId, newParentId);
      // open the target first so the moved account is visible when the data lands
      setExpandedAccountIds((prev) => new Set(prev).add(newParentId));
      await fetchJournalAccounts({ silent: true });
    });
  };
  const handleUpdated = () => {
    fetchJournalAccounts({ silent: true });
    fetchJevEntries();
  };
  // add handleMoveAccount to the hook's return object
  // ── Initial Load ─────────────────────────────────────────────────────
  // Cache hit → silent refresh of the accounts (no skeleton);
  // miss → visible load. JEV entries have no loading state of their own —
  // they refresh in the background either way.
  const initialLoadRef = useRef(false);
  useEffect(() => {
    if (initialLoadRef.current) return;
    initialLoadRef.current = true;
    if (hasItem(ACCOUNTS_CACHE_KEY)) {
      fetchJournalAccounts({ silent: true });
    } else {
      fetchJournalAccounts();
    }
    fetchJevEntries();
  }, []);

  // ── Real-time (listens to events dispatched globally by RealtimeProvider
  // via journalAccountChannel.js + journalEntryChannel.js — no direct echo
  // subscription needed here) ──
  useEffect(() => {
    const handleDeleted = (e) => {
      const { journalAccountId } = e.detail || {};
      setJournalAccounts((prev) => {
        const next = prev.filter((a) => a.id !== journalAccountId);
        setItem(ACCOUNTS_CACHE_KEY, next);
        return next;
      });
    };

    const handleUpdated = () => {
      fetchJournalAccounts({ silent: true }); // ✅ silent
      fetchJevEntries();
    };

    window.addEventListener("journal_account_data_deleted", handleDeleted);
    window.addEventListener("journal_account_data_updated", handleUpdated);
    // JEV entries change → the Account Report panel must stay in sync
    window.addEventListener("jev_entry_data_updated", handleUpdated);
    window.addEventListener("jev_entry_data_deleted", handleUpdated);
    // A JEV write from anywhere (title / date / status — JevViewPanel
    // dispatches jev_data_updated after JevAPI.update, JevAPI's own
    // deletes raise jev_data_deleted) must reach this page too: the
    // ledger's Title column reads the entries' nested jev.strTitle, and
    // without this refetch it kept showing the OLD title after the
    // journal was renamed on /jev-update or the embedded panel. A deleted
    // journal's lines must not linger in the ledger either.
    window.addEventListener("jev_data_updated", handleUpdated);
    window.addEventListener("jev_data_deleted", handleUpdated);

    return () => {
      window.removeEventListener("journal_account_data_deleted", handleDeleted);
      window.removeEventListener("journal_account_data_updated", handleUpdated);
      window.removeEventListener("jev_entry_data_updated", handleUpdated);
      window.removeEventListener("jev_entry_data_deleted", handleUpdated);
      window.removeEventListener("jev_data_updated", handleUpdated);
      window.removeEventListener("jev_data_deleted", handleUpdated);
    };
  }, []);
  // ── Computed Values ───────────────────────────────────────────────────
  const filteredJournalAccounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return journalAccounts;

    // The tree shows the count of linked children under each parent row
    // ("N linked accounts") — build it from the full list so it stays
    // searchable just like the other rendered values.
    const childCountById = {};
    journalAccounts.forEach((a) => {
      if (a.nParentAccountId) {
        childCountById[a.nParentAccountId] =
          (childCountById[a.nParentAccountId] || 0) + 1;
      }
    });

    return journalAccounts.filter((account) => {
      const childCount = childCountById[account.id] || 0;
      // Name · Linked chip · linked-account count — every row cell value
      return [
        account.accountName, // account name (primary text)
        account.strAccountName,
        account.display_name,
        account.nRecordId ? "Linked" : null, // synced chip
        childCount > 0
          ? `${childCount} linked account${childCount === 1 ? "" : "s"}`
          : null, // child count line
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q));
    });
  }, [journalAccounts, search]);

  const accountTree = useMemo(() => {
    // parents in the FULL list, not just the filtered one
    const parentIds = new Set(
      journalAccounts.map((a) => a.nParentAccountId).filter(Boolean),
    );

    const byId = {};
    filteredJournalAccounts.forEach((a) => {
      byId[a.id] = { ...a, children: [], hasLinked: parentIds.has(a.id) };
    });

    const roots = [];
    filteredJournalAccounts.forEach((a) => {
      const parentNode = a.nParentAccountId ? byId[a.nParentAccountId] : null;
      if (parentNode) parentNode.children.push(byId[a.id]);
      else roots.push(byId[a.id]);
    });

    return roots;
  }, [filteredJournalAccounts, journalAccounts]);
  // ── Actions ───────────────────────────────────────────────────────────
  const toggleExpanded = (id) => {
    setExpandedAccountIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };
  const collectParentIds = (nodes) =>
    nodes.flatMap((n) =>
      n.children.length ? [n.id, ...collectParentIds(n.children)] : [],
    );

  const expandAll = () =>
    setExpandedAccountIds(new Set(collectParentIds(accountTree)));

  const collapseAll = () => setExpandedAccountIds(new Set());
  const handleAdd = () => {
    setSelectedAccount(null);
    setModalMode("add");
    setIsModalOpen(true);
  };

  const handleAddChild = (parentAccount) => {
    setSelectedAccount({ nParentAccountId: parentAccount.id });
    setModalMode("add");
    setIsModalOpen(true);
  };

  const handleEdit = (row) => {
    setSelectedAccount(row);
    setModalMode("edit");
    setIsModalOpen(true);
  };

  // Accounts that still carry LIVE JEV lines are never deletable — the API
  // rejects them too, this just stops the confirm dialog from opening.
  // A CANCELLED JEV's lines don't count: the API deletes those WITH the
  // account, so they must never keep the Delete button hidden.
  const entryAccountIds = useMemo(
    () =>
      new Set(
        jevEntries
          .filter(
            (e) => String(e?.jev?.cStatus ?? "").trim() !== jevCancelledKey,
          )
          .map((e) => e?.nJournalAccountId)
          .filter((id) => id != null),
      ),
    [jevEntries, jevCancelledKey],
  );

  const handleDelete = (id, accountName) => {
    if (entryAccountIds.has(id)) return;
    setEntityToDelete({
      type: "journal-account",
      data: { id, name: accountName },
    });
    setOpenDeleteModal(true);
  };

  const handleDeleteSuccess = () => {
    if (!entityToDelete?.data) return;
    setJournalAccounts((prev) => {
      const next = prev.filter((a) => a.id !== entityToDelete.data.id);
      setItem(ACCOUNTS_CACHE_KEY, next);
      return next;
    });
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setSelectedAccount(null);
  };

  const handleSaveSuccess = () => {
    fetchJournalAccounts({ silent: true });
    handleModalClose();
  };

  const handleFlashImport = (node) => {
    setFlashImportTarget(node);
    setFlashImportOpen(true);
  };

  const handleFlashImportSupplier = (node) => {
    setFlashImportSupplierTarget(node);
    setFlashImportSupplierOpen(true);
  };

  // "View report" → ask for the date range first; the panel itself only
  // appears once LedgerFilterModal's Apply calls openReport().
  const handleViewReport = (node) => {
    setReportTarget(node);
    setReportFilterOpen(true);
  };

  // Apply in LedgerFilterModal → commit the range and show the panel.
  const openReport = (range = null) => {
    if (range) {
      setReportDateRange({
        from: range.from || null,
        to: range.to || null,
        quick: range.quick ?? null,
        companyIds: range.companyIds ?? ["all"],
      });
    }
    setReportFilterOpen(false);
    setReportOpen(true);
  };

  // Back / close → the next report starts from a clean, unfiltered window.
  const closeReport = useCallback(() => {
    setReportOpen(false);
    setReportTarget(null);
    setReportDateRange({ from: null, to: null, quick: null, companyIds: ["all"] });
  }, []);

  // ── Sidebar → "Journal Accounts" clicked while already on this page ────
  // The report panel is sub-view state: the sidebar's Link points at the
  // route we are already standing on, so the URL never changes and the
  // panel would otherwise stay up. SidebarItem announces that re-click
  // (window event "nav_item_reselect"), and we drop every sub-view back to
  // the default list — the report and its date filter included. Leaving
  // the page unmounts it anyway, so this only ever fires for the re-click.
  useEffect(() => {
    const onReselect = (e) => {
      if (e?.detail?.to !== JOURNAL_ACCOUNT_ROUTE) return;
      setReportFilterOpen(false);
      closeReport();
    };
    window.addEventListener("nav_item_reselect", onReselect);
    return () => window.removeEventListener("nav_item_reselect", onReselect);
  }, [closeReport]);

  return {
    // State
    search,
    setSearch,
    page,
    setPage,
    rowsPerPage,
    setRowsPerPage,
    journalAccounts,
    jevEntries,
    loading,
    isModalOpen,
    selectedAccount,
    modalMode,
    openDeleteModal,
    entityToDelete,
    flashImportOpen,
    flashImportTarget,
    flashImportSupplierOpen,
    flashImportSupplierTarget,
    reportOpen,
    reportTarget,
    reportFilterOpen,
    reportDateRange,
    expandedAccountIds,
    jev_types,
    jevTypeOptions,
    jevStatusOptions,
    jevActiveKey,
    jevCancelledKey,
    jevCollectionKey,
    jevReceivedPurchasesKey,
    jevPendingClearanceKey,
    mappingLoading,

    // Computed
    accountTree,

    // Actions
    fetchJournalAccounts,
    toggleExpanded,
    expandAll,
    collapseAll,
    handleAdd,
    handleAddChild,
    handleEdit,
    handleDelete,
    handleDeleteSuccess,
    handleModalClose,
    handleSaveSuccess,
    handleFlashImport,
    handleFlashImportSupplier,
    handleViewReport,
    setOpenDeleteModal,
    setEntityToDelete,
    setFlashImportOpen,
    setFlashImportTarget,
    setFlashImportSupplierOpen,
    setFlashImportSupplierTarget,
    setReportFilterOpen,
    setReportDateRange,
    openReport,
    closeReport,
    handleMoveAccount,
    isManagement,
    isFinanceOfficer,
  };
}
