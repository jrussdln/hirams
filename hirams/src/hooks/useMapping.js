import { useState, useEffect } from "react";
import MappingAPI from "../api/endpoints/mapping.api";
import { loadMappings, saveMappings } from "../utils/storage/mappingCache";

const parseData = (data, setters) => {
  const {
    setUserTypes,
    setDefaultUserType,
    setSex,
    setStatuses,
    setRoles,
    setVAT,
    setEWT,
    setClientStatus,
    setTransactionStatus,
    setProcStatus,
    setProSource,
    seProcMode,
    setItemType,
    setStatusTransaction,
    setAoStatus,
    setAotlStatus,
    setVaGoSeValue,
    setArchiveStatus,
    setForPurchaseStatus,
    setCartStatus,
    setShippingMethod,
    setPaymentTerms,
    setVoucherStatus,
    setVoucherType,
    setInventoryStatus,
    setInventoryStatusAoProc,
    setFinanceStatus,
    setJevTypes,
    setJevStatus,
    setJevStatusPendingClearance,
    setItemPurchasingStatus,
    setItemPurchasingStatusFinance,
    setEwtBypassType,
    setUnitPriceStatus,
    setDirectCostStatus,
    setReportItems,
    setSalesSubItems,

    setRemovedFromCartStatus,
  } = setters;

  setUserTypes(data.user_types || {});
  setDefaultUserType(data.default_user_type || {});
  setSex(data.sex || {});
  setStatuses(data.status_user || {});
  setRoles(data.role || {});
  setVAT(data.vat || {});
  setEWT(data.ewt || {});
  setClientStatus(data.status_client || {});
  setTransactionStatus(data.transaction_filter_content || {});
  setProcStatus(data.proc_status || {});
  setProSource(data.proc_source || {});
  seProcMode(data.proc_mode || {});
  setItemType(data.item_type || {});
  setStatusTransaction(data.status_transaction || {});
  setAoStatus(data.ao_status || {});
  setAotlStatus(data.aotl_status || {});
  setVaGoSeValue(data.vaGoSeValue || {});
  setArchiveStatus(data.archive_status || {});
  setForPurchaseStatus(data.for_purchase_status || {});
  setCartStatus(data.cart_status || {});
  setShippingMethod(data.shipping_method || {});
  setPaymentTerms(data.payment_terms || {});
  setVoucherStatus(data.voucher_status || {});
  setVoucherType(data.voucher_type || {});
  setInventoryStatus(data.inventory_status || {});
  // Procurement-only inventory statuses — the same list WITHOUT the
  // Pending JEV stage, which finance closes. AO now uses the full
  // inventory_status (which includes Pending JEV).
  setInventoryStatusAoProc(
    data.inventory_status_proc ||
      Object.fromEntries(
        Object.entries(data.inventory_status || {}).filter(
          ([, label]) => !/pending/i.test(String(label)),
        ),
      ),
  );
  setFinanceStatus(data.finance_status || {});
  setJevTypes(data.jev_types || {});
  setJevStatus(data.jev_status || {});
  setJevStatusPendingClearance(data.jev_status_pending_clearance || {});
  setItemPurchasingStatus(data.item_purchasing_status || {});
  setItemPurchasingStatusFinance(data.item_purchasing_status_finance);
  // The EWT types (the per-line bypass of the default EWT formula).
  setEwtBypassType(data.ewt_bypass_type || {});
  // The purchase price status: A = Active (it counts), P = Pending,
  // C = Cancelled (it does not count).
  setUnitPriceStatus(data.unit_price_status || {});
  // A → Active, P → Pending — printed under each direct-cost row.
  setDirectCostStatus(data.direct_cost_status || {});
  // Report items for the management-only Reports sidebar section.
  setReportItems(data.report_items || {});
  setSalesSubItems(data.sales_sub_items || {});
  setRemovedFromCartStatus(data.removed_from_cart_status || {});
};

