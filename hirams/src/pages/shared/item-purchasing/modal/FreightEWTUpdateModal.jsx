import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@mui/material/styles";
import { Box, Typography } from "@mui/material";
import {
  CheckCircleOutline,
  EditOutlined,
  ErrorOutline,
  SyncOutlined,
} from "@mui/icons-material";
import ModalContainer from "../../../../components/layouts/modal/ModalContainer.jsx";
import FormGrid from "../../../../components/ui/form/FormGrid.jsx";
import EwtTypeField from "../../../../components/ui/form/EwtTypeField.jsx";
import PurchaseOrderAPI from "../../../../api/endpoints/purchase-order.api.js";
import PurchaseOptionAPI from "../../../../api/endpoints/purchase-option.api.js";
import DirectCostAPI from "../../../../api/endpoints/direct-cost.api.js";
import DirectCostOptionAPI from "../../../../api/endpoints/direct-cost-option.api.js";
import { fmtPHP } from "../../../../utils/formatters/formatter.js";
import { ewtOfOption } from "../../../../utils/helpers/calculateEWT.js";
import getThemeColors from "../../../../utils/style/getThemeColors.js";
import useMapping from "../../../../hooks/useMapping.js";

// A stable default, so a missing `options` prop doesn't re-seed on every render.
const NO_OPTIONS = [];

const buildColors = (c) => ({
  primary: c.green.paid,
  primaryDark: c.green.textDark,
  hoverBg: c.green.badgeBg,
  border: c.slate.border,
  textPrimary: c.gray.textPrimary,
  textMuted: c.gray.textSecondary,
  inputBg: c.gray.inputBg,
  error: c.red.text,
});

/**
 * Freight / EWT editor.
 *
 * Two cards, one on top of the other:
 *   - FREIGHT - the charge on top of the goods, saved on the PO itself.
 *   - EWT     - the withholding tax on the PO's lines: the sum of the EWT
 *               they carry, with the EWT field of every line below it.
 *
 * Each card is read-only until its own Edit is pressed: the Edit button
 * swaps that card's value for its fields, and the modal's Save then writes
 * whatever is on screen. Only one card is open at a time, and the footer's
 * Back button is the way out of an edit.
 *
 * Results of a save or sync are shown in the modal's sub-header banner.
 */
