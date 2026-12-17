import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import CompanyAPI from "../../../api/endpoints/company.api";
import useKeysLabels from "../../../hooks/useKeysLabels";
import { getItem, setItem, hasItem } from "../../../utils/storage/localStorage";

// Server-side search → the cache is per search term, so returning to the
// same filtered view renders instantly.
const companiesCacheKey = (search) =>
  `companies_cache_${(search || "").trim().toLowerCase()}`;

// Mirrors the "still linked" counts shown in the Name column.
function companyLinkParts(company) {
  const transactionCount = Number(company.transactionsCount ?? 0);
  const voucherCount = Number(company.vouchersCount ?? 0);
  const parts = [];
  if (transactionCount > 0) {
    parts.push(
      `${transactionCount} transaction${transactionCount === 1 ? "" : "s"}`,
    );
  }
  if (voucherCount > 0) {
    parts.push(`${voucherCount} voucher${voucherCount === 1 ? "" : "s"}`);
  }
  return parts;
}

export default function useCompany() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(50);
  const [openModal, setOpenModal] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [companies, setCompanies] = useState(() =>
    getItem(companiesCacheKey(""), []),
  );
  const [loading, setLoading] = useState(() => !hasItem(companiesCacheKey("")));
  const [openDeleteModal, setOpenDeleteModal] = useState(false);
  const [entityToDelete, setEntityToDelete] = useState(null);
  const [openTransferModal, setOpenTransferModal] = useState(false);

  const { vat, ewt, loading: mappingLoading } = useKeysLabels();

  // Use ref to track fetched state without causing dependency loops
  const isFetchedRef = useRef(false);
  const searchRef = useRef(search);
  useEffect(() => {
    searchRef.current = search;
  }, [search]);
  useEffect(() => {
    isFetchedRef.current = false;
  }, [search]); // reset on search change

  /**
   * Fetch companies — show loading ONLY on initial load / search change
   * @param {boolean} silent - skip loading indicator
   */
  const fetchCompanies = useCallback(
    async (silent = false) => {
      if (mappingLoading) return;

      if (!silent) setLoading(true);

      try {
        const data = await CompanyAPI.getCompanies(
          `search=${encodeURIComponent(searchRef.current || "")}`,
        );
        const companiesArray = data.companies || [];
        const formatted = companiesArray.map((item) => ({
          id: item.nCompanyId,
          name: item.strCompanyName,
          nickname: item.strCompanyNickName,
          tin: item.strTIN,
          address: item.strAddress,
          vat: vat?.[item.bVAT],
          vatActive: Number(item.bVAT) === 1,
          ewt: ewt?.[item.bEWT],
          ewtActive: Number(item.bEWT) === 1,
          email: item.strEmail,
          phone: item.strPhoneNo, // ✅ add this
          strLogo: item.strLogo,
          // What still names this company — the counts that decide whether
          // Delete or Transfer is offered on the row.
          transactionsCount: Number(item.transactions_count ?? 0),
          vouchersCount: Number(item.vouchers_count ?? 0),
        }));
        setCompanies(formatted);
        setItem(companiesCacheKey(searchRef.current), formatted);
        isFetchedRef.current = true;
      } catch (error) {
        console.error("Error fetching companies:", error.message);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [mappingLoading, vat, ewt],
  ); // ✅ Removed search/isFetched from deps

  // Keep stable reference for realtime listeners
  const fetchRef = useRef(fetchCompanies);
  useEffect(() => {
    fetchRef.current = fetchCompanies;
  }, [fetchCompanies]);

  // ✅ Initial fetch — cache hit → silent refresh (no skeleton);
  // miss → visible load. Re-evaluates on search change.
  useEffect(() => {
    if (mappingLoading) return;
    if (hasItem(companiesCacheKey(search))) {
      fetchCompanies(true);
    } else {
      fetchCompanies(false);
    }
  }, [search, mappingLoading, fetchCompanies]);

  // ✅ Realtime updates — SILENT refresh
  useEffect(() => {
    const onUpdated = () => fetchRef.current(true); // silent = true
    const onDeleted = (e) => {
      const companyId = e.detail?.companyId;
      if (!companyId) return;
      setCompanies((prev) => {
        const next = prev.filter((c) => c.id !== companyId);
        setItem(companiesCacheKey(searchRef.current), next);
        return next;
      });
    };

    window.addEventListener("company_data_updated", onUpdated);
    window.addEventListener("company_data_deleted", onDeleted);

    return () => {
      window.removeEventListener("company_data_updated", onUpdated);
      window.removeEventListener("company_data_deleted", onDeleted);
    };
  }, []);

  // Server search narrows the fetch; the client filter matches every value
  // actually rendered in the table columns.
  const filteredCompanies = useMemo(() => {
    if (!search) return companies;

    const q = search.toLowerCase().trim();
    return companies.filter((company) => {
      const linkParts = companyLinkParts(company);

      // Name · Address/TIN · Contact · TAX — all rendered cell values
      return [
        company.name, // Name (primary)
        company.nickname, // Name (secondary)
        ...linkParts, // Name (linked transactions/vouchers)
        linkParts.join(" · "),
        company.address, // Address/TIN (primary)
        company.tin, // Address/TIN (secondary)
        company.tin && `TIN: ${company.tin}`, // Address/TIN (rendered label)
        company.phone, // Contact
        company.email, // Contact
        company.vat, // TAX (VAT label)
        company.ewt, // TAX (EWT label)
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q));
    });
  }, [companies, search]);

  const handleAddClick = useCallback(() => {
    setSelectedCompany(null);
    setOpenModal(true);
  }, []);

  const handleEditClick = useCallback((company) => {
    setSelectedCompany(company);
    setOpenModal(true);
  }, []);

  const handleDeleteClick = useCallback((company) => {
    setEntityToDelete({
      type: "company",
      data: { id: company.id, name: company.name, nickname: company.nickname },
    });
    setOpenDeleteModal(true);
  }, []);

  const handleDeleteSuccess = useCallback(() => {
    if (!entityToDelete?.data) return;
    setCompanies((prev) => {
      const next = prev.filter((c) => c.id !== entityToDelete.data.id);
      setItem(companiesCacheKey(searchRef.current), next);
      return next;
    });
  }, [entityToDelete]);

  // Transfer — the stand-in for Delete on a company that still carries
  // transactions or vouchers: the modal moves them to another company.
  const handleTransferClick = useCallback((company) => {
    setSelectedCompany(company);
    setOpenTransferModal(true);
  }, []);
  const handleCloseTransferModal = useCallback(() => {
    setOpenTransferModal(false);
    setSelectedCompany(null);
  }, []);
  // The move itself — the modal only picks the destination and the
  // records. The source id travels WITH the call, so the modal can close
  // itself (and drop the selection) before the request is sent.
  const handleTransferLinks = useCallback(
    async (sourceCompanyId, targetCompanyId, transactionIds, voucherIds) => {
      if (!sourceCompanyId) return;
      await CompanyAPI.transferLinks(sourceCompanyId, {
        nTargetCompanyId: targetCompanyId,
        transactionIds,
        voucherIds,
      });
      await fetchRef.current?.(true); // ✅ Silent refresh
    },
    [],
  );

  const handleModalClose = useCallback(() => setOpenModal(false), []);

  return {
    search,
    setSearch,
    page,
    setPage,
    rowsPerPage,
    setRowsPerPage,
    openModal,
    selectedCompany,
    companies: filteredCompanies,
    loading,
    openDeleteModal,
    setOpenDeleteModal, // ← MUST HAVE
    entityToDelete,
    setEntityToDelete, // ← MUST HAVE
    openTransferModal,
    vat,
    ewt,
    fetchCompanies,
    handleAddClick,
    handleEditClick,
    handleDeleteClick,
    handleDeleteSuccess,
    handleTransferClick,
    handleCloseTransferModal,
    handleTransferLinks,
    handleModalClose,
  };
}
