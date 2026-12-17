import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  Divider,
  Chip,
  IconButton,
  Stack,
  Button,
  useTheme,
} from "@mui/material";
import {
  MonetizationOn,
  AttachMoney,
  AddCircleOutline as AddCircleOutlineIcon,
  Close as CloseIcon,
  DeleteOutline,
  CheckCircleOutline,
} from "@mui/icons-material";
import ModalContainer from "../../../../components/layouts/modal/ModalContainer";
import DirectCostAPI from "../../../../api/endpoints/direct-cost.api.js";
import DirectCostOptionAPI from "../../../../api/endpoints/direct-cost-option.api.js";
import TransacVerificationModalContent from "../../../../components/ui/content/TransacVerificationModalContent.jsx";
import FormGrid from "../../../../components/ui/form/FormGrid.jsx";
import VoucherAPI from "../../../../api/endpoints/voucher.api.js";
import useKeysLabels from "../../../../hooks/useKeysLabels.js";
import {
  UI_MESSAGES as uiMessages,
  VALIDATION_MESSAGES as M,
} from "../../../../constants/form-validation/messages.js";
import getThemeColors from "../../../../utils/style/getThemeColors.js";

const NEW_ID = "new";
const EMPTY_FORM = { nDirectCostOptionID: "", dAmount: "" };

