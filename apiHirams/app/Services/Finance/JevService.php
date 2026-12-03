<?php

namespace App\Services\Finance;

use App\Events\InventoryUpdated;
use App\Events\JevUpdated;
use App\Models\Inventory;
use App\Models\Jev;
use App\Models\JevEntries;
use App\Models\PurchaseOrderOption;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * JEV queries, transactions and broadcasts, plus the company/payee metadata
 * every JEV listing ships with.
 *
 * The Finance controllers keep their original (envelope-less) response
 * shapes — this service owns everything except building those responses.
 */
class JevService
{
    private function withCompanyRelations(): array
    {
        return [
            'entries.journal_account.parent',
            // A hand-added Delivered JEV has no inventory batches: its
            // counterparty is read from a TO-side account of type C, whose
            // nRecordId points at a client (see resolveDisplayTitle).
            'entries.journal_account.client',
            'vouchers.supplier',
            'vouchers.voucher_assignees.assignee',
            'vouchers.company',
            'vouchers.voucher_suppliers.purchase_order.purchaseOrderOptions.purchaseOption.transactionItem.transaction.company',
            // The supplier's EWT / VAT flags — the PO panel's per-line and
            // grand EWT totals are derived from them (calculateEWT.js);
            // without the relation the lines fall back to the stored
            // per-line dEWT and the grand total can drift one centavo.
            'vouchers.voucher_suppliers.purchase_order.purchaseOrderOptions.purchaseOption.supplier',
            // Received / Delivered JEVs are built from inventory batches, not
            // vouchers, so the list reads their names from here. supplier
            // titles a Received row, transaction.client titles a Delivered
            // one — both hang off the batch's purchase option.
            'inventories.purchaseOption.supplier',
            'inventories.purchaseOption.transactionItem.transaction.client',
            // A Collection JEV hangs off the transaction — its latest history
            // says whether that transaction has been completed, and its
            // CLIENT names the Collection row in the list (see
            // resolveDisplayTitle).
            'transactions.client',
            'transactions.company',
            'transactions.latestHistory',
            // The journal's creator — the Created column prints their
            // nickname as the "BY: …" line over the date.
            'user:nUserId,strNickName',
        ];
    }

    public function index()
    {
        $jevs = Jev::with($this->withCompanyRelations())->get();

        // ONE query for the whole list: the purchase items that are still
        // held by a live Purchase Order. Asking per JEV would be N+1.
        $liveItemIds = $this->livePurchaseItemIds(
            $jevs->flatMap(fn($jev) => $jev->inventories->pluck('nPurchaseItemId'))
        );

        return $jevs->map(fn($jev) => $this->attachCompanyMeta($jev, $liveItemIds));
    }

    /**
     * Per-type totals for the sidebar (JevNav): one grouped COUNT instead of
     * shipping every JEV with its entries and voucher relations just to
     * render four numbers.
     */
    public function counts()
    {
        $pendingClearance = $this->statusCode('Pending Clearance', 'R');

        $query = Jev::query();
        if ($pendingClearance !== '') {
            // Pending Clearance is its own Collection view (reached from the
            // Collection footer), not part of the Collection sidebar badge.
            // Count every other lifecycle state, including rows with no status.
            $query->where(function ($q) use ($pendingClearance) {
                $q->whereNull('cStatus')
                    ->orWhere('cStatus', '!=', $pendingClearance);
            });
        }

        return $query->select('cJEVLinkType', DB::raw('COUNT(*) as total'))
            ->groupBy('cJEVLinkType')
            ->pluck('total', 'cJEVLinkType');
    }

    /** One JEV with company meta attached, or null when it does not exist. */
    public function show($id): ?Jev
    {
        $res = Jev::with($this->withCompanyRelations())->find($id);

        return $res ? $this->attachCompanyMeta($res) : null;
    }

    public function getByLink($link): ?Jev
    {
        $res = Jev::where('cJEVLinkType', $link)
            ->orWhereHas('entries', fn($q) => $q->where('dAmount', '!=', 0))
            ->with($this->withCompanyRelations())
            ->first();

        return $res ? $this->attachCompanyMeta($res) : null;
    }