export default function useMapping() {
  const [userTypes, setUserTypes] = useState({});
  const [defaultUserType, setDefaultUserType] = useState({});
  const [sex, setSex] = useState({});
  const [statuses, setStatuses] = useState({});
  const [roles, setRoles] = useState({});
  const [vat, setVAT] = useState({});
  const [ewt, setEWT] = useState({});
  const [clientstatus, setClientStatus] = useState({});
  const [transacstatus, setTransactionStatus] = useState({});
  const [proc_status, setProcStatus] = useState({});
  const [procSource, setProSource] = useState({});
  const [procMode, seProcMode] = useState({});
  const [itemType, setItemType] = useState({});
  const [loading, setLoading] = useState(true);
  const [ao_status, setAoStatus] = useState({});
  const [aotl_status, setAotlStatus] = useState({});
  const [statusTransaction, setStatusTransaction] = useState({});
  const [vaGoSeValue, setVaGoSeValue] = useState({});
  const [archiveStatus, setArchiveStatus] = useState({});
  const [forPurchaseStatus, setForPurchaseStatus] = useState({});
  const [cartStatus, setCartStatus] = useState({});
  const [shippingMethod, setShippingMethod] = useState({});
  const [paymentTerms, setPaymentTerms] = useState({});
  const [voucherStatus, setVoucherStatus] = useState({});
  const [voucherType, setVoucherType] = useState({});
  const [inventoryStatus, setInventoryStatus] = useState({});
  const [inventoryStatusAoProc, setInventoryStatusAoProc] = useState({});
  const [financestatus, setFinanceStatus] = useState({});
  const [jev_types, setJevTypes] = useState({});
  const [jev_status, setJevStatus] = useState({});
  const [jev_status_pending_clearance, setJevStatusPendingClearance] = useState(
    {},
  );
  const [itemPurchasingStatus, setItemPurchasingStatus] = useState({});
  const [itemPurchasingStatusFinance, setItemPurchasingStatusFinance] = useState({});
  // The EWT types: A = 0% of TC, B = 1% of TC, C = 2% of TC,
  // D = 1% of TC / 1.12 (VAT net), E = 2% of TC / 1.12 (VAT net).
  const [ewtBypassType, setEwtBypassType] = useState({});

  // The purchase price status — A = Active (the price counts),
  // P = Pending (proposed, does not count yet), C = Cancelled.
  const [unitPriceStatus, setUnitPriceStatus] = useState({});
  // Direct cost status: A = Active (management), P = Pending (everyone else).
  const [directCostStatus, setDirectCostStatus] = useState({});
  // Report item codes/labels (e.g. S → Sales) from config/mappings.php.
  const [reportItems, setReportItems] = useState({});
  // Sub-items under Sales (e.g. T → Top Grossing).
  const [salesSubItems, setSalesSubItems] = useState({});

  const [removedFromCartStatus, setRemovedFromCartStatus] = useState({});

  const setters = {
    setUserTypes,
    setDefaultUserType,
    setSex,
    setStatuses,
    setRoles,
    setVAT,
    setEWT,
    setClientStatus,
    setTransactionStatus,
    setProcStatus,
    setProSource,
    seProcMode,
    setItemType,
    setStatusTransaction,
    setAoStatus,
    setAotlStatus,
    setVaGoSeValue,
    setArchiveStatus,
    setForPurchaseStatus,
    setCartStatus,
    setShippingMethod,
    setPaymentTerms,
    setVoucherStatus,
    setVoucherType,
    setInventoryStatus,
    setInventoryStatusAoProc,
    setFinanceStatus,
    setJevTypes,
    setJevStatus,
    setJevStatusPendingClearance,
    setItemPurchasingStatus,
    setItemPurchasingStatusFinance,
    setEwtBypassType,
    setUnitPriceStatus,
    setDirectCostStatus,
    setReportItems,
    setSalesSubItems,

    setRemovedFromCartStatus,
  };

  const fetchMappings = async () => {
    // ── 1. Try cache first ─────────────────────────────
    const cached = loadMappings();
    if (cached) {
      parseData(cached, setters);
      setLoading(false);

      // Stale-cache migration: Pending Clearance moved out of jev_status
      // into jev_status_pending_clearance. Refresh in background so option
      // lists pick up the Collection-only split without requiring relogin.
      const cachedHasPendingInJevStatus = Object.values(
        cached.jev_status || {},
      ).some(
        (label) =>
          String(label ?? "").trim().toLowerCase() === "pending clearance",
      );
      const cachedHasSplitMap =
        cached.jev_status_pending_clearance &&
        Object.keys(cached.jev_status_pending_clearance).length > 0;
      // A cache saved before direct_cost_status was added has no direct-cost
      // letters at all — refresh it too, or the modal prints no status label.
      const cachedHasDirectCostStatus =
        Object.keys(cached.direct_cost_status || {}).length > 0;
      // A cache saved before report_items / sales_sub_items were added has
      // no report letters — refresh it too, or the Reports nav is empty.
      const cachedHasReportItems =
        Object.keys(cached.report_items || {}).length > 0 &&
        Object.keys(cached.sales_sub_items || {}).length > 0;
      if (
        !(cachedHasPendingInJevStatus && !cachedHasSplitMap) &&
        cachedHasDirectCostStatus &&
        cachedHasReportItems
      ) {
        return; // ← cache is fine, skip API call entirely
      }
      // Fall through to fetch fresh mappings and update state/cache.
    }

    // ── 2. Cache miss (or stale cache) — fetch from API ─────────────────
    try {
      const data = await MappingAPI.getMappings();
      parseData(data, setters);
      saveMappings(data); // ← save for next time
    } catch (error) {
      console.error("Error fetching mappings:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMappings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return {
    userTypes,
    sex,
    statuses,
    roles,
    vat,
    ewt,
    loading,
    clientstatus,
    transacstatus,
    proc_status,
    procMode,
    procSource,
    itemType,
    ao_status,
    aotl_status,
    statusTransaction,
    vaGoSeValue,
    defaultUserType,
    archiveStatus,
    forPurchaseStatus,
    cartStatus,
    paymentTerms,
    shippingMethod,
    voucherStatus,
    voucherType,
    inventoryStatus,
    inventoryStatusAoProc,
    financestatus,
    jev_types,
    jev_status,
    jev_status_pending_clearance,
    itemPurchasingStatus,
    itemPurchasingStatusFinance,
    ewtBypassType,
    unitPriceStatus,
    directCostStatus,
    reportItems,
    salesSubItems,
    removedFromCartStatus,
  };
}