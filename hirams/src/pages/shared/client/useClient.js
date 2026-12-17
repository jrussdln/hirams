import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import ClientAPI from "../../../api/endpoints/client.api.js";
import { getItem, setItem, hasItem } from "../../../utils/storage/localStorage";
import useKeysLabels from "../../../hooks/useKeysLabels.js";

const SESSION_KEY = "selectedClientStatusCode";
const CLIENTS_CACHE_KEY = "clients_cache";

function formatClient(c) {
  return {
    id: c.nClientId,
    name: c.strClientName,
    nickname: c.strClientNickName,
    tin: c.strTIN,
    address: c.strAddress,
    businessStyle: c.strBusinessStyle,
    contactPerson: c.strContactPerson,
    contactNumber: c.strContactNumber,
    statusCode: c.cStatus,
    // How many transactions still name this client — a client that carries
    // any cannot be deleted, it has to be transferred instead.
    transactionsCount: Number(c.transactions_count ?? 0),
  };
}

export default function useClient() {
  const [searchParams, setSearchParams] = useSearchParams();

  // Full dataset — loaded from localStorage cache on revisit,
  // refreshed silently in the background
  const [allClients, setAllClients] = useState(() =>
    getItem(CLIENTS_CACHE_KEY, []),
  );
  const [loading, setLoading] = useState(() => !hasItem(CLIENTS_CACHE_KEY));
  const [isFetched, setIsFetched] = useState(() => hasItem(CLIENTS_CACHE_KEY));
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(50);

  const [selectedClient, setSelectedClient] = useState(null);
  const [openAEModal, setOpenAEModal] = useState(false);
  const [openInfoModal, setOpenInfoModal] = useState(false);
  const [openDeleteModal, setOpenDeleteModal] = useState(false);
  const [openTransferModal, setOpenTransferModal] = useState(false);
  const [entityToDelete, setEntityToDelete] = useState(null);

  const [selectedStatusCode, setSelectedStatusCode] = useState(() =>
    getItem(SESSION_KEY, ""),
  );
  const {
    //Mappings
    clientstatus,
    loading: mappingLoading,
    //Keys
    activeStatusKey,
    inactiveStatusKey,
    forApprovalStatusKey,
    //Labels
    activeStatusLabel,
    inactiveStatusLabel,
    forApprovalStatusLabel,

    isManagement,
  } = useKeysLabels();

  // Init default status
  useEffect(() => {
    if (!mappingLoading && activeStatusKey && !getItem(SESSION_KEY)) {
      setSelectedStatusCode(activeStatusKey);
      setItem(SESSION_KEY, activeStatusKey);
    }
  }, [mappingLoading, activeStatusKey]);

  // Deep link from a notification: /client?status=P selects that tab.
  // The param is removed after applying so the URL stays clean.
  useEffect(() => {
    if (mappingLoading) return;

    const requested = searchParams.get("status");
    if (!requested) return;

    const code = requested.toUpperCase();
    if (clientstatus?.[code]) {
      setSelectedStatusCode(code);
      setItem(SESSION_KEY, code);
      setPage(0);
      window.dispatchEvent(
        new CustomEvent("client_status_changed", { detail: { code } }),
      );
    }

    const next = new URLSearchParams(searchParams);
    next.delete("status");
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams, mappingLoading, clientstatus]);

  // Sync status from sidebar
  useEffect(() => {
    const handler = (e) => {
      const code = e.detail?.code;
      if (!code) return;
      setSelectedStatusCode(code);
      setItem(SESSION_KEY, code);
      setPage(0);
    };
    window.addEventListener("client_status_changed", handler);
    return () => window.removeEventListener("client_status_changed", handler);
  }, []);

  // Query param ?add=true + cleanup
  useEffect(() => {
    if (searchParams.get("add") !== "true") return;
    setSelectedClient(null);
    setOpenAEModal(true);
    const next = new URLSearchParams(searchParams);
    next.delete("add");
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);
  const fetchClients = useCallback(
    async (force = false, silent = false) => {
      if (!force && isFetched) return; // ✅ Skip if already loaded
      if (mappingLoading) return;

      if (!silent) setLoading(true); // ✅ Only show loading on FIRST load

      try {
        const result = await ClientAPI.getClients();
        const formatted = (result.clients ?? []).map(formatClient);
        setAllClients(formatted);
        setItem(CLIENTS_CACHE_KEY, formatted);
        setIsFetched(true); // ✅ Mark as loaded
      } catch (err) {
        console.error("Error fetching clients:", err);
      } finally {
        if (!silent) setLoading(false); // ✅ Keep table visible during sync
      }
    },
    [mappingLoading, isFetched],
  );

  // Keep stable reference for event listeners
  const fetchClientsRef = useRef(fetchClients);
  useEffect(() => {
    fetchClientsRef.current = fetchClients;
  }, [fetchClients]);

  // Initial fetch — runs ONLY once when mappings ready.
  // No cache → visible load; cache exists → silent background refresh only.
  const initialLoadRef = useRef(false);
  useEffect(() => {
    if (mappingLoading || initialLoadRef.current) return;
    initialLoadRef.current = true;
    if (!hasItem(CLIENTS_CACHE_KEY)) {
      fetchClients();
    } else {
      fetchClientsRef.current?.(true, true); // force + silent — no skeleton
    }
  }, [fetchClients, mappingLoading]);

  // ✅ Real-time sync — SILENT refresh (no loading flash)
  useEffect(() => {
    const onUpdated = () => {
      fetchClientsRef.current?.(true, true); // force=true, silent=true
    };

    const onDeleted = (e) => {
      const clientId = e.detail?.clientId;
      if (!clientId) return;
      setAllClients((prev) => {
        const next = prev.filter((c) => c.id !== clientId);
        setItem(CLIENTS_CACHE_KEY, next);
        return next;
      });
    };

    window.addEventListener("client_data_updated", onUpdated);
    window.addEventListener("client_data_deleted", onDeleted);

    return () => {
      window.removeEventListener("client_data_updated", onUpdated);
      window.removeEventListener("client_data_deleted", onDeleted);
    };
  }, []);

  // ✅ Client-side search + filtering
  const filteredClients = useMemo(() => {
    let result = selectedStatusCode
      ? allClients.filter((c) => c.statusCode === selectedStatusCode)
      : allClients;
    const q = search.trim().toLowerCase();
    if (!q) return result;
    return result.filter((c) =>
      [
        c.name, // Name (primary)
        c.nickname, // Name (secondary)
        c.transactionsCount > 0 &&
          `${c.transactionsCount} transaction${c.transactionsCount === 1 ? "" : "s"}`, // Name (transaction count)
        c.address, // Address/TIN (primary)
        c.tin, // Address/TIN (secondary)
        c.contactPerson, // Contact Person (primary)
        c.contactNumber, // Contact Person (secondary)
        c.businessStyle,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q)),
    );
  }, [allClients, selectedStatusCode, search]);

  // Update status + SILENT refresh after save
  const updateClientStatus = useCallback(
    async (status) => {
      if (!selectedClient) return;
      await ClientAPI.updateStatus(selectedClient.id, { cStatus: status });
      await fetchClientsRef.current?.(true, true); // ✅ Silent refresh
    },
    [selectedClient],
  );

  // Notify sidebar
  const notifySidebar = useCallback((code) => {
    setItem(SESSION_KEY, code);
    setSelectedStatusCode(code);
    window.dispatchEvent(
      new CustomEvent("client_status_changed", { detail: { code } }),
    );
  }, []);

  // Modal handlers
  const handleAddClick = useCallback(() => {
    setSelectedClient(null);
    setOpenAEModal(true);
  }, []);
  const handleEditClick = useCallback((client) => {
    setSelectedClient(client);
    setOpenAEModal(true);
  }, []);
  const handleInfoClick = useCallback((client) => {
    setSelectedClient(client);
    setOpenInfoModal(true);
  }, []);
  const handleDeleteClick = useCallback((client) => {
    setEntityToDelete({
      type: "client",
      data: {
        id: client.id,
        name: client.nickname || client.name,
        nickname: client.nickname,
      },
    });
    setOpenDeleteModal(true);
  }, []);
  const handleCloseAEModal = useCallback(() => {
    setOpenAEModal(false);
    setSelectedClient(null);
  }, []);
  // Transfer — the stand-in for Delete on a client that still carries
  // transactions: the modal moves them to another active client.
  const handleTransferClick = useCallback((client) => {
    setSelectedClient(client);
    setOpenTransferModal(true);
  }, []);
  const handleCloseTransferModal = useCallback(() => {
    setOpenTransferModal(false);
    setSelectedClient(null);
  }, []);
  // The move itself — the modal only picks the destination and the
  // transactions. The source id travels WITH the call, so the modal can
  // close itself (and drop the selection) before the request is sent.
  const handleTransferTransactions = useCallback(
    async (sourceClientId, targetClientId, transactionIds) => {
      if (!sourceClientId) return;
      await ClientAPI.transferTransactions(sourceClientId, {
        nTargetClientId: targetClientId,
        transactionIds,
      });
      await fetchClientsRef.current?.(true, true); // ✅ Silent refresh
    },
    [],
  );
  const handleCloseInfoModal = useCallback(() => setOpenInfoModal(false), []);
  const handleCloseDeleteModal = useCallback(() => {
    setOpenDeleteModal(false);
    setEntityToDelete(null);
  }, []);

  // Pagination
  const handlePageChange = useCallback((_, p) => setPage(p), []);
  const handleRowsPerPageChange = useCallback((e) => {
    setRowsPerPage(parseInt(e.target.value, 10));
    setPage(0);
  }, []);

  // Info modal actions
  const handleApproveOrActivate = useCallback(async () => {
    await updateClientStatus(activeStatusKey);
    notifySidebar(activeStatusKey);
  }, [updateClientStatus, activeStatusKey, notifySidebar]);
  const handleDeactivate = useCallback(async () => {
    await updateClientStatus(inactiveStatusKey);
    notifySidebar(inactiveStatusKey);
  }, [updateClientStatus, inactiveStatusKey, notifySidebar]);
  const handleRedirect = useCallback(
    (label) => {
      const code = Object.keys(clientstatus).find(
        (k) => clientstatus[k] === label,
      );
      if (code) notifySidebar(code);
    },
    [clientstatus, notifySidebar],
  );

  // Row click
  const handleRowClick = useCallback(
    (client) => {
      client.statusCode === activeStatusKey
        ? handleEditClick(client)
        : handleInfoClick(client);
    },
    [activeStatusKey, handleEditClick, handleInfoClick],
  );

  // Reset page on status change
  useEffect(() => {
    setPage(0);
  }, [selectedStatusCode]);

  return {
    // State
    search,
    setSearch,
    page,
    rowsPerPage,
    selectedClient,
    openAEModal,
    openInfoModal,
    openDeleteModal,
    openTransferModal,
    entityToDelete,
    clients: filteredClients,
    loading,
    selectedStatusCode,
    clientstatus,
    isManagement,

    // Status keys
    activeStatusKey,
    inactiveStatusKey,
    forApprovalStatusKey,
    activeStatusLabel,
    inactiveStatusLabel,
    forApprovalStatusLabel,

    // Actions
    fetchClients,
    handleAddClick,
    handleEditClick,
    handleInfoClick,
    handleDeleteClick,
    handleCloseAEModal,
    handleCloseInfoModal,
    handleCloseDeleteModal,
    handleTransferClick,
    handleCloseTransferModal,
    handleTransferTransactions,
    handlePageChange,
    handleRowsPerPageChange,
    handleRowClick,
    handleApproveOrActivate,
    handleDeactivate,
    handleRedirect,
  };
}