    public function store(Request $request)
    {
        $res = DB::transaction(function () use ($request) {
            $jev = Jev::create([
                'strJEVNumber' => Jev::generateNumber(),
                'cJEVLinkType' => $request->cJEVLinkType,
                'strTitle'     => $this->resolveTitle($request),
                'dtOccur'      => $request->dtOccur ?? now(),
                'cStatus'      => $this->statusCode('Draft', 'P'),
                'nUserId'      => auth()->id(),
            ]);

            return Jev::with('entries.journal_account')->find($jev->nJEVId);
        });
        broadcast(new JevUpdated('created', (int) $res->nJEVId, (string) $res->cJEVLinkType))->toOthers();

        return $res;
    }

    public function update(Request $request, $id): ?Jev
    {
        $jev = Jev::find($id);
        if (!$jev) return null;

        $payload = [
            'cJEVLinkType' => $request->cJEVLinkType ?? $jev->cJEVLinkType,
            'dtOccur'      => $request->dtOccur ?? $jev->dtOccur,
            'strTitle'     => $this->resolveTitle($request, $jev),
        ];

        $requestedStatus = $request->cStatus;

        if ($requestedStatus === 'toggle') {
            // The two-state toggle the voucher / inventory flows still use:
            // Draft -> Active, anything else back to Draft. Collection JEVs
            // send an explicit code instead so they can land on Pending
            // Clearance (R) before being marked Cleared (A).
            $draftStatus  = $this->statusCode('Draft', 'P');
            $activeStatus = $this->statusCode('Active', 'A');
            $payload['cStatus'] = (string) $jev->cStatus === $draftStatus
                ? $activeStatus
                : $draftStatus;
        } elseif ($requestedStatus !== null && $requestedStatus !== '') {
            // Only codes the mapping declares may be written — the frontend
            // offers exactly those, so an unknown one is a bad caller. Pending
            // Clearance is Collection-only: non-collection JEVs must never take it.
            $statuses = config('mappings.jev_status', []);
            $pendingClearanceStatuses = config('mappings.jev_status_pending_clearance', []);
            $allowedStatuses = $statuses + $pendingClearanceStatuses;
            $statusKey = (string) $requestedStatus;

            if ($allowedStatuses && !array_key_exists($statusKey, $allowedStatuses)) {
                throw ValidationException::withMessages([
                    'cStatus' => 'Unknown JEV status.',
                ]);
            }

            $collectionType = (string) (array_search(
                'Collection',
                config('mappings.jev_types', []),
                true
            ) ?: 'C');
            $resultLinkType = (string) ($request->cJEVLinkType ?? $jev->cJEVLinkType);
            if (
                array_key_exists($statusKey, $pendingClearanceStatuses)
                && $resultLinkType !== $collectionType
            ) {
                throw ValidationException::withMessages([
                    'cStatus' => 'Pending Clearance is only allowed for Collection JEVs.',
                ]);
            }

            $payload['cStatus'] = $statusKey;
        } else {
            $payload['cStatus'] = $jev->cStatus;
        }

        $previousStatus = (string) $jev->cStatus;
        $nextStatus = (string) ($payload['cStatus'] ?? $previousStatus);

        // Undo Finalize on a Received Purchases / Delivered / CSI journal must
        // also put its inventory batches back to Pending. Finalizing those
        // JEVs (from the Pending JEV screen) flips the batches the journal is
        // stamped on from Pending to Active, so leaving only the JEV at Draft
        // would still count the goods as stock / delivered — the journal and
        // its batches must move together.
        $inventoryBacked = in_array(
            (string) $jev->cJEVLinkType,
            $this->inventoryJevTypes(),
            true,
        );
        $undoFinalize =
            $previousStatus === $this->statusCode('Active', 'A') &&
            $nextStatus === $this->statusCode('Draft', 'P') &&
            $inventoryBacked;
        // Finalizing from the JEV page posts the explicit Active code (the
        // inventory screen posts "toggle"). Both paths must move the journal
        // AND its batches, so the flip lives here rather than in a caller.
        $finalizeInventory =
            $previousStatus === $this->statusCode('Draft', 'P') &&
            $nextStatus === $this->statusCode('Active', 'A') &&
            $inventoryBacked;

        DB::transaction(function () use ($jev, $payload, $undoFinalize, $finalizeInventory) {
            $jev->update($payload);
            if ($undoFinalize) {
                $this->rollbackInventoryToPending($jev);
            }
            if ($finalizeInventory) {
                $this->activateInventoryForJev($jev);
            }
        });

        // cJEVLinkType can move here — two badges can change at once.
        broadcast(new JevUpdated('updated', (int) $id, (string) $jev->cJEVLinkType))->toOthers();

        return Jev::with('entries.journal_account')->find($id);
    }

