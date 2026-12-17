import { useEffect, useMemo, useState } from "react";
import ReportAPI from "../../../api/endpoints/report.api";
import { fmtPHP } from "../../../utils/formatters/formatter";

/**
 * Logic for the Reports page.
 *
 * The data comes from the backend TOP GROSSING CLIENTS report, which groups
 * the Management dashboard's Collectibles / Collection rows (transactions
 * AND JEV entries) by client + office. ReportView only wires this hook into
 * SalesReportPanel — no fetching or formatting happens in the view.
 */
const EMPTY = { clients: [], summary: {} };

// Decorate a backend section sub-total the same way as a client row so the
// report can swap it in when the Collectibles / Collection filter is picked.
const decorateSection = (s = {}) => {
  const amount = Number(s.amount) || 0;
  const transactionCount = Number(s.transactionCount) || 0;
  const jevCount = Number(s.jevCount) || 0;
  return {
    ...s,
    amount,
    amountLabel: fmtPHP(amount),
    net: Number(s.net) || 0,
    netLabel: fmtPHP(s.net),
    tax: Number(s.tax) || 0,
    ewt: Number(s.ewt) || 0,
    purchasePrice: Number(s.purchasePrice) || 0,
    purchasePriceLabel:
      transactionCount > 0 ? fmtPHP(s.purchasePrice) : "—",
    transactionCount,
    jevCount,
    totalTransactions: transactionCount + jevCount,
  };
};

export default function useReport() {
  const [data, setData] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    ReportAPI.getTopGrossingClients()
      .then((res) => {
        if (!mounted) return;
        setData({
          clients: res?.clients || [],
          summary: res?.summary || {},
        });
        setError(null);
      })
      .catch((err) => {
        if (!mounted) return;
        console.error("Failed to load top grossing clients", err);
        setError(err);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const summary = useMemo(() => {
    const s = data.summary || {};
    const gross = Number(s.gross) || 0;
    const tax = Number(s.tax) || 0;
    const ewt = Number(s.ewt) || 0;
    const totalTaxAndEwt = Number(s.totalTaxAndEwt) || (tax + ewt);
    const purchasePrice = Number(s.purchasePrice) || 0;
    const summaryNetAmount = Number(s.summaryNetAmount) || (gross - totalTaxAndEwt - purchasePrice);

    return {
      ...s,
      grossLabel: fmtPHP(gross),
      netLabel: fmtPHP(s.net),
      taxLabel: fmtPHP(tax),
      ewtLabel: fmtPHP(ewt),
      totalTaxAndEwtLabel: fmtPHP(totalTaxAndEwt),
      purchasePriceLabel: fmtPHP(purchasePrice),
      summaryNetAmountLabel: fmtPHP(summaryNetAmount),
      clients: Number(s.clientCount) || 0,
      transactions: Number(s.transactionCount) || 0,
      jevCount: Number(s.jevCount) || 0,
      totalTransactions: Number(s.totalTransactions) || (Number(s.transactionCount) || 0) + (Number(s.jevCount) || 0),
    };
  }, [data.summary]);

  // Decorate the API rows for presentation: labels and the share bar used
  // by the panel's in-table ranking.
  const rows = useMemo(
    () =>
      (data.clients || []).map((c, idx) => {
        const amount = Number(c.amount) || 0;
        return {
          ...c,
          rank: Number(c.rank) || idx + 1,
          amount,
          amountLabel: fmtPHP(amount),
          netLabel: fmtPHP(c.net),
          net: Number(c.net) || 0,
          purchasePriceLabel:
            Number(c.transactionCount) > 0 ? fmtPHP(c.purchasePrice) : "—",
          collectiblesLabel: fmtPHP(c.collectiblesAmount),
          collectionsLabel: fmtPHP(c.collectionsAmount),
          sections: {
            collectibles: decorateSection(c.sections?.collectibles),
            collections: decorateSection(c.sections?.collections),
          },
          share: summary.gross ? amount / summary.gross : 0,
          barWidth: `${summary.gross ? Math.round((amount / summary.gross) * 100) : 0}%`,
        };
      }),
    [data.clients, summary.gross],
  );

  return { rows, summary, loading, error };
}
