import { useCallback, useState, useEffect } from "react";
import { Tooltip } from "@mui/material";
import PageLayout from "../../../components/layouts/page/content-page";
import BaseButton from "../../../components/ui/form/BaseButton";
import icons from "../../../utils/style/iconFormatStyles";
import { showSwal, withSpinner } from "../../../components/ui/swal";
import {
  LEDGER_CONFIRM_STYLES,
  JEV_CONFIRM_STYLES,
} from "../../../utils/style/sharedConfirmStyles.jsx";
import { exportLedgerXlsx } from "./utils/exportLedgerXlsx.js";
import LedgerConfirmModal from "./modal/LedgerConfirmModal.jsx";
import JournalAccountPanel from "./components/JournalAccountPanel";
import LedgerPanel from "./components/LedgerPanel";
import LedgerFilterModal from "./modal/LedgerFilterModal";
import JEVUpdatePanel from "../journal-entry-voucher/components/JEVUpdatePanel.jsx";
import JEVConfirmationModal from "../journal-entry-voucher/modal/JEVConfirmationModal.jsx";
import useJEVUpdate from "../journal-entry-voucher/sub-pages/jev-update/useJEVUpdate.js";

// The ledger's header "Overall Export" window — the same current-calendar-
// year rule the chart's Generate Report uses (all companies).
const currentYearRange = () => {
  const year = new Date().getFullYear();
  return {
    from: `${year}-01-01`,
    to: `${year}-12-31`,
    companyIds: ["all"],
  };
};