    /**
     * JEV link types whose journal is backed by inventory batches. Those are
     * the only ones that flip their batches Pending → Active on Finalize,
     * and so the only ones Undo Finalize has to roll back.
     *
     * @return array<int, string>
     */
    private function inventoryJevTypes(): array
    {
        $types = config('mappings.jev_types', []);

        return array_values(array_filter([
            (string) (array_search('Received Purchases', $types, true) ?: 'R'),
            (string) (array_search('Delivered / CSI', $types, true) ?: 'D'),
        ]));
    }

    /**
     * Finalize: move the batches stamped with this JEV from Pending to
     * Active, so they leave the Pending JEV workspace and enter stock /
     * delivered totals. Cancelled batches keep their own status.
     */
    private function activateInventoryForJev(Jev $jev): void
    {
        $ids = Inventory::where('nJEVId', $jev->nJEVId)
            ->where('cStatus', 'P')
            ->pluck('nInventoryId');

        if ($ids->isEmpty()) {
            return;
        }

        Inventory::whereIn('nInventoryId', $ids)->update(['cStatus' => 'A']);

        broadcast(new InventoryUpdated('jev_finalize', (int) $ids->first()))->toOthers();
    }

    /**
     * Undo Finalize: return the batches stamped with this JEV to Pending.
     *
     * Only rows still Active are touched — a Cancelled batch must stay
     * Cancelled even though it carries the journal's id. Broadcast so other
     * open inventory screens refresh their stock / delivered totals.
     */
    private function rollbackInventoryToPending(Jev $jev): void
    {
        $ids = Inventory::where('nJEVId', $jev->nJEVId)
            ->where('cStatus', 'A')
            ->pluck('nInventoryId');

        if ($ids->isEmpty()) {
            return;
        }

        Inventory::whereIn('nInventoryId', $ids)->update(['cStatus' => 'P']);

        broadcast(new InventoryUpdated('jev_undo_finalize', (int) $ids->first()))->toOthers();
    }

    /**
     * The JEV Info card posts { strTitle, dtOccur } — the title is whatever
     * the client sent on THIS request, falling back to the stored one when
     * the caller omits it.
     *
     * strTitle used to be a No Type (N) JEV's field alone (every other link
     * type took its name from the voucher / purchase / inventory flow behind
     * it, so non-N updates had the title wiped to null). The Info card now
     * edits the title on every link type, so that gate is gone — a caller
     * that omits strTitle still keeps the stored title (the date-only edit).
     * The list's per-type NAME (strDisplayTitle) is resolved separately and
     * is unaffected by this.
     */
    private function resolveTitle(Request $request, ?Jev $jev = null): ?string
    {
        return $request->has('strTitle')
            ? $request->input('strTitle')
            : $jev?->strTitle;
    }

    /** Deletes the JEV and its entries; false when the JEV does not exist. */
    public function destroy($id): bool
    {
        $jev = Jev::find($id);
        if (!$jev) return false;

        // The same rule the list's disabled button shows — enforced here so
        // the API cannot be used to delete a journal that is still on the
        // books (a paid voucher's, a live Purchase Order's, a completed
        // transaction's).
        [$deletable, $reason] = $this->resolveDeletability(
            $jev->loadMissing($this->withCompanyRelations())
        );

        if (!$deletable) {
            throw ValidationException::withMessages([
                'jev' => $reason,
            ]);
        }

        JevEntries::where('nJEVId', $id)->delete();
        $jev->delete();

        // Every tab / user watching the sidebar recounts the badge for
        // this type. The tab that did the delete already dropped the row
        // and pinged JevNav locally, hence toOthers().
        broadcast(new JevUpdated('deleted', (int) $id, (string) $jev->cJEVLinkType))->toOthers();

        return true;
    }