export default function FreightEWTUpdateModal({
  open,
  onClose,
  po,
  options = NO_OPTIONS,
  onSuccess,
  maxFreight,
}) {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const base = useMemo(() => getThemeColors(isDark), [isDark]);
  const c = useMemo(() => buildColors(base), [base]);
  const { ewtBypassType } = useMapping();

  // Each card edits on its own.
  const [editingFreight, setEditingFreight] = useState(false);
  const [editingEwt, setEditingEwt] = useState(false);
  const [freight, setFreight] = useState("");
  // nPurchaseItemId -> the EWT on that line (the derived amount).
  const [ewtValues, setEwtValues] = useState({});
  // nPurchaseItemId -> the EWT TYPE of that line ("" = Default, A, B, C).
  const [ewtTypes, setEwtTypes] = useState({});
  const [saving, setSaving] = useState(false);
  // The EWT sync - the line it is running for.
  const [syncingId, setSyncingId] = useState(null);
  const [fetchedMaxFreight, setFetchedMaxFreight] = useState(null);
  // The sub-header banner.
  const [toast, setToast] = useState(null);

  // The views use these local values so they update immediately upon save
  // without waiting for parent props to change.
  const [savedFreight, setSavedFreight] = useState("");
  const [savedEwtValues, setSavedEwtValues] = useState({});
  const [savedTypes, setSavedTypes] = useState({});

  // True once something was saved: the page is refreshed when the modal closes.
  const hasChanges = useRef(false);

  const showToast = useCallback(
    (message, severity = "success") => setToast({ message, severity }),
    [],
  );

  // The banner closes itself after 5 seconds.
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Fetch direct cost limits/remaining for freight if linked to a transaction
  useEffect(() => {
    if (!open || !po) return;
    const fetchMaxFreight = async () => {
      try {
        const firstOpt = options?.[0]?.purchase_option;
        const txId =
          firstOpt?.transaction_item?.nTransactionId ||
          firstOpt?.transaction_item?.nTransactionID ||
          po?.nTransactionId ||
          po?.nTransactionID;
        if (!txId) {
          setFetchedMaxFreight(null);
          return;
        }
        const [costsRes, optionsRes] = await Promise.all([
          DirectCostAPI.getByTransaction(txId),
          DirectCostOptionAPI.getDirectCostOptions(),
        ]);
        const costs =
          costsRes.directCosts || costsRes.data || costsRes || [];
        const opts = optionsRes.data || optionsRes || [];

        const freightOpt = opts.find((o) =>
          (o.strName || o.name || "").toLowerCase().includes("freight"),
        );
        if (!freightOpt) {
          setFetchedMaxFreight(null);
          return;
        }
        const optId = freightOpt.nDirectCostOptionID || freightOpt.id;
        const directCostItem = costs.find(
          (dc) => Number(dc.nDirectCostOptionID) === Number(optId),
        );
        if (!directCostItem) {
          setFetchedMaxFreight(null);
          return;
        }
        setFetchedMaxFreight(Number(directCostItem.dAmount || 0));
      } catch (err) {
        console.error("Failed to fetch max freight:", err);
        setFetchedMaxFreight(null);
        showToast("Failed to load the freight limit.", "error");
      }
    };
    fetchMaxFreight();
  }, [open, po, options, showToast]);

  const effectiveMaxFreight =
    maxFreight != null ? maxFreight : fetchedMaxFreight;

  // The SAVED state — the PO and its lines as the parent holds them.
  // Memoized on the PO and its options — a refetch swaps the identity, so
  // the editor re-seeds, without re-running on every keystroke's render.
  const savedState = useMemo(() => {
    const freight =
      po?.dFreight != null && po?.dFreight !== "" ? String(po.dFreight) : "";
    const ewt = {};
    const types = {};
    (options || []).forEach((opt) => {
      const p = opt?.purchase_option;
      if (!p?.nPurchaseItemId) return;
      // The EWT is derived — the value comes from the helper, not a column.
      ewt[p.nPurchaseItemId] = String(ewtOfOption(p));
      types[p.nPurchaseItemId] = p.cEWTType || "";
    });
    return { freight, ewt, types };
  }, [po, options]);

  // The values always follow the PO (a save refetches it), but the edit
  // states are only reset when the modal is OPENED - a save must not close
  // the editor.
  const wasOpenRef = useRef(false);
  useEffect(() => {
    if (!open) {
      wasOpenRef.current = false;
      return;
    }
    const justOpened = !wasOpenRef.current;
    wasOpenRef.current = true;

    if (justOpened) {
      setEditingFreight(false);
      setEditingEwt(false);
      setToast(null);
      hasChanges.current = false;
    }

    // Don't overwrite active edits, or values saved in this session (the
    // parent's copy is stale until the refresh that runs on close).
    if (!editingFreight && !editingEwt && !hasChanges.current) {
      setFreight(savedState.freight);
      setSavedFreight(savedState.freight);
      setEwtValues(savedState.ewt);
      setSavedEwtValues(savedState.ewt);
      setEwtTypes(savedState.types);
      setSavedTypes(savedState.types);
    }
  }, [open, savedState]);

  // BACK — out of an edit: the screens go back to read-only and the
  // unsaved changes reset to the last saved values.
  const handleBackFromEdit = () => {
    setFreight(savedFreight);
    setEwtValues(savedEwtValues);
    setEwtTypes(savedTypes);
    setSyncingId(null);
    setEditingFreight(false);
    setEditingEwt(false);
  };

  const poId = po?.nPurchaseOrderId;
  const freightValue = Number(editingFreight ? freight : savedFreight) || 0;
  // The EWT lines - the PO's options, in the order they are listed.
  const ewtLines = (options || [])
    .map((opt) => opt?.purchase_option)
    .filter((p) => p?.nPurchaseItemId);
  // The EWT the PO carries - the sum of the EWT on its lines. While the
  // editor is open the previewed amounts win.
  const shownEwtValues = editingEwt ? ewtValues : savedEwtValues;
  const ewtTotal = ewtLines.reduce(
    (sum, p) =>
      sum +
      (shownEwtValues[p.nPurchaseItemId] !== undefined
        ? Number(shownEwtValues[p.nPurchaseItemId]) || 0
        : ewtOfOption(p)),
    0,
  );

  // Closing is blocked while saving. The parent refreshes only after the
  // modal closes, and only if something was saved.
  const handleClose = () => {
    if (saving) return;
    const shouldRefresh = hasChanges.current;
    hasChanges.current = false;
    onClose?.();
    if (shouldRefresh) onSuccess?.();
  };

  const handleSave = async () => {
    if (!poId) return;
    const entity = editingFreight
      ? "Freight"
      : editingEwt
        ? "EWT"
        : "Freight / EWT";
    setSaving(true);
    setToast(null);
    try {
      // Set before the requests: a partly failed save still needs a refresh.
      hasChanges.current = true;

      // The freight lives on the PO itself.
      await PurchaseOrderAPI.updateFreight(poId, {
        dFreight: freight === "" ? null : Number(freight),
      });

      // The EWT lives on the lines - but the amount itself is DERIVED from
      // the line's EWT type, so only the TYPE is written. Only the lines
      // whose type changed are touched.
      await Promise.all(
        ewtLines.map(async (p) => {
          const next = ewtTypes[p.nPurchaseItemId] ?? "";
          // Compare with the last SAVED type, since `p` is not refetched yet.
          const current = savedTypes[p.nPurchaseItemId] ?? "";
          if (next === current) return;
          await PurchaseOptionAPI.updateOption(p.nPurchaseItemId, {
            cEWTType: next === "" ? null : next,
          });
        }),
      );

      // Update the local saved states immediately so the view reflects the
      // new values without waiting for the parent to refetch.
      setSavedFreight(freight);
      setSavedEwtValues(ewtValues);
      setSavedTypes(ewtTypes);

      setEditingFreight(false);
      setEditingEwt(false);

      showToast(`${entity} updated successfully`);
    } catch (err) {
      console.error("Failed to save the freight / EWT:", err);
      showToast(`Failed to save ${entity}.`, "error");
    } finally {
      setSaving(false);
    }
  };

  // Derive one line's EWT amount from the given type.
  const calculateLineEwt = async (p, type, failure, success) => {
    setSyncingId(p.nPurchaseItemId);
    try {
      const res = await PurchaseOptionAPI.calculateEWT({
        nSupplierId: p.nSupplierId,
        quantity: p.nQuantity,
        unitPrice: p.dUnitPrice,
        // 'G' goods (1%) / 'S' service (2%) - the line's own item type.
        cItemType: p.transaction_item?.transaction?.cItemType ?? "G",
        // The line's own EWT type - the bypass wins over the default.
        cEWTType: type || null,
      });
      setEwtValues((prev) => ({
        ...prev,
        [p.nPurchaseItemId]: String(res?.calculatedEWT ?? ""),
      }));
      if (success) showToast(success);
    } catch (err) {
      console.error(failure, err);
      showToast(failure, "error");
    } finally {
      setSyncingId(null);
    }
  };

  // The EWT sync: every line has its own button.
  const handleSyncEwt = (p) => {
    if (!p) return;
    calculateLineEwt(
      p,
      ewtTypes[p.nPurchaseItemId],
      "Failed to sync the EWT.",
      "EWT synced successfully",
    );
  };

  // The type was picked on a line: remember it and re-derive that line's
  // amount with the new formula.
  const handleEwtTypeChange = (p, type) => {
    setEwtTypes((prev) => ({ ...prev, [p.nPurchaseItemId]: type }));
    calculateLineEwt(p, type, "Failed to re-calculate the EWT.");
  };

  // The small button both cards use (Edit, and the EWT sync).
  const actionButton = ({
    label,
    icon,
    onClick,
    disabled = false,
    tone = "primary",
    height = 26,
    title,
  }) => (
    <Box
      component="button"
      onClick={onClick}
      disabled={disabled}
      title={title || label || undefined}
      sx={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 0.4,
        height,
        // An icon-only button is a square.
        width: label ? "auto" : height,
        px: label ? 0.9 : 0,
        borderRadius: "6px",
        cursor: disabled ? "default" : "pointer",
        fontFamily: "inherit",
        fontSize: "0.62rem",
        fontWeight: 700,
        color: tone === "primary" ? c.primaryDark : c.textMuted,
        background: tone === "primary" ? c.hoverBg : "transparent",
        border: `0.5px solid ${c.border}`,
        flexShrink: 0,
        "&:hover": disabled
          ? undefined
          : tone === "primary"
            ? { filter: "brightness(0.97)" }
            : { background: c.hoverBg },
        "&.Mui-disabled": { opacity: 0.45 },
      }}
    >
      {icon}
      {label}
    </Box>
  );

  const BannerIcon = toast?.severity === "error" ? ErrorOutline : CheckCircleOutline;

  return (
    <ModalContainer
      open={open}
      handleClose={handleClose}
      title="Freight / EWT"
      subTitle={po?.strPurchaseOrderNo || ""}
      subHeader={toast?.message || ""}
      showSubHeader={Boolean(toast)}
      onCloseSubHeader={toast ? () => setToast(null) : undefined}
      subHeaderIcon={<BannerIcon sx={{ fontSize: "0.85rem" }} />}
      // Save exists only while a card is being edited.
      onSave={editingFreight || editingEwt ? handleSave : undefined}
      showSave={editingFreight || editingEwt}
      showCancel
      saveLabel="Save"
      // The footer's Cancel/Back is the way out of an edit: while editing it
      // goes back to read-only AND resets the unsaved changes; otherwise it
      // closes the modal.
      onCancel={() => {
        if (saving) return;
        if (editingFreight || editingEwt) {
          handleBackFromEdit();
          return;
        }
        handleClose();
      }}
      cancelLabel={editingFreight || editingEwt ? "Back" : "Cancel"}
      loading={saving}
      disableBackdropClick
      width={620}
    >
      <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
        {/* THE FREIGHT - hidden while the EWT is being edited */}
        {!editingEwt && (
          <Box
            sx={{
              border: `0.5px solid ${c.border}`,
              borderRadius: "10px",
              px: 1.25,
              py: 1,
              display: "flex",
              flexDirection: "column",
              gap: 0,
            }}
          >
            {editingFreight ? (
              /* EDIT - no label here: the field alone. The form grid carries
                 MUI's negative margins, so it needs a padding of its own. */
              <Box
                sx={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 2,
                  width: "100%",
                  px: 1,
                  py: 1,
                }}
              >
                <FormGrid
                  fields={[
                    {
                      name: "dFreight",
                      label:
                        effectiveMaxFreight != null
                          ? `Freight Charge (Max: ${fmtPHP(effectiveMaxFreight)})`
                          : "Freight Charge",
                      type: "peso",
                      xs: 12,
                      placeholder: "0.00",
                      disabled: effectiveMaxFreight == null,
                      sx: {
                        "& .MuiInputBase-root": {
                          backgroundColor: c.inputBg,
                          borderRadius: 2,
                          fontSize: "0.75rem",
                        },
                      },
                    },
                  ]}
                  formData={{ dFreight: freight }}
                  handleChange={(e) => {
                    const val = Number(e.target.value);
                    if (
                      effectiveMaxFreight != null &&
                      val > effectiveMaxFreight
                    ) {
                      setFreight(String(effectiveMaxFreight));
                      showToast(
                        `Freight is limited to ${fmtPHP(effectiveMaxFreight)}.`,
                        "error",
                      );
                    } else {
                      setFreight(e.target.value);
                    }
                  }}
                  errors={{}}
                />
              </Box>
            ) : (
              /* VIEW - the label, the amount under it, and the Edit button */
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <Box
                  sx={{
                    flex: 1,
                    minWidth: 0,
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  <Typography
                    sx={{
                      fontSize: "0.65rem",
                      fontWeight: 700,
                      color: c.textPrimary,
                      textTransform: "uppercase",
                      letterSpacing: "0.07em",
                      lineHeight: 1,
                    }}
                  >
                    Freight
                  </Typography>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 0.5,
                      minHeight: 16,
                      lineHeight: 1.05,
                    }}
                  >
                    <Typography
                      sx={{
                        fontSize: freightValue > 0 ? "1.25rem" : "0.9rem",
                        fontWeight: freightValue > 0 ? 800 : 400,
                        fontStyle: freightValue > 0 ? "normal" : "italic",
                        lineHeight: 1.05,
                        color: freightValue > 0 ? c.primaryDark : c.textMuted,
                      }}
                    >
                      {freightValue > 0 ? fmtPHP(freightValue) : "No Freight"}
                    </Typography>
                  </Box>
                </Box>
                {actionButton({
                  label: "Edit",
                  icon: <EditOutlined sx={{ fontSize: "0.8rem" }} />,
                  onClick: () => {
                    setToast(null);
                    setEditingFreight(true);
                  },
                })}
              </Box>
            )}
          </Box>
        )}

        {/* THE EWT - hidden while the freight is being edited */}
        {!editingFreight && (
          <Box
            sx={{
              border: `0.5px solid ${c.border}`,
              borderRadius: "10px",
              px: 1.25,
              py: 1,
              display: "flex",
              flexDirection: "column",
              gap: 0,
            }}
          >
            {editingEwt ? (
              /* EDIT - the EWT field of every line, each with its own Sync
                 button on the right. */
              <Box sx={{ px: 1, py: 1 }}>
                {ewtLines.length === 0 ? (
                  <Typography
                    sx={{
                      fontSize: "0.72rem",
                      fontStyle: "italic",
                      color: c.textMuted,
                      textAlign: "center",
                      py: 1,
                    }}
                  >
                    This purchase order has no items yet.
                  </Typography>
                ) : (
                  <Box sx={{ display: "flex", flexDirection: "column", gap: 0 }}>
                    {ewtLines.map((p, index) => (
                      <Box
                        key={p.nPurchaseItemId}
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          gap: 1,
                          py: 1,
                          borderBottom:
                            index < ewtLines.length - 1
                              ? `0.5px solid ${c.border}`
                              : "none",
                        }}
                      >
                        <Typography
                          sx={{
                            fontSize: "0.75rem",
                            fontWeight: 700,
                            color: c.textMuted,
                            minWidth: "20px",
                            textAlign: "right",
                            flexShrink: 0,
                          }}
                        >
                          {index + 1}.
                        </Typography>

                        <Typography
                          sx={{
                            flex: 1,
                            fontSize: "0.75rem",
                            fontWeight: 600,
                            color: c.textPrimary,
                            minWidth: 0,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                            px: 1,
                          }}
                        >
                          {[p.strBrand, p.strModel]
                            .filter(Boolean)
                            .join(" \u00b7 ") || "Item"}
                        </Typography>

                        <Box sx={{ width: 170, flexShrink: 0 }}>
                          {/* THE LINE - the field shows the derived amount
                              and lets the user pick the type. */}
                          <EwtTypeField
                            compact
                            label=""
                            value={ewtTypes[p.nPurchaseItemId] ?? ""}
                            amount={
                              ewtValues[p.nPurchaseItemId] === undefined ||
                              ewtValues[p.nPurchaseItemId] === ""
                                ? null
                                : Number(ewtValues[p.nPurchaseItemId])
                            }
                            loading={syncingId === p.nPurchaseItemId}
                            labels={ewtBypassType}
                            onChange={(type) => handleEwtTypeChange(p, type)}
                          />
                        </Box>

                        {/* SYNC EWT - this line only, as tall as the field. */}
                        {actionButton({
                          label: "",
                          icon: <SyncOutlined sx={{ fontSize: "0.9rem" }} />,
                          onClick: () => handleSyncEwt(p),
                          disabled: syncingId === p.nPurchaseItemId,
                          height: 40,
                          title:
                            syncingId === p.nPurchaseItemId
                              ? "Syncing..."
                              : "Sync EWT",
                        })}
                      </Box>
                    ))}
                  </Box>
                )}
              </Box>
            ) : (
              /* VIEW - the label, the EWT total under it, and the Edit button */
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <Box
                  sx={{
                    flex: 1,
                    minWidth: 0,
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  <Typography
                    sx={{
                      fontSize: "0.65rem",
                      fontWeight: 700,
                      color: c.textPrimary,
                      textTransform: "uppercase",
                      letterSpacing: "0.07em",
                      lineHeight: 1,
                    }}
                  >
                    EWT
                  </Typography>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 0.5,
                      minHeight: 16,
                      lineHeight: 1.05,
                    }}
                  >
                    <Typography
                      sx={{
                        fontSize: ewtTotal > 0 ? "1.25rem" : "0.9rem",
                        fontWeight: ewtTotal > 0 ? 800 : 400,
                        fontStyle: ewtTotal > 0 ? "normal" : "italic",
                        lineHeight: 1.05,
                        color: ewtTotal > 0 ? c.primaryDark : c.textMuted,
                      }}
                    >
                      {ewtTotal > 0 ? fmtPHP(ewtTotal) : "No EWT"}
                    </Typography>
                  </Box>
                </Box>
                {actionButton({
                  label: "Edit",
                  icon: <EditOutlined sx={{ fontSize: "0.8rem" }} />,
                  onClick: () => {
                    setToast(null);
                    setEditingEwt(true);
                  },
                })}
              </Box>
            )}
          </Box>
        )}
      </Box>
    </ModalContainer>
  );
}