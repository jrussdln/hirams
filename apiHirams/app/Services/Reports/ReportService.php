<?php

namespace App\Services\Reports;

use App\Models\PurchaseOptions;
use Illuminate\Support\Facades\DB;

/**
 * Read-only aggregations for the management Reports pages.
 *
 * The "Top Grossing Client" report deliberately reuses the SAME rows the
 * Management dashboard prints in its Collectibles / Collection card — see
 * DashboardService::collectiblesCollection(). Those rows already carry the
 * client nickname, the transaction's office nickname and the collected
 * amount, and they include hand-added JEV entries as well as transactions.
 * That keeps the report and the dashboard from disagreeing on who owes what.
 */
class ReportService
{
    public function __construct(private readonly DashboardService $dashboardService)
    {
    }

    /**
     * Top grossing clients, grouped by CLIENT + OFFICE.
     *
     * A client is one record in tblclients, but the SAME client can appear on
     * several transactions carrying different office nicknames — e.g.
     * "PGOM (PPESO)" and "PGOM (OMPH)". The office is stored on the
     * transaction (strOfficeNickName), not on the client, so each office gets
     * its OWN summed entry. A client with no office ("LGU VICTORIA") is one
     * entry on its own.
     *
     * @return array{
     *     clients: array<int, array<string, mixed>>,
     *     summary: array<string, mixed>,
     * }
     */
    public function topGrossingClients(): array
    {
        $data = $this->dashboardService->collectiblesCollection();

        // Tag the source section before merging, and de-duplicate by identity:
        // a Pending Clearance JEV is appended to BOTH dashboard lists, and it
        // must only be counted once in the report.
        $tagged = [];
        foreach ([
            'collectibles' => $data['collectibles'] ?? [],
            'collections'  => $data['collections'] ?? [],
        ] as $section => $rows) {
            foreach ($rows as $row) {
                $isJev = !empty($row['isJev']);
                $identity = ($isJev ? 'jev-' : 'txn-') . (string) ($row['id'] ?? '');
                if ($identity === 'jev-' || $identity === 'txn-') {
                    continue;
                }
                // First occurrence wins (a row shared by both sections is
                // counted where it first appeared — Collectibles).
                if (isset($tagged[$identity])) {
                    continue;
                }
                $row['_section'] = $section;
                $tagged[$identity] = $row;
            }
        }

        // The Sales Invoice's grand total is the chosen pricing set's
        // SUM(dUnitSellingPrice × qty) (or the stored dTotalABC). Only
        // transaction rows have one — a hand-added JEV has no selling price.
        // Purchase Price is the sum of included purchase options.
        $purchaseTotals = $this->purchaseTotalsOf($tagged);

        $groups = [];
        foreach ($tagged as $row) {
            $client = trim((string) ($row['clientNickName'] ?? ''));
            if ($client === '') {
                // A dashboard row with no resolvable client cannot be
                // attributed to anyone — skip it rather than print "—".
                continue;
            }
            $office = trim((string) ($row['officeNickName'] ?? ''));
            $key = $client . '|' . strtolower($office);

            // The dashboard's own amount rule: a JEV contributes its balanced
            // total, a transaction contributes its (collectible) amount.
            $amount = !empty($row['isJev'])
                ? (float) ($row['jevTotal'] ?? 0)
                : (float) ($row['amount'] ?? 0);

            // Net per dashboard row: amount − EWT − tax − retention, using
            // the FULL-precision deductions (round only the final sum) —
            // the same rule ManagementView's ledger uses.
            $net = $this->collectionNetOf($row, $amount);
            $rowTax = $this->rowTaxOf($row, $amount);
            $rowEwt = $this->rowEwtOf($row, $amount);

            if (!isset($groups[$key])) {
                $groups[$key] = [
                    'client'             => $client,
                    'office'             => $office,
                    'label'              => $office !== '' ? "{$client} ({$office})" : $client,
                    'amount'             => 0.0,
                    'net'                => 0.0,
                    'tax'                => 0.0,
                    'ewt'                => 0.0,
                    'purchasePrice'      => 0.0,
                    'collectiblesAmount' => 0.0,
                    'collectionsAmount'  => 0.0,
                    'transactionCount'   => 0,
                    'jevCount'           => 0,
                    'codes'              => [],
                    // Per-section figures: Collectibles = transactions/JEVs
                    // NOT yet collected, Collections = already collected.
                    // The top-level totals above stay the sum of both.
                    'sections'           => [
                        'collectibles' => [
                            'amount' => 0.0, 'net' => 0.0, 'tax' => 0.0, 'ewt' => 0.0,
                            'purchasePrice' => 0.0, 'transactionCount' => 0, 'jevCount' => 0,
                        ],
                        'collections' => [
                            'amount' => 0.0, 'net' => 0.0, 'tax' => 0.0, 'ewt' => 0.0,
                            'purchasePrice' => 0.0, 'transactionCount' => 0, 'jevCount' => 0,
                        ],
                    ],
                ];
            }

            $groups[$key]['amount'] += $amount;
            $groups[$key]['net'] += $net;
            $groups[$key]['tax'] += $rowTax;
            $groups[$key]['ewt'] += $rowEwt;

            // The same row also feeds its own section, so the report can show
            // the uncollected (Collectibles) and collected (Collections)
            // transactions/JEVs separately instead of one blended client total.
            $section = ($row['_section'] ?? '') === 'collections'
                ? 'collections'
                : 'collectibles';
            $purchase = empty($row['isJev'])
                ? ($purchaseTotals[(string) ($row['id'] ?? '')] ?? 0.0)
                : 0.0;
            if ($purchase > 0) {
                $groups[$key]['purchasePrice'] += $purchase;
            }
            $groups[$key][$section === 'collections' ? 'collectionsAmount' : 'collectiblesAmount'] += $amount;
            $bucket = &$groups[$key]['sections'][$section];
            $bucket['amount'] += $amount;
            $bucket['net'] += $net;
            $bucket['tax'] += $rowTax;
            $bucket['ewt'] += $rowEwt;
            $bucket['purchasePrice'] += $purchase;
            $bucket[empty($row['isJev']) ? 'transactionCount' : 'jevCount']++;
            unset($bucket);
            if (!empty($row['isJev'])) {
                $groups[$key]['jevCount']++;
            } else {
                $groups[$key]['transactionCount']++;
            }
            // Include JEV entries in the transaction total
            $groups[$key]['totalTransactions'] = $groups[$key]['transactionCount'] + $groups[$key]['jevCount'];

            $code = trim((string) ($row['strCode'] ?? ''));
            if ($code !== '' && !in_array($code, $groups[$key]['codes'], true)) {
                $groups[$key]['codes'][] = $code;
            }
        }

        $clients = array_values($groups);
        usort($clients, function ($a, $b) {
            if ($a['amount'] === $b['amount']) {
                return strcasecmp($a['label'], $b['label']);
            }
            return $b['amount'] <=> $a['amount']; // highest grossing first
        });

        foreach ($clients as $i => &$client) {
            $client['rank'] = $i + 1;
            $client['amount'] = round($client['amount'], 2);
            $client['net'] = round($client['net'], 2);
            $client['tax'] = round($client['tax'], 2);
            $client['ewt'] = round($client['ewt'], 2);
            $client['purchasePrice'] = round($client['purchasePrice'], 2);
            $client['collectiblesAmount'] = round($client['collectiblesAmount'], 2);
            $client['collectionsAmount'] = round($client['collectionsAmount'], 2);
            $client['totalTransactions'] = $client['transactionCount'] + $client['jevCount'];
            foreach ($client['sections'] as &$sectionTotals) {
                foreach (['amount', 'net', 'tax', 'ewt', 'purchasePrice'] as $field) {
                    $sectionTotals[$field] = round($sectionTotals[$field], 2);
                }
                $sectionTotals['totalTransactions'] =
                    $sectionTotals['transactionCount'] + $sectionTotals['jevCount'];
            }
            unset($sectionTotals);
        }
        unset($client);

        $gross = array_sum(array_column($clients, 'amount'));
        $net = array_sum(array_column($clients, 'net'));
        $taxTotal = array_sum(array_column($clients, 'tax'));
        $ewtTotal = array_sum(array_column($clients, 'ewt'));
        $totalTaxAndEwt = $taxTotal + $ewtTotal;
        $purchasePrice = array_sum(array_column($clients, 'purchasePrice'));
        $summaryNetAmount = $gross - $totalTaxAndEwt - $purchasePrice;
        $transactionCount = array_sum(array_column($clients, 'transactionCount'));
        $jevCount = array_sum(array_column($clients, 'jevCount'));
        $totalTransactions = $transactionCount + $jevCount;

        return [
            'clients' => $clients,
            'summary' => [
                'gross'             => round($gross, 2),
                'net'               => round($net, 2),
                'tax'               => round($taxTotal, 2),
                'ewt'               => round($ewtTotal, 2),
                'totalTaxAndEwt'    => round($totalTaxAndEwt, 2),
                'purchasePrice'     => round($purchasePrice, 2),
                'summaryNetAmount'  => round($summaryNetAmount, 2),
                'clientCount'       => count($clients),
                'transactionCount'  => $transactionCount,
                'jevCount'          => $jevCount,
                'totalTransactions' => $totalTransactions,
                'topClient'         => $clients[0]['label'] ?? '',
            ],
        ];
    }

    /**
     * Total purchase price per transaction — the sum of included purchase options
     * (dUnitPrice × nQuantity), respecting approved purchase prices (Active).
     *
     * @param array<int, array<string, mixed>> $taggedRows
     * @return array<string, float> keyed by transaction id
     */
    private function purchaseTotalsOf(array $taggedRows): array
    {
        $ids = collect($taggedRows)
            ->reject(fn($row) => !empty($row['isJev']))
            ->pluck('id')
            ->filter()
            ->unique()
            ->map(fn($id) => (string) $id)
            ->values()
            ->all();
        if (empty($ids)) {
            return [];
        }

        $totals = [];
        foreach ($ids as $id) {
            $total = 0.0;
            // The purchase total is the sum of all included purchase options:
            // (dUnitPrice * nQuantity), where the effective dUnitPrice
            // handles the status of the purchase price (A = Active).
            $items = DB::table('tblpurchaseitems as po')
                ->join('tbltransactionitems as ti', 'ti.nTransactionItemId', '=', 'po.nTransactionItemId')
                ->where('ti.nTransactionId', $id)
                ->where(function ($q) {
                    $q->where('po.bPurchaseIncluded', 1)
                      ->orWhere(function ($q2) {
                          $q2->whereNull('po.bPurchaseIncluded')
                              ->where('po.bIncluded', 1);
                      });
                })
                ->select('po.*')
                ->get();

            $activeStatus = PurchaseOptions::purchasePriceStatus()['active'];

            foreach ($items as $item) {
                $unitPrice = ($item->cPurchaseUnitPriceStatus === $activeStatus && 
                              $item->dPurchaseUnitPrice !== null && 
                              $item->dPurchaseUnitPrice !== '') 
                    ? (float)$item->dPurchaseUnitPrice 
                    : (float)$item->dUnitPrice;
                
                $total += $unitPrice * (float)$item->nQuantity;
            }

            $totals[(string) $id] = $total;
        }

        return $totals;
    }