    /**
     * The jev_status code config/mappings.php names $label, or $fallback
     * when the mapping has no such entry. Pending Clearance lives in its own
     * Collection-only mapping, so both maps are consulted. Keeps every
     * lifecycle write (Draft / Pending Clearance / Active / Cancelled) in step
     * with the mappings the frontend receives.
     */
    private function statusCode(string $label, string $fallback = ''): string
    {
        $maps = [
            config('mappings.jev_status', []),
            config('mappings.jev_status_pending_clearance', []),
        ];

        foreach ($maps as $map) {
            $code = array_search($label, $map, true);
            if ($code !== false) {
                return (string) $code;
            }
        }

        return (string) $fallback;
    }

    /**
     * The status codes this flow reacts to, pulled straight from
     * config/mappings.php — the file /mappings serves to the frontend, so the
     * API and the UI can never disagree about what a code means.
     */
    private function deletabilityCodes(): array
    {
        $voucherStatus = config('mappings.voucher_status', []);
        $jevTypes     = config('mappings.jev_types', []);
        $archiveStatus = config('mappings.archive_status', []);

        return [
            'jevDraft'     => $this->statusCode('Draft', 'P'),
            'jevPendingClearance' => $this->statusCode('Pending Clearance', 'R'),
            'jevActive'    => $this->statusCode('Active', 'A'),
            'voucherPaid'  => (string) (array_search('Paid', $voucherStatus, true) ?: ''),
            'txnCompleted' => (string) (array_search('Transaction Completed', $archiveStatus, true) ?: ''),
            'typeReceived' => (string) (array_search('Received Purchases', $jevTypes, true) ?: ''),
            'typeDelivered' => (string) (array_search('Delivered Items', $jevTypes, true) ?: ''),
            'typeCollection' => (string) (array_search('Collection', $jevTypes, true) ?: ''),
        ];
    }

    /**
     * May this JEV be deleted?
     *
     * A journal is only a draft until the things it was raised for are
     * settled, so the delete is blocked while any of them is still open:
     *
     *   • a FINALIZED journal (Active or Pending Clearance) is on the
     *     books — it can only be cancelled, never deleted;
     *   • a voucher that has been PAID cannot be undone by throwing its
     *     journal away;
     *   • a Received / Delivered journal belongs to a Purchase Order — it
     *     can only go once that order is cancelled;
     *   • a Collection journal belongs to a transaction — it can only go
     *     once that transaction has been completed.
     *
     * Returns [bool $deletable, string $reason]. The reason is what the
     * list shows on the disabled button, so the user knows WHY.
     */
    private function resolveDeletability(Jev $jev, ?array $liveItemIds = null): array
    {
        $codes = $this->deletabilityCodes();
        $linkType = (string) $jev->cJEVLinkType;

        // ── A finalized journal (Active or Pending Clearance) is on the
        //    books: it is never deleted. ──
        $finalizedStatuses = array_filter([
            $codes['jevPendingClearance'],
            $codes['jevActive'],
        ]);
        if (in_array((string) $jev->cStatus, $finalizedStatuses, true)) {
            return [false, 'This JEV is already finalized. Cancel it instead.'];
        }

        // ── A paid voucher cannot be undone by deleting its journal. ──
        if ($codes['voucherPaid'] !== '') {
            $paidVoucher = $jev->vouchers->first(
                fn($v) => (string) $v->cStatus === $codes['voucherPaid']
            );
            if ($paidVoucher) {
                return [false, 'The voucher for this JEV is already paid.'];
            }
        }

        // ── Received / Delivered: the Purchase Order must be cancelled. ──
        if (in_array($linkType, [$codes['typeReceived'], $codes['typeDelivered']], true)) {
            $itemIds = $jev->inventories
                ->pluck('nPurchaseItemId')
                ->filter()
                ->unique()
                ->values()
                ->all();

            $live = $liveItemIds ?? $this->livePurchaseItemIds($itemIds);

            if (array_intersect($itemIds, $live)) {
                return [false, 'The Purchase Order for this JEV is not cancelled yet.'];
            }
        }

        // ── Collection: the transaction must be completed. ──
        if ($codes['typeCollection'] !== '' && $linkType === $codes['typeCollection']) {
            $transaction = $jev->transactions->first();
            $latest = $transaction?->latestHistory;

            if (
                $codes['txnCompleted'] !== ''
                && $latest
                && (string) $latest->nStatus === $codes['txnCompleted']
            ) {
                return [false, 'The transaction for this JEV is already completed.'];
            }
        }

        return [true, ''];
    }