/* ─── View ──────────────────────────────────────────────────────────── */
// Page chrome only: holds the title and footer, and swaps the body between
// THREE panels — the chart (JournalAccountPanel), the account's Ledger,
// and the JEV itself (JEVUpdatePanel). Clicking "Ledger" on an account row
// asks the hook for a date range (LedgerFilterModal) — only Apply opens
// LedgerPanel for that account. Clicking a JEV number inside the ledger
// does NOT leave the page: the ledger hides itself and JEVUpdatePanel
// takes its place (fed by useJEVUpdate with that JEV's id), and the
// footer's Back goes one step back up this local stack:
//
//   Chart → Ledger → JEV update  (Back jumps one level each time)
//
// Everything not listed below is forwarded straight to JournalAccountPanel
// (search, tree, drag & drop, AEModal / delete / flash-import state…).
export default function JournalAccountsView({
  // ── owned by LedgerPanel ──
  reportOpen,
  reportTarget,
  reportFilterOpen,
  reportDateRange,
  setReportFilterOpen,
  openReport,
  closeReport,
  journalAccounts,
  jevEntries,
  jevTypeOptions,
  jevActiveKey,
  jevCollectionKey,
  jevReceivedPurchasesKey,
  jevPendingClearanceKey,
  isManagement,
  isFinanceOfficer,
  // ── owned by JournalAccountPanel ──
  ...panelProps
}) {
  const showReport = !!reportOpen && !!reportTarget;
  // The filter modal only makes sense with a row already picked.
  const filterOpen = !!reportFilterOpen && !!reportTarget;

  // The report's header date chip reuses this same modal, so the window can be
  // changed while the report is on screen (reportTarget is still set here —
  // only Back/clearReport drops it).
  const editRange = () => setReportFilterOpen(true);

  // ── Third view: the JEV opened from the ledger's entry tables ────────
  // The id lives in THIS component's state (NOT the URL): leaving the JEV
  // simply nulls it and LedgerPanel comes back. The updater's hook is
  // driven by the id override — it lazily fetches the JEV, its voucher
  // and its inventory only while an id is set, so having it mounted every
  // render costs nothing.
  const [jevUpdateId, setJevUpdateId] = useState(null);
  const showJevUpdate = jevUpdateId != null && String(jevUpdateId) !== "";

  const {
    loading: loadingJevUpdate,
    jev: jevUpdate,
    jevId: jevUpdateHookId,
    canManage: jevUpdateCanManage,
    jev_types: jevUpdateTypes,
    jev_status: jevUpdateStatus,
    jevPendingKey: jevUpdatePendingKey,
    showParticulars,
    isAssigneeType,
    assigneeLinks,
    supplierLinks,
    voucherNumber,
    voucher,
    supplierNickName,
    supplierAddress,
    supplierTIN,
    itemRows,
    itemsTotal,
    sellingPrices,
    isReceivedSide,
    // Collection (C) JEV — the receipt block above the journal. Without
    // these the panel's top card never rendered when a Collection JEV was
    // opened from the ledger (the /jev-update page forwards them).
    isCollectionJev,
    collectionTransaction,
    collectibleAmount,
    retentionAmount,
    balance,
    showBalanceBanner,
    dismissBalanceMsg,
    willDemoteOnLeave,
    demoteIfUnbalanced,
    // Finalize / Undo Finalize — the same gates the /jev-update page uses.
    canFinalize,
    isPendingJev,
    isPendingClearanceJev,
    isActiveJev,
    isFinalizableStatus,
    isCollectionLinkType,
    jevHasTitle,
    finalizingJev,
    finalizeChoiceOpen,
    setFinalizeChoiceOpen,
    draftStatus,
    activeStatus,
    pendingClearanceStatus,
    toggleJevFinalize,
  } = useJEVUpdate({ jevId: jevUpdateId });

  // JEV number click inside the ledger — open the updater IN PLACE.
  const openJevInPlace = useCallback(
    (nJEVId) => {
      if (nJEVId == null) return;
      setJevUpdateId(String(nJEVId));
    },
    [],
  );

  // Back — the local stack drops exactly one view. Leaving the JEV runs
  // the same unbalanced-Active → Pending demote the full page does BEFORE
  // the ledger comes back.
  const handleBack = useCallback(async () => {
    if (showJevUpdate) {
      await demoteIfUnbalanced?.();
      setJevUpdateId(null);
      return;
    }
    closeReport();
  }, [showJevUpdate, demoteIfUnbalanced, closeReport]);

  // Sidebar → "Journal Accounts" clicked while already on this page.
  // Resets all local sub-views (JEV update panel and Ledger panel) back to
  // the default "Chart of journal accounts" view.
  useEffect(() => {
    const onReselect = async (e) => {
      if (e?.detail?.to !== "/journal-account") return;
      if (jevUpdateId != null) {
        await demoteIfUnbalanced?.();
        setJevUpdateId(null);
      }
      setReportFilterOpen(false);
      closeReport();
    };
    window.addEventListener("nav_item_reselect", onReselect);
    return () => window.removeEventListener("nav_item_reselect", onReselect);
  }, [jevUpdateId, demoteIfUnbalanced, closeReport, setReportFilterOpen]);

  // The list itself needs no footer; the ledger and the JEV have a Back.
  const footerLActions = showReport ? (
    <BaseButton
      label="Back"
      icon={icons.back}
      onClick={handleBack}
      actionColor="back"
    />
  ) : null;

  // ── Footer right — Finalize / Undo Finalize on the embedded JEV ───────
  // Mirrors the /jev-update page exactly: a title + square From/To sides
  // before a Draft journal may be finalized; Undo Finalize on a journal
  // that is already finalized (Pending Clearance or Active). A Cancelled
  // journal gets no buttons — changing it would resurrect it. Collection
  // JEVs choose Pending Clearance or Cleared through the same confirm modal.
  // Export lives on the ledger's selected-account row (the panel's
  // icon-only button), not in the footer — it asks through the page's
  // styled confirm modal (LedgerConfirmModal + LEDGER_CONFIRM_STYLES).
  const [exportConfirmOpen, setExportConfirmOpen] = useState(false);

  // The ledger panel's nJEVId → nCompanyId map, handed over when its
  // Export button is pressed — the export runs the SAME company filter the
  // screen does, and this map is the fallback the panel's own filter uses
  // when the nested JEV payload can't name a company.
  const [exportCompanyIdByJevId, setExportCompanyIdByJevId] = useState({});
  // Two export windows, chosen by the button that fired onExport:
  //   • header "Overall Export" → this calendar year (like the chart report)
  //   • per-account row icon    → the ledger's chosen date filter
  // Snapshot it with the company map before the confirm modal opens.
  const [exportDateRange, setExportDateRange] = useState(null);

  const handleExportLedger = useCallback(async () => {
    if (!reportTarget) return;
    try {
      await withSpinner("Export", async () =>
        exportLedgerXlsx({
          account: reportTarget,
          allAccounts: journalAccounts,
          jevEntries,
          jevActiveKey,
          dateRange: exportDateRange ?? reportDateRange,
          companyIdByJevId: exportCompanyIdByJevId,
        }),
      );
      await showSwal("SUCCESS", {}, { entity: "Ledger", action: "export" });
    } catch (err) {
      console.error("Ledger export failed:", err);
      await showSwal("ERROR", {}, { entity: "Ledger", action: "export" });
    }
  }, [
    reportTarget,
    reportDateRange,
    journalAccounts,
    jevEntries,
    jevActiveKey,
    exportCompanyIdByJevId,
    exportDateRange,
  ]);

  const footerRActions = (() => {
    if (
      !showJevUpdate ||
      !jevUpdate ||
      !canFinalize ||
      !isFinalizableStatus
    )
      return null;

    const finalizeNeeds = balance.loading
      ? "Checking JEV balance…"
      : !jevHasTitle
        ? "Title is not yet added."
        : !balance.balanced
          ? balance.message || "JEV totals must be equal before finalizing"
          : isCollectionLinkType
            ? "Choose Pending Clearance or Cleared"
            : "Finalize this JEV";

    const finalizeBlocked =
      finalizingJev || balance.loading || !jevHasTitle || !balance.balanced;

    const finalizeButton = (
      <Tooltip title={finalizeNeeds} arrow>
        <span>
          <BaseButton
            label={finalizingJev ? "Finalizing…" : "Finalize"}
            icon={icons.finalize}
            onClick={() => {
              if (isCollectionLinkType) {
                setFinalizeChoiceOpen(true);
              } else {
                toggleJevFinalize(activeStatus);
              }
            }}
            actionColor="approve"
            disabled={finalizeBlocked}
          />
        </span>
      </Tooltip>
    );

    const markClearedButton = (
      <Tooltip
        title={
          balance.loading
            ? "Checking JEV balance…"
            : !balance.balanced
              ? balance.message || "JEV totals must be equal before clearing"
              : "Mark this JEV as Cleared (Active)"
        }
        arrow
      >
        <span>
          <BaseButton
            label={finalizingJev ? "Updating…" : "Mark Cleared"}
            icon={icons.check}
            onClick={() => toggleJevFinalize(activeStatus)}
            actionColor="submit"
            disabled={finalizeBlocked}
          />
        </span>
      </Tooltip>
    );

    const undoButton = (
      <Tooltip title="Undo Finalize this JEV" arrow>
        <span>
          <BaseButton
            label={finalizingJev ? "Updating…" : "Undo Finalize"}
            icon={icons.revert}
            onClick={() => toggleJevFinalize(draftStatus)}
            actionColor="delete"
            disabled={finalizingJev}
          />
        </span>
      </Tooltip>
    );

    // Pending Clearance is already finalized: undo or mark Cleared.
    // Active only needs the undo. Draft starts the flow.
    if (isPendingClearanceJev) {
      return (
        <>
          {undoButton}
          {markClearedButton}
        </>
      );
    }
    if (isActiveJev) return undoButton;
    if (isPendingJev) return finalizeButton;
    return null;
  })();

  return (
    // REPLACE the PageLayout title/subtitle props
    <PageLayout
      // One title for the whole page; the subtitle walks the local stack —
      // "Ledger / <account> / <JEV No.>" while a JEV is open.
      title="Journal Accounts"
      subtitle={
        showJevUpdate
          ? `Ledger / ${reportTarget?.accountName ?? ""} / ${
              jevUpdate?.strJEVNumber ?? "JEV"
            }`
          : showReport
            ? `Ledger / ${reportTarget?.accountName ?? ""}`
            : "Chart of journal accounts"
      }
      footerLActions={footerLActions}
      footerRActions={footerRActions}
    >
      {/* Date filter shown before the report opens */}
      <LedgerFilterModal
        open={filterOpen}
        onClose={() => setReportFilterOpen(false)}
        value={reportDateRange}
        onApply={openReport}
      />

      {/* Export confirmation — the page's styled confirm, shared by every
          surface (sharedConfirmStyles). The export itself runs on Yes. */}
      <LedgerConfirmModal
        open={exportConfirmOpen}
        style={LEDGER_CONFIRM_STYLES.export_ledger}
        onConfirm={() => {
          setExportConfirmOpen(false);
          handleExportLedger();
        }}
        onClose={() => setExportConfirmOpen(false)}
      />

      {/* Collection finalize choice — Pending Clearance (R) or Cleared (A).
          Same modal the /jev-update page uses, so either route finalizes a
          collection the same way. */}
      <JEVConfirmationModal
        open={finalizeChoiceOpen}
        style={JEV_CONFIRM_STYLES.finalize_collection_choice}
        badge={jevUpdate?.strJEVNumber}
        loading={finalizingJev}
        onConfirm={() => {
          setFinalizeChoiceOpen(false);
          toggleJevFinalize(activeStatus);
        }}
        onSecondary={() => {
          setFinalizeChoiceOpen(false);
          toggleJevFinalize(pendingClearanceStatus);
        }}
        onClose={() => {
          if (!finalizingJev) setFinalizeChoiceOpen(false);
        }}
      />

      {showJevUpdate ? (
        /* The updater content — same component the /jev-update page
           shows, fed by the hook driven by this view's own state. */
        <JEVUpdatePanel
          loading={loadingJevUpdate}
          jev={jevUpdate}
          jevId={jevUpdateHookId}
          jev_types={jevUpdateTypes}
          jev_status={jevUpdateStatus}
          jevPendingKey={jevUpdatePendingKey}
          canManage={jevUpdateCanManage}
          canNavigate={isFinanceOfficer || isManagement}
          isManagement={isManagement}
          isFinanceOfficer={isFinanceOfficer}
          showParticulars={showParticulars}
          isAssigneeType={isAssigneeType}
          assigneeLinks={assigneeLinks}
          supplierLinks={supplierLinks}
          voucher={voucher}
          voucherNumber={voucherNumber}
          supplierNickName={supplierNickName}
          supplierAddress={supplierAddress}
          supplierTIN={supplierTIN}
          itemRows={itemRows}
          itemsTotal={itemsTotal}
          sellingPrices={sellingPrices}
          isReceivedSide={isReceivedSide}
          // Collection (C) JEV — the receipt block above the journal.
          isCollectionJev={isCollectionJev}
          collectionTransaction={collectionTransaction}
          collectibleAmount={collectibleAmount}
          retentionAmount={retentionAmount}
          balance={balance}
          showBalanceBanner={showBalanceBanner}
          dismissBalanceMsg={dismissBalanceMsg}
          willDemoteOnLeave={willDemoteOnLeave}
          isPendingJev={isPendingJev}
          openVoucher={undefined}
          openTransactionForPurchase={undefined}
          openInventoryRowTransaction={undefined}
        />
      ) : showReport ? (
        <LedgerPanel
          account={reportTarget}
          allAccounts={journalAccounts}
          jevEntries={jevEntries}
          jevTypeOptions={jevTypeOptions}
          jevActiveKey={jevActiveKey}
          jevCollectionKey={jevCollectionKey}
          jevReceivedPurchasesKey={jevReceivedPurchasesKey}
          jevPendingClearanceKey={jevPendingClearanceKey}
          dateRange={reportDateRange}
          onEditRange={editRange}
          onExport={(companyIdByJevId, panelDateRange, scope) => {
            // Overall Export is the year-to-date one (same rule as the
            // chart's report); the row icon follows this ledger's own date
            // filter. Snapshot both BEFORE the confirm modal opens.
            setExportCompanyIdByJevId(companyIdByJevId ?? {});
            setExportDateRange(
              scope === "overall"
                ? currentYearRange()
                : panelDateRange ?? reportDateRange,
            );
            setExportConfirmOpen(true);
          }}
          isManagement={isManagement}
          isFinanceOfficer={isFinanceOfficer}
          // A JEV number click swaps the ledger for the updater panel
          // right here instead of leaving the page.
          onOpenJevPage={openJevInPlace}
        />
      ) : (
        <JournalAccountPanel
          {...panelProps}
          /* The view's destructuring ate these out of panelProps — without
             them the panel's canMaintain gate can never see finance, and
             the Add / Edit / Delete / drag actions stay visible. */
          isManagement={isManagement}
          isFinanceOfficer={isFinanceOfficer}
          jevEntries={jevEntries}
          jevActiveKey={jevActiveKey}
        />
      )}
    </PageLayout>
  );
}