const formatAmount = (value) =>
  (Number(value) || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const getOptionId = (option) => option.nDirectCostOptionID || option.id;

const isFreightCost = (label) => label.toLowerCase().includes("freight");

const extractCosts = (res) => {
  const body = res?.data && !Array.isArray(res.data) ? res.data : res;
  const list = Array.isArray(body)
    ? body
    : body?.directCosts || body?.data || [];
  return { list, ewt: Number(body?.totalEWT) || 0 };
};

const useColors = () => {
  const isDark = useTheme().palette.mode === "dark";
  return useMemo(() => getThemeColors(isDark), [isDark]);
};

const IconBadge = ({ color, children }) => (
  <Box
    sx={{
      bgcolor: color,
      borderRadius: "6px",
      p: 0.6,
      display: "flex",
      flexShrink: 0,
    }}
  >
    {children}
  </Box>
);

const rowSx = {
  display: "flex",
  alignItems: "center",
  gap: { xs: 1, sm: 2 },
  py: 1.2,
  px: { xs: 1, sm: 1.5 },
  borderRadius: 1.5,
  transition: "all 0.2s ease",
};

const Notice = ({ children }) => {
  const c = useColors();
  return (
    <Box
      sx={{
        py: 2,
        textAlign: "center",
        borderRadius: 1.5,
        bgcolor: c.slate.innerBg,
        border: `1px dashed ${c.slate.mutedBorder}`,
      }}
    >
      <Typography sx={{ fontSize: "0.75rem", color: c.gray.textMuted }}>
        {children}
      </Typography>
    </Box>
  );
};

const RowButton = ({ text, tone, color, onClick }) => (
  <Button
    variant="outlined"
    size="small"
    onClick={onClick}
    sx={{
      width: 68,
      minWidth: 0,
      height: 18,
      p: 0,
      fontSize: "0.55rem",
      fontWeight: 700,
      lineHeight: 1,
      color,
      borderColor: tone.border,
      bgcolor: tone.bg,
      "&:hover": { bgcolor: tone.hover, borderColor: tone.borderStrong },
    }}
  >
    {text}
  </Button>
);

const DirectCostRow = ({
  item,
  label,
  isManagement,
  onEdit,
  onDelete,
  onApprove,
  handlePayClick,
  handleVoucherClick,
  transactionFreightPaid,
}) => {
  const c = useColors();
  const hasAmount = Number(item.dAmount) > 0;
  const isPending = item.cStatus === "P";
  const isApproved = item.cStatus === "A";
  const isFreight = isFreightCost(label);
  const hasVoucher = Boolean(item.nVoucherID || item.nVoucherId || item.strVoucherCode);
  const canEdit = isApproved || (isManagement && !isPending && !hasVoucher && !isFreight);

  // Paid amount calculation logic (if status is Closed or if paid amount is present).
  const amount = Number(item.dAmount || 0);

  let paid = 0;
  if (isFreight) {
    paid = transactionFreightPaid;
  } else {
    // Treat as "Paid" if status is Closed ("C"), or if dPaidAmount has a positive value.
    const isPaid = item.cStatus === "C" || Number(item.dPaidAmount || 0) > 0;
    paid = isPaid ? Number(item.dPaidAmount || 0) : 0;
  }

  const remaining = Math.max(0, amount - paid);

  const handleButton = (action) => (e) => {
    e.stopPropagation();
    action(item);
  };
  return (
    <Box
      onClick={canEdit ? () => onEdit(item) : undefined}
      sx={{
        ...rowSx,
        borderRadius: 0,
        cursor: canEdit ? "pointer" : "default",
        "&:hover": canEdit ? { bgcolor: c.blue.hover } : {},
      }}
    >
      <IconBadge color={hasAmount ? c.blue.textStrong : c.slate.mutedColor}>
        <AttachMoney sx={{ color: c.gray.textOnFill, fontSize: "0.9rem" }} />
      </IconBadge>

      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography
          sx={{
            fontSize: "0.78rem",
            fontWeight: 600,
            textTransform: "uppercase",
            color: c.gray.textSecondary,
            lineHeight: 1,
            mb: 0.25,
          }}
        >
          {label}
        </Typography>
        <Typography
          sx={{
            fontSize: "0.85rem",
            fontWeight: 700,
            color: hasAmount ? c.blue.textStrong : c.gray.textMuted,
            lineHeight: 1,
          }}
        >
          ₱ {formatAmount(item.dAmount)}
        </Typography>
      </Box>

      <Box sx={{ flexShrink: 0, textAlign: "right" }}>
        {isFreight && !isPending && (
          <Box sx={{ mb: 0.5, textAlign: "right" }}>
            {paid > 0 && (
              <Box sx={{ mb: 0.5 }}>
                <Typography sx={{ fontSize: "0.5rem", fontWeight: 700, color: c.gray.textMuted, lineHeight: 1, textTransform: 'uppercase' }}>
                  PAID
                </Typography>
                <Typography sx={{ fontSize: "0.85rem", fontWeight: 700, color: c.blue.textStrong, lineHeight: 1.1 }}>
                  ₱ {formatAmount(paid)}
                </Typography>
              </Box>
            )}
            <Typography sx={{ fontSize: "0.5rem", fontWeight: 700, color: c.gray.textMuted, lineHeight: 1, textTransform: 'uppercase' }}>
              REMAINING
            </Typography>
            <Typography sx={{ fontSize: "0.7rem", fontWeight: 700, color: c.red.text, lineHeight: 1.1 }}>
              ₱ {formatAmount(remaining)}
            </Typography>
          </Box>
        )}

        {!isPending && (
          <Stack spacing={0.5} alignItems="flex-end">
            {!isFreight && isManagement && (
              <RowButton
                text={hasVoucher ? "VOUCHER" : "PAY"}
                tone={c.blue}
                color={c.blue.textStrong}
                onClick={handleButton(hasVoucher ? handleVoucherClick : handlePayClick)}
              />
            )}

            {!isFreight && !isManagement && hasVoucher && (
              <Chip
                label="PAID"
                size="small"
                sx={{
                  fontSize: "0.65rem",
                  fontWeight: 700,
                  bgcolor: c.blue.bg,
                  color: c.blue.textStrong,
                  border: `1px solid ${c.blue.border}`,
                }}
              />
            )}

            {(!hasVoucher && !(isFreight && paid > 0)) && (
              <RowButton
                text="DELETE"
                tone={c.red}
                color={c.red.text}
                onClick={handleButton(onDelete)}
              />
            )}
          </Stack>
        )}

        {isManagement && isPending && (
          <Stack spacing={0.5}>
            <RowButton
              text="APPROVE"
              tone={c.blue}
              color={c.blue.textStrong}
              onClick={handleButton(onApprove)}
            />
            <RowButton
              text="DECLINE"
              tone={c.red}
              color={c.red.text}
              onClick={handleButton(onDelete)}
            />
          </Stack>
        )}

        {!isManagement && isPending && (
          <Chip
            label="FOR APPROVAL"
            size="small"
            sx={{
              fontSize: "0.65rem",
              fontWeight: 700,
              bgcolor: c.amber.bg,
              color: c.amber.textStrong,
              border: `1px solid ${c.amber.border}`,
            }}
          />
        )}
      </Box>
    </Box>
  );
};

const AddCostRow = ({ onClick }) => {
  const c = useColors();
  return (
    <Box
      onClick={onClick}
      sx={{
        ...rowSx,
        bgcolor: c.slate.innerBg,
        border: `2px dashed ${c.blue.border}`,
        color: c.blue.border,
        cursor: "pointer",
        "&:hover": {
          bgcolor: c.blue.bg,
          borderColor: c.blue.textStrong,
          color: c.blue.textStrong,
        },
      }}
    >
      <IconBadge color={c.blue.bg}>
        <AddCircleOutlineIcon sx={{ fontSize: "0.9rem" }} />
      </IconBadge>
      <Typography sx={{ fontSize: "0.78rem", fontWeight: 500 }}>
        Add Direct Cost
      </Typography>
    </Box>
  );
};

const EditFormRow = ({ onCancel, saving, ...formProps }) => {
  const c = useColors();
  return (
    <Box
      sx={{
        ...rowSx,
        alignItems: "flex-start",
        bgcolor: c.amber.warnBg,
        border: `1.5px solid ${c.amber.warnBorder}`,
        boxShadow: `0 2px 8px ${c.shadow.dropdown}`,
      }}
    >
      <IconBadge color={c.amber.textStrong}>
        <AttachMoney sx={{ color: c.gray.textOnFill, fontSize: "0.9rem" }} />
      </IconBadge>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <FormGrid {...formProps} autoFocus={false} />
      </Box>
      <IconButton
        size="small"
        onClick={onCancel}
        disabled={saving}
        sx={{
          width: 24,
          height: 24,
          bgcolor: c.gray.inputBg,
          border: `1px solid ${c.slate.border}`,
          "&:hover": { bgcolor: c.red.bg, borderColor: c.red.borderStrong },
        }}
      >
        <CloseIcon sx={{ fontSize: "0.75rem", color: c.red.text }} />
      </IconButton>
    </Box>
  );
};

function DirectCostModal({
  open,
  onClose,
  transaction,
  isManagement = true,
}) {
  const navigate = useNavigate();
  const c = useColors();
  const {
    voucherActiveKey,
    voucherClosedKey,
    voucherPaidKey,
  } = useKeysLabels();
  const transactionId = transaction?.nTransactionId || transaction?.nTransactionID;

  const [options, setOptions] = useState([]);
  const [costs, setCosts] = useState([]);
  const [vouchers, setVouchers] = useState([]);
  const [totalEWT, setTotalEWT] = useState(0);
  const [fetching, setFetching] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [deleteItem, setDeleteItem] = useState(null);
  const [deleteLetter, setDeleteLetter] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [toast, setToast] = useState(null);

  const saving = Boolean(loadingMessage);
  const isLoading = fetching || saving;
  const isEditing = editingId !== null;
  const isDeleting = deleteItem !== null;

  const showToast = useCallback(
    (message, severity = "success") => setToast({ message, severity }),
    [],
  );

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  const optionLabels = useMemo(
    () => new Map(options.map((o) => [getOptionId(o), o.strName || o.name])),
    [options],
  );
  const getLabel = (id) => optionLabels.get(id) || "Direct Cost";
  const isEWT = (id) => getLabel(id).toLowerCase() === "ewt";

  const availableOptions = useMemo(() => {
    const usedIds = new Set(
      costs
        .filter((item) => item.nDirectCostID !== editingId)
        .map((item) => item.nDirectCostOptionID),
    );
    return options.filter((o) => !usedIds.has(getOptionId(o)));
  }, [options, costs, editingId]);

  const total = useMemo(
    () => costs.reduce((sum, item) => sum + (Number(item.dAmount) || 0), 0),
    [costs],
  );

  const transactionFreightPaid = useMemo(() => {
    if (!transactionId || vouchers.length === 0) return 0;

    const closed = String(voucherClosedKey || "C");
    const paid = String(voucherPaidKey || "P");

    let totalFreight = 0;
    
    // Optimized: Only filter to relevant vouchers first
    const relevantVouchers = vouchers.filter(v => {
      const vStatus = String(v.cStatus || "").trim();
      return vStatus === closed || vStatus === paid;
    });

    relevantVouchers.forEach((v) => {
      (v.voucher_suppliers || []).forEach((vs) => {
        const po = vs.purchase_order;
        if (!po) return;

        // Check if PO belongs to this transaction
        const poTxId = Number(po.nTransactionId || po.nTransactionID);
        
        let belongsToTx = poTxId === Number(transactionId);
        
        if (!belongsToTx) {
          // Check deep in options if not found at root
          const poOptions = po.purchase_order_options || [];
          belongsToTx = poOptions.some((opt) => {
            const txItem = opt.purchase_option?.transaction_item;
            const txId = txItem?.nTransactionId || txItem?.nTransactionID;
            return Number(txId) === Number(transactionId);
          });
        }

        if (belongsToTx) {
          totalFreight += Number(po.dFreight || 0);
        }
      });
    });

    return totalFreight;
  }, [
    vouchers,
    transactionId,
    voucherClosedKey,
    voucherPaidKey,
  ]);

  const loadCosts = useCallback(async () => {
    const res = await DirectCostAPI.getByTransaction(
      transactionId,
      "&withEWT=1",
    );
    const { list, ewt } = extractCosts(res);
    setCosts(list);
    setTotalEWT(ewt);
  }, [transactionId]);

  const resetForm = () => {
    setEditingId(null);
    setFormData(EMPTY_FORM);
    setErrors({});
  };

  const resetDelete = () => {
    setDeleteItem(null);
    setDeleteLetter("");
    setDeleteError("");
  };

  useEffect(() => {
    if (!open || !transactionId) return;
    resetForm();
    resetDelete();
    setToast(null);
    setCosts([]);
    setTotalEWT(0);
    setFetching(true);

    Promise.all([
      loadCosts(),
      DirectCostOptionAPI.getDirectCostOptions(),
      VoucherAPI.getVouchers(),
    ])
      .then(([, res, vRes]) => {
        setOptions(res?.data || res || []);
        const vouchersData = Array.isArray(vRes) ? vRes : vRes.data || [];
        setVouchers(vouchersData);
      })
      .catch((err) => {
        console.error("Error fetching direct costs:", err);
        showToast("Failed to load direct costs.", "error");
      })
      .finally(() => setFetching(false));
  }, [open, transactionId, loadCosts, showToast]);

  // Shared flow for save, delete and approve.
  const runAction = async ({ progress, action, success, failure }) => {
    if (saving) return;
    setLoadingMessage(progress);
    try {
      await action();
    } catch (err) {
      console.error(failure, err);
      showToast(failure, "error");
      setLoadingMessage("");
      return;
    }
    resetForm();
    resetDelete();
    try {
      await loadCosts();
      showToast(success);
    } catch (err) {
      console.error("Error refreshing direct costs:", err);
      showToast(
        `${success}. Reopen this window to refresh the list.`,
        "warning",
      );
    } finally {
      setLoadingMessage("");
    }
  };

  const handleChange = ({ target: { name, value } }) => {
    if (name === "nDirectCostOptionID") {
      // EWT is pre-filled with the transaction's total; other types start blank.
      const dAmount = isEWT(value) && totalEWT > 0 ? totalEWT.toFixed(2) : "";
      setFormData({ nDirectCostOptionID: value, dAmount });
      setErrors({});
      return;
    }
    const clean = name === "dAmount" ? value.replace(/[^0-9.]/g, "") : value;
    setFormData((prev) => ({ ...prev, [name]: clean }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleSave = () => {
    const errs = {};
    if (!formData.nDirectCostOptionID)
      errs.nDirectCostOptionID = M.PAGE.required;
    
    const amount = Number(formData.dAmount);
    if (!(amount > 0)) {
      errs.dAmount = M.PAGE.invalidAmount;
    } else if (isFreightCost(getLabel(formData.nDirectCostOptionID)) && amount < transactionFreightPaid) {
      errs.dAmount = `Amount cannot be less than the paid freight (₱ ${formatAmount(transactionFreightPaid)})`;
    }

    setErrors(errs);
    if (Object.keys(errs).length) return;

    const isNew = editingId === NEW_ID;
    const entity = getLabel(formData.nDirectCostOptionID);
    const { common } = uiMessages;
    const payload = {
      nTransactionID: transactionId,
      nDirectCostOptionID: formData.nDirectCostOptionID,
      dAmount: Number(formData.dAmount),
    };

    runAction({
      progress: `${isNew ? common.adding : common.updating}${entity}${common.ellipsis}`,
      action: () =>
        isNew
          ? DirectCostAPI.createDirectCost(payload)
          : DirectCostAPI.updateDirectCost(editingId, payload),
      success: `${entity}${isNew ? common.addedSuccessfully : common.updatedSuccessfully}`,
      failure: M.TOAST.saveDirectCostFailed,
    });
  };

  const confirmDelete = () => {
    if (!deleteItem) return;
    const entity = getLabel(deleteItem.nDirectCostOptionID);
    if (deleteLetter.toUpperCase() !== entity[0].toUpperCase()) {
      setDeleteError(uiMessages.common.errorReqChar);
      return;
    }
    runAction({
      progress: `${uiMessages.common.deleting}${entity}${uiMessages.common.ellipsis}`,
      action: () => DirectCostAPI.deleteDirectCost(deleteItem.nDirectCostID),
      success: `${entity}${uiMessages.common.deletedSuccessfully}`,
      failure: M.TOAST.deleteDirectCostFailed,
    });
  };

  const handleApprove = (item) => {
    const entity = getLabel(item.nDirectCostOptionID);
    runAction({
      progress: `Approving ${entity}...`,
      action: () => DirectCostAPI.approveDirectCost(item.nDirectCostID),
      success: `${entity} approved successfully`,
      failure: `Failed to approve ${entity}.`,
    });
  };

  const startAdd = () => {
    resetForm();
    setEditingId(NEW_ID);
  };

  const startEdit = (item) => {
    setEditingId(item.nDirectCostID);
    setFormData({
      nDirectCostOptionID: item.nDirectCostOptionID,
      dAmount: String(item.dAmount || ""),
    });
    setErrors({});
  };

  const startDelete = (item) => {
    resetForm();
    resetDelete();
    setDeleteItem(item);
  };

  const handlePayClick = (item) => {
    navigate("/voucher", {
      state: {
        openCreateVoucher: true,
        companyId: transaction?.company?.nCompanyId || transaction?.company?.nCompanyID || transaction?.nCompanyId || transaction?.nCompanyID,
        particular: getLabel(item.nDirectCostOptionID),
        amount: item.dAmount,
        uom: "txn",
        directCostId: item.nDirectCostID,
      },
    });
  };

  const handleVoucherClick = (item) => {
    navigate(`/voucher-update?id=${item.nVoucherID || item.nVoucherId}`);
  };

  const handleClose = () => {
    resetForm();
    resetDelete();
    onClose();
  };

  const handleBack = () => {
    if (isDeleting) resetDelete();
    else if (isEditing) resetForm();
    else handleClose();
  };

  if (!open) return null;

  const formProps = {
    formData,
    errors,
    handleChange,
    fields: [
      {
        name: "nDirectCostOptionID",
        label: "Cost Type",
        type: "select",
        xs: 12,
        options: availableOptions.map((o) => ({
          value: getOptionId(o),
          label: o.strName || o.name || `Option ${getOptionId(o)}`,
        })),
      },
      {
        name: "dAmount",
        label: "Amount (₱)",
        type: "text",
        xs: 12,
        placeholder: isEWT(formData.nDirectCostOptionID)
          ? formatAmount(totalEWT)
          : "0.00",
        numberOnly: false,
      },
    ],
  };
  const deleteLabel = isDeleting
    ? getLabel(deleteItem.nDirectCostOptionID)
    : "";

  return (
    <ModalContainer
      open={open}
      handleClose={handleClose}
      title={isDeleting ? "Delete Direct Cost" : "Direct Costs"}
      subTitle={[transaction?.strCode, deleteLabel].filter(Boolean).join(" / ")}
      subHeader={toast?.message || ""}
      showSubHeader={Boolean(toast)}
      onCloseSubHeader={toast ? () => setToast(null) : undefined}
      subHeaderIcon={<CheckCircleOutline sx={{ fontSize: "0.85rem" }} />}
      onSave={isDeleting ? confirmDelete : isEditing ? handleSave : undefined}
      loading={isLoading}
      customMessage={loadingMessage}
      disabled={isLoading}
      showSave={isDeleting || isEditing}
      saveLabel={isDeleting ? "Confirm" : "Save"}
      showCancel
      cancelLabel={isEditing || isDeleting ? "Back" : "Cancel"}
      onCancel={handleBack}
    >
      {isDeleting ? (
        <TransacVerificationModalContent
          entityName={deleteLabel}
          verificationInput={deleteLetter}
          setVerificationInput={setDeleteLetter}
          verificationError={deleteError}
          onBack={resetDelete}
          onConfirm={confirmDelete}
          actionWord="Delete"
          confirmButtonColor="error"
          showToast={showToast}
        />
      ) : isEditing ? (
        <Box sx={{ px: { xs: 1, sm: 2 }, py: 1 }}>
          <EditFormRow {...formProps} onCancel={resetForm} saving={saving} />
        </Box>
      ) : (
        <Box sx={{ px: { xs: 1, sm: 2 }, py: 1 }}>
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              mb: 2,
              pb: 1,
              borderBottom: `2px solid ${c.amber.warnBorder}`,
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <IconBadge color={c.amber.textStrong}>
                <MonetizationOn
                  sx={{ color: c.gray.textOnFill, fontSize: "1rem" }}
                />
              </IconBadge>
              <Typography
                sx={{
                  fontWeight: 700,
                  fontSize: { xs: "0.75rem", sm: "0.85rem" },
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                  color: c.amber.warnText,
                }}
              >
                Direct Cost Items
              </Typography>
            </Box>
            <Chip
              size="small"
              label={`${costs.length} item${costs.length !== 1 ? "s" : ""}`}
              sx={{
                fontSize: "0.7rem",
                fontWeight: 600,
                bgcolor: costs.length ? c.amber.bg : c.slate.mutedBg,
                color: costs.length ? c.amber.textStrong : c.slate.mutedColor,
              }}
            />
          </Box>

          <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
            {costs.length > 0 && (
              <Stack
                divider={<Divider />}
                sx={{
                  border: `1px solid ${c.slate.border}`,
                  borderRadius: 1.5,
                  bgcolor: c.slate.innerBg,
                  overflow: "hidden",
                }}
              >
                {costs.map((item) => (
                  <DirectCostRow
                    key={item.nDirectCostID}
                    item={item}
                    label={getLabel(item.nDirectCostOptionID)}
                    isManagement={isManagement}
                    onEdit={startEdit}
                    onDelete={startDelete}
                    onApprove={handleApprove}
                    handlePayClick={handlePayClick}
                    handleVoucherClick={handleVoucherClick}
                    transactionFreightPaid={transactionFreightPaid}
                  />
                ))}
              </Stack>
            )}

            {!fetching && !costs.length && (
              <Notice>No direct costs recorded for this transaction.</Notice>
            )}
            {availableOptions.length > 0 && <AddCostRow onClick={startAdd} />}
            {options.length > 0 && !availableOptions.length && (
              <Notice>All cost types have been added.</Notice>
            )}
          </Box>

          {costs.length > 0 && (
            <>
              <Divider sx={{ my: 2 }} />
              <Box
                sx={{
                  ...rowSx,
                  justifyContent: "space-between",
                  bgcolor: c.amber.warnBg,
                  border: `1px solid ${c.amber.warnBorder}`,
                  borderLeft: `4px solid ${c.amber.textStrong}`,
                  color: c.amber.warnText,
                }}
              >
                <Typography
                  sx={{
                    fontSize: "0.8rem",
                    fontWeight: 700,
                    textTransform: "uppercase",
                  }}
                >
                  Total Direct Cost
                </Typography>
                <Typography sx={{ fontSize: "0.9rem", fontWeight: 700 }}>
                  ₱ {formatAmount(total)}
                </Typography>
              </Box>
            </>
          )}
        </Box>
      )}
    </ModalContainer>
  );
}

export default DirectCostModal;