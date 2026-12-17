import React, { useMemo, useState } from "react";
import { useTheme } from "@mui/material/styles";
import CustomTable from "../../../../components/ui/form/Table";
import {
  Box,
  Paper,
  Typography,
  CircularProgress,
} from "@mui/material";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import PeopleIcon from "@mui/icons-material/People";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import ShowChartIcon from "@mui/icons-material/ShowChart";
import ShoppingCartOutlined from "@mui/icons-material/ShoppingCartOutlined";
import ReceiptLongOutlined from "@mui/icons-material/ReceiptLongOutlined";
import getThemeColors from "../../../../utils/style/getThemeColors";
import { fmtQty, fmtPHP } from "../../../../utils/formatters/formatter";

// Page header text is owned by the panel — ReportView imports these.
export const REPORT_TITLE = "Sales Report";
export const REPORT_SUBTITLE = "Top Grossing";

/**
 * STATIC view of the Sales report (Top Grossing by client).
 * Purely presentational: all data/formatting comes from useReport().
 */
const useColors = (c) => ({
  surface: c.slate.itemHeaderBg,
  surfaceAlt: c.slate.innerBg,
  border: c.slate.border,
  rowHover: c.slate.hover,
  text: c.gray.textPrimary,
  textSecondary: c.gray.textSecondary,
  textMuted: c.gray.textMuted,
  blueBg: c.blue.bg,
  blueText: c.blue.textStrong,
  greenBg: c.green.bg,
  greenText: c.green.textStrong,
  amberBg: c.amber.bg,
  amberText: c.amber.textStrong,
  orangeBg: c.orange.bg,
  orangeText: c.orange.textStrong,
});

function ProcessingIcon(props) {
  return (
    <Box
      component="svg"
      viewBox="0 0 24 24"
      {...props}
      sx={{
        width: "1em",
        height: "1em",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 2,
        strokeLinecap: "round",
        strokeLinejoin: "round",
        ...props.sx,
      }}
    >
      <path d="M21 12a9 9 0 1 1-3.16-6.84" strokeDasharray="3 3" />
      <path d="M21 3v6h-6" />
      <polyline points="12 7 12 12 15 14" />
    </Box>
  );
}

function TaxIcon(props) {
  return (
    <Box
      component="svg"
      viewBox="0 0 24 24"
      {...props}
      sx={{
        width: "1em",
        height: "1em",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 2,
        strokeLinecap: "round",
        strokeLinejoin: "round",
        ...props.sx,
      }}
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6" />
      <path d="M9 13h6" />
      <path d="M9 17h6" />
      <path d="M8 10h4" />
      <rect x="7" y="12" width="10" height="6" rx="1" fill="currentColor" stroke="none" />
      <text x="12" y="16.5" fontSize="5" fontWeight="bold" fill="white" textAnchor="middle" stroke="none">TAX</text>
    </Box>
  );
}

function StatCard({ icon, label, value, bg, color, tooltip }) {
  return (
    <Paper
      elevation={0}
      sx={{
        flex: 1,
        minWidth: 130,
        p: 1.1,
        borderRadius: 1.5,
        border: `1px solid ${bg}`,
        backgroundColor: bg,
        display: "flex",
        flexDirection: "column",
        gap: 0.4,
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 0.6 }}>
        {React.cloneElement(icon, { sx: { fontSize: 14, color } })}
        <Typography sx={{ fontSize: "0.62rem", fontWeight: 600, color, lineHeight: 1.05 }}>
          {label}
        </Typography>
      </Box>
      <Typography sx={{ fontSize: "1rem", fontWeight: 700, color, lineHeight: 1.05 }} title={tooltip}>
        {value}
      </Typography>
    </Paper>
  );
}



export default function SalesReportPanel({
  rows = [],
  summary = {},
  loading = false,
}) {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const base = useMemo(() => getThemeColors(isDark), [isDark]);
  const colors = useMemo(() => useColors(base), [base]);

  // Header filter: ALL / COLLECTIBLES / COLLECTION.
  const [amountFilter, setAmountFilter] = useState("ALL");
  const filteredRows = useMemo(() => {
    if (amountFilter === "COLLECTIBLES")
      return rows.filter((row) => Number(row.collectiblesAmount) > 0);
    if (amountFilter === "COLLECTION")
      return rows.filter((row) => Number(row.collectionsAmount) > 0);
    return rows;
  }, [rows, amountFilter]);

  // When a section is picked, swap in that section's figures: COLLECTIBLES
  // shows the transactions/JEVs not yet collected, COLLECTION shows the ones
  // already collected. ALL keeps the client's combined totals.
  const viewRows = useMemo(() => {
    const sectionKey =
      amountFilter === "ALL" ? null : amountFilter.toLowerCase();
    if (!sectionKey) return filteredRows;
    return filteredRows.map((row) => ({
      ...row,
      ...(row.sections?.[sectionKey] ?? {}),
    }));
  }, [filteredRows, amountFilter]);

  // Card totals follow the filter — they read the same rows the table shows,
  // so ALL / COLLECTIBLES / COLLECTION always agree with the visible list.
  const cardTotals = useMemo(() => {
    const sum = (key) =>
      viewRows.reduce((total, row) => total + (Number(row[key]) || 0), 0);
    const gross = sum("amount");
    const tax = sum("tax");
    const ewt = sum("ewt");
    const purchasePrice = sum("purchasePrice");
    return {
      grossLabel: fmtPHP(gross),
      taxLabel: fmtPHP(tax),
      ewtLabel: fmtPHP(ewt),
      purchasePriceLabel: fmtPHP(purchasePrice),
      summaryNetAmountLabel: fmtPHP(gross - (tax + ewt) - purchasePrice),
    };
  }, [viewRows]);

  const { topClient = "" } = summary;

  const headerCardSx = {
    borderRadius: 2,
    border: `1px solid ${colors.border}`,
    backgroundColor: colors.surface,
    p: 2,
    mb: 0,
  };

  const columns = useMemo(() => [
    {
      label: "Client",
      key: "client",
      xs: 4,
      render: (val, row) => (
        <Box sx={{ py: 0.2 }}>
          <Typography sx={{ fontSize: "0.75rem", fontWeight: 600, color: colors.text, lineHeight: 1.05 }}>
            {row.label || row.client}
          </Typography>
          <Typography
            sx={{
              fontSize: "0.65rem",
              fontWeight: 400,
              color: colors.textMuted,
              lineHeight: 1.05,
              mt: 0.05,
            }}
          >
            {fmtQty(Number(row.transactionCount || 0) + Number(row.jevCount || 0))}{" "}
            {(Number(row.transactionCount || 0) + Number(row.jevCount || 0)) === 1
              ? "Transaction"
              : "Transactions"}
          </Typography>
        </Box>
      ),
    },
    {
      label:
        amountFilter === "COLLECTIBLES"
          ? "Collectibles"
          : amountFilter === "COLLECTION"
            ? "Collection"
            : "Collected",
      key: "amountLabel",
      xs: 2.5,
      align: "right",
      render: (_val, row) => {
        // ALL shows collected (main) with the uncollected balance under it.
        // A section filter shows just that section's records.
        const main =
          amountFilter === "COLLECTIBLES"
            ? row.sections?.collectibles?.amountLabel
            : amountFilter === "COLLECTION"
              ? row.sections?.collections?.amountLabel
              : row.collectionsLabel;
        const pending =
          amountFilter === "ALL" && Number(row.collectiblesAmount) > 0
            ? row.collectiblesLabel
            : null;
        return (
          <Box sx={{ textAlign: "right", py: 0.2 }}>
            <Typography sx={{ fontSize: "0.75rem", fontWeight: 700, color: colors.greenText, lineHeight: 1.05 }}>
              {main}
            </Typography>
            {pending && (
              <Typography
                component="div"
                sx={{
                  fontSize: "0.65rem",
                  fontWeight: 400,
                  color: colors.textMuted,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "flex-end",
                  gap: 0.5,
                  lineHeight: 1.05,
                  mt: 0.05,
                }}
              >
                <ProcessingIcon sx={{ fontSize: "0.55rem" }} />
                {pending}
              </Typography>
            )}
          </Box>
        );
      },
    },
    {
      label: "Total Amount",
      key: "amountLabel",
      xs: 2.5,
      align: "right",
      render: (val, row) => (
        <Box sx={{ textAlign: "right", py: 0.2 }}>
          <Typography sx={{ fontSize: "0.75rem", fontWeight: 700, color: colors.text, lineHeight: 1.05 }}>
            {val}
          </Typography>
          <Typography
            component="div"
            sx={{
              fontSize: "0.65rem",
              fontWeight: 400,
              color: colors.textMuted,
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-end",
              gap: 1,
              flexWrap: "wrap",
              lineHeight: 1.05,
              mt: 0.05,
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.3 }}>
              <TaxIcon sx={{ fontSize: "0.7rem" }} />
              {fmtPHP(Number(row.tax) + Number(row.ewt))}
            </Box>
          </Typography>
        </Box>
      ),
    },
    {
      label: "Net Amount",
      key: "netLabel",
      xs: 2.5,
      align: "right",
      render: (val, row) => (
        <Box sx={{ textAlign: "right", py: 0.2 }}>
          <Typography
            sx={{
              fontSize: "0.75rem",
              fontWeight: 600,
              color: colors.textSecondary,
              textAlign: "right",
              lineHeight: 1.05,
            }}
          >
            {val}
          </Typography>
          {/* Purchases total sits under the net amount, not the total amount. */}
          {Number(row.purchasePrice) > 0 && (
            <Typography
              component="div"
              sx={{
                fontSize: "0.65rem",
                fontWeight: 400,
                color: colors.textMuted,
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-end",
                gap: 0.5,
                lineHeight: 1.05,
                mt: 0.05,
              }}
            >
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.3 }}>
                <ShoppingCartOutlined sx={{ fontSize: "0.7rem" }} />
                {row.purchasePriceLabel}
              </Box>
            </Typography>
          )}
        </Box>
      ),
    },
  ], [colors, amountFilter]);

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
      {/* Header */}
      <Paper elevation={0} sx={headerCardSx}>
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 0,
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
            <ReceiptLongIcon sx={{ color: colors.blueText, fontSize: 26 }} />
            <Box>
              <Typography sx={{ fontSize: "0.95rem", fontWeight: 600, color: colors.text, lineHeight: 1.1, textTransform: "uppercase" }}>
                {REPORT_TITLE}
              </Typography>
              <Typography sx={{ fontSize: "0.72rem", color: colors.textSecondary, lineHeight: 1, mt: -0.2 }}>
                Highest grossing: <strong>{topClient || "—"}</strong>
              </Typography>
            </Box>
          </Box>
          {/* Filter selector — replaces the old Top Grossing badge. */}
          <Box
            sx={{
              display: "inline-flex",
              border: `1px solid ${colors.border}`,
              borderRadius: 1,
              overflow: "hidden",
              flexShrink: 0,
            }}
          >
            {["ALL", "COLLECTIBLES", "COLLECTION"].map((option, idx) => {
              const active = amountFilter === option;
              return (
                <Box
                  key={option}
                  component="button"
                  onClick={() => setAmountFilter(option)}
                  sx={{
                    px: 1.1,
                    py: 0.45,
                    border: "none",
                    borderRight:
                      idx < 2 ? `1px solid ${colors.border}` : "none",
                    background: active ? colors.blueBg : "transparent",
                    color: active ? colors.blueText : colors.textSecondary,
                    fontFamily: "inherit",
                    fontSize: "0.6rem",
                    fontWeight: 700,
                    letterSpacing: "0.04em",
                    lineHeight: 1,
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                    "&:hover": { background: colors.blueBg },
                  }}
                >
                  {option}
                </Box>
              );
            })}
          </Box>
        </Box>

        {/* Financial cards — shown inside this card, below the header row. */}
        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", mt: 1.25 }}>
          <StatCard
            icon={<ShowChartIcon />}
            label="Total Amount"
            value={cardTotals.grossLabel}
            bg={colors.blueBg}
            color={colors.blueText}
          />
          <StatCard
            icon={<ShowChartIcon />}
            label="Tax"
            value={cardTotals.taxLabel}
            bg={colors.orangeBg}
            color={colors.orangeText}
            tooltip={`TAX: ${cardTotals.taxLabel}  |  EWT: ${cardTotals.ewtLabel}`}
          />
          <StatCard
            icon={<ShoppingCartIcon />}
            label="Total Purchase"
            value={cardTotals.purchasePriceLabel}
            bg={colors.amberBg}
            color={colors.amberText}
          />
          <StatCard
            icon={<AccountBalanceIcon />}
            label="NET Amount"
            value={cardTotals.summaryNetAmountLabel}
            bg={colors.greenBg}
            color={colors.greenText}
          />
        </Box>

        {false && topClient && (
          <Typography sx={{ fontSize: "0.72rem", color: colors.textMuted, mt: 1 }}>
            Highest grossing: <strong>{topClient}</strong>
          </Typography>
        )}
      </Paper>

      {/* Top Grossing Clients table */}
      <Box
        sx={{
          borderRadius: 2,
          border: `1px solid ${colors.border}`,
          backgroundColor: colors.surface,
          overflow: "hidden",
          p: 0,
        }}
      >
        <CustomTable
          loading={loading}
          columns={columns}
          rows={viewRows}
          getRowId={(row) => `${row.client}-${row.office}`}
          showPagination={false}
          maxHeight="none"
          rowSx={() => ({ lineHeight: 1.05, py: 0.4 })}
        />
      </Box>
    </Box>
  );
}