    /**
     * Which of these purchase items are still held by a LIVE Purchase Order?
     *
     * One purchase item can sit on several POs, and the stock behind it is
     * only cancelled once EVERY one of them is cancelled (see
     * PurchaseOrderService::cancelInventoryForPOs). The mirror image of
     * that rule lives here: while any PO holding the item is still open,
     * the journal that carried its stock cannot be deleted.
     *
     * Takes the item ids, returns the subset that is still live. The list
     * asks once for the whole batch — asking per JEV would be N+1.
     *
     * @param  iterable<int, mixed> $itemIds
     * @return array<int, int>
     */
    private function livePurchaseItemIds($itemIds): array
    {
        $itemIds = collect($itemIds)->filter()->unique()->values();
        if ($itemIds->isEmpty()) {
            return [];
        }

        $poCancelled = (string) (array_search(
            'Cancelled',
            config('mappings.item_purchasing_status', []),
            true
        ) ?: '');

        if ($poCancelled === '') {
            return [];
        }

        return PurchaseOrderOption::whereIn('nPurchaseItemId', $itemIds)
            ->whereHas('purchaseOrder', fn($q) => $q->where('nStatus', '!=', $poCancelled))
            ->pluck('nPurchaseItemId')
            ->unique()
            ->values()
            ->all();
    }

    /**
     * Public entry point for other read-only screens (the dashboard's
     * collectibles card) that need a JEV's counterparty name — the same
     * derivation the JEV list uses, so the two can never disagree.
     */
    public function displayTitleOf(Jev $jev): ?string
    {
        return $this->resolveDisplayTitle($jev);
    }

    /**
     * The JEV list shows one name under each JEV number.
     *
     *   • N — the JEV's own strTitle.
     *   • R — the supplier, read off the inventory batches booked on the JEV:
     *          each batch knows its purchase option, and that option knows
     *          the supplier.
     *   • D — the client, from the same batch chain via the transaction item;
     *          a hand-added JEV (no batches) falls back to the client behind
     *          a TO-side account of type C.
     *   • C — the client of the transaction the collection was raised on;
     *          a hand-added JEV (no transaction) falls back to the client
     *          behind a debit-side account of type C.
     *   • V — whichever party stands behind the voucher: an assignee
     *          when the voucher has assignee rows, otherwise its supplier.
     */
    private function resolveDisplayTitle(Jev $jev): ?string
    {
        $linkType = (string) $jev->cJEVLinkType;

        if ($linkType === 'N') {
            return $jev->strTitle;
        }

        if ($linkType === 'R') {
            $supplier = $jev->inventories
                ->map(fn($inv) => $inv->purchaseOption?->supplier)
                ->first(fn($s) => $s);

            return $supplier?->strSupplierNickName ?: $supplier?->strSupplierName;
        }

        if ($linkType === 'D') {
            $client = $jev->inventories
                ->map(fn($inv) => $inv->purchaseOption?->transactionItem?->transaction?->client)
                ->first(fn($c) => $c);

            if ($client) {
                return $client->strClientNickName ?: $client->strClientName;
            }

            // A Delivered JEV added from the Add JEV button has no inventory
            // batches, so the client chain above is empty. Fall back to the
            // journal's own TO side (dAmount >= 0): a linked account of type
            // C carries the client id in nRecordId. The client relation
            // resolves that id against tblclients.
            $toClient = $jev->entries
                ->filter(fn($e) => (float) $e->dAmount >= 0)
                ->map(fn($e) => $e->journal_account)
                ->filter(fn($a) => $a && (string) $a->cAccountType === 'C')
                ->map(fn($a) => $a->client)
                ->first(fn($c) => $c);

            return $toClient?->strClientNickName ?: $toClient?->strClientName;
        }

        if ($linkType === 'C') {
            $txnClient = $jev->transactions->first()?->client;

            if ($txnClient) {
                return $txnClient->strClientNickName ?: $txnClient->strClientName;
            }

            // A Collection JEV added from the Add JEV button has no
            // transaction, so the client chain above is empty. Fall back
            // to the journal's DEBIT side (dAmount < 0 — the "From"/Debit
            // column in the entry UI): a linked account of type C carries
            // the client id in nRecordId, resolved by the client relation
            // against tblclients.
            $debitClient = $jev->entries
                ->filter(fn($e) => (float) $e->dAmount < 0)
                ->map(fn($e) => $e->journal_account)
                ->filter(fn($a) => $a && (string) $a->cAccountType === 'C')
                ->map(fn($a) => $a->client)
                ->first(fn($c) => $c);

            return $debitClient?->strClientNickName ?: $debitClient?->strClientName;
        }

        // Disbursement Voucher / Collection — the voucher's own counterparty.
        $voucher = $jev->vouchers->first();

        if (!$voucher) {
            return null;
        }

        $assignee = $voucher->voucher_assignees->first()?->assignee;
        if ($assignee) {
            return $assignee->strAssigneeNickName ?: $assignee->strAssigneeName;
        }

        return $voucher->supplier?->strSupplierNickName
            ?: $voucher->supplier?->strSupplierName;
    }