    /**
     * Compute total VAT tax (5%) for a given row.
     */
    public function rowTaxOf(array $row, float $amount): float
    {
        return ($amount / 1.12) * 0.05;
    }

    /**
     * Compute total EWT (goods 1%, service 2%) for a given row.
     */
    public function rowEwtOf(array $row, float $amount): float
    {
        $isJev = !empty($row['isJev']);
        if ($isJev) {
            $title = strtolower((string) ($row['strTitle'] ?? ''));
            $title = preg_replace('/[^a-z0-9]+/', ' ', $title) ?? '';
            $itemType = str_contains($title, 'service') ? 'S' : 'G';
        } else {
            $type = strtoupper(trim((string) ($row['cItemType'] ?? '')));
            $itemType = ($type === 'S' || str_starts_with($type, 'SERVICE')) ? 'S' : 'G';
        }
        return ($amount / 1.12) * ($itemType === 'S' ? 0.02 : 0.01);
    }
    //  *
    //  * The collectible amount is VAT-inclusive, so both EWT and tax use the
    //  * VAT-net base (amount / 1.12). Goods withhold 1%, services 2%, and the
    //  * collection tax is a flat 5%. A hand-added JEV has no cItemType, so its
    //  * item type is read from its title (any "service" word → service), just
    //  * as ManagementView's jevItemTypeOf() does. Retention only applies to
    //  * transaction rows. Deductions stay full-precision; the caller rounds
    //  * the grouped sum once.
    //  */
    private function collectionNetOf(array $row, float $amount): float
    {
        $isJev = !empty($row['isJev']);

        if ($isJev) {
            $title = strtolower((string) ($row['strTitle'] ?? ''));
            $title = preg_replace('/[^a-z0-9]+/', ' ', $title) ?? '';
            $itemType = str_contains($title, 'service') ? 'S' : 'G';
            $retention = 0.0;
        } else {
            $type = strtoupper(trim((string) ($row['cItemType'] ?? '')));
            $itemType = ($type === 'S' || str_starts_with($type, 'SERVICE')) ? 'S' : 'G';
            $retention = (float) ($row['retention'] ?? 0);
        }

        $vatNet = $amount / 1.12;
        $ewt = $vatNet * ($itemType === 'S' ? 0.02 : 0.01);
        $tax = $vatNet * 0.05;

        $purchase = 0.0;
        if (!$isJev) {
            $purchaseTotals = $this->purchaseTotalsOf([$row]);
            $purchase = $purchaseTotals[(string) ($row['id'] ?? '')] ?? 0.0;
        }

        return $amount - $ewt - $tax - $retention - $purchase;
    }
}