    private function attachCompanyMeta(Jev $jev, ?array $liveItemIds = null): Jev
    {
        $voucher = $jev->vouchers->first(); // adjust if a Jev can ever have >1 voucher

        // Not a column — strTitle only means something on a No Type JEV.
        // The list reads this so R / D rows get a name without the API
        // pretending the JEV itself was given one.
        $jev->strDisplayTitle = $this->resolveDisplayTitle($jev);

        // Who created the journal — the Created column prints it as the
        // "BY: <nickname>" line over the date. NULL when the journal
        // predates the column: the frontend owns the fallback wording.
        $jev->strCreatedBy = $jev->user?->strNickName;

        // Whether this JEV may be deleted, and why not when it may not.
        // The list reads this straight off the row, so the disabled button
        // and the API can never disagree.
        [$deletable, $reason] = $this->resolveDeletability($jev, $liveItemIds);
        $jev->bDeletable = $deletable;
        $jev->strDeleteBlockReason = $reason;

        if (!$voucher) {
            $meta = [
                'strPayeeName'     => '—',
                'strCompanyName'   => 'No Company',
                'bIsAssigneeType'  => false,
                'strVoucherNumber' => $jev->cJEVLinkType,
                'strJEVNumber'     => $jev->strJEVNumber,
            ];
        } else {
            $isAssigneeType = $voucher->voucher_assignees->count() > 0
                && !$voucher->voucher_suppliers->count();

            $payeeName = $isAssigneeType
                ? ($voucher->strTitle ?? $voucher->voucher_assignees->first()?->assignee?->strAssigneeName ?? '—')
                : ($voucher->supplier?->strSupplierName ?? '—');

            $companyName = 'No Company';
            if ($isAssigneeType) {
                $companyName = $voucher->company?->strCompanyName ?? $voucher->company?->strCompanyNickName ?? 'No Company';
            } else {
                foreach ($voucher->voucher_suppliers as $vs) {
                    $company = $vs->purchase_order?->purchaseOrderOptions
                        ->map(fn($o) => $o->purchaseOption?->transactionItem?->transaction?->company)
                        ->first(fn($c) => $c);
                    if ($company) {
                        $companyName = $company->strCompanyName ?? $company->strName ?? 'No Company';
                        break;
                    }
                }
            }

            $meta = [
                'strPayeeName'     => $payeeName,
                'strCompanyName'   => $companyName,
                'bIsAssigneeType'  => $isAssigneeType,
                'strVoucherNumber' => $voucher->strNumber,
                'strJEVNumber'     => $jev->strJEVNumber,
            ];
        }

        $jev->entries->each(function ($entry) use ($meta) {
            $entry->strPayeeName     = $meta['strPayeeName'];
            $entry->strCompanyName   = $meta['strCompanyName'];
            $entry->bIsAssigneeType  = $meta['bIsAssigneeType'];
            $entry->strVoucherNumber = $meta['strVoucherNumber'];
            $entry->strJEVNumber     = $meta['strJEVNumber'];
        });

        return $jev;
    }
}
