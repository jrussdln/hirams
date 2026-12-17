<?php

namespace App\Services\Vouchers;

use App\Events\InventoryUpdated;
use App\Events\JevUpdated;
use App\Events\PurchaseOrderUpdated;
use App\Events\VoucherUpdated;
use App\Models\Inventory;
use App\Models\Jev;
use App\Models\JevEntries;
use App\Models\PurchaseOrder;
use App\Models\Voucher;
use App\Models\VoucherAssignee;
use App\Models\VoucherSupplier;
use App\Services\CrudService;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Voucher CRUD plus every side effect a voucher can raise: the JEV it is
 * issued against, the stock posted under that JEV, and the purchase orders it
 * pays.
 *
 * The inventory / JEV / PO helpers were moved verbatim from the old
 * VoucherController — including their DB transactions, comments and the exact
 * points where each broadcast fires.
 */
class VoucherService extends CrudService
{
    protected string $entityName  = 'Voucher';
    protected string $primaryKey  = 'nVoucherId';
    protected array  $searchable  = [];
    protected array  $defaultSort = ['nVoucherId', 'desc'];

    protected function modelClass(): string
    {
        return Voucher::class;
    }

    protected function eventClass(): ?string
    {
        return VoucherUpdated::class;
    }

    /* --------------------------------------------------------------------- */
    /* Reading                                                                */
    /* --------------------------------------------------------------------- */

    /**
     * index(): the eager-loaded voucher list with the assigned AO's user id
     * flattened onto every row.
     *
     * @return Collection<int, Voucher>
     */
    public function listVouchers(): Collection
    {
        $vouchers = Voucher::with([
            // jev.entries is only read for the Closed-voucher hint under the
            // payee (strJevStage below) — the two dAmount columns are enough.
            'jev:nJEVId,strTitle,cStatus',
            'jev.entries:nJEVId,dAmount',
            'company',
            'supplier:nSupplierId,strSupplierNickName,strSupplierName,strTIN,strAddress',
            'voucher_suppliers.purchase_order.purchaseOrderOptions.purchaseOption.transactionItem.transaction.company',
            'voucher_suppliers.purchase_order.purchaseOrderOptions.purchaseOption.supplier',
            'voucher_assignees.assignee',
            // Direct-cost vouchers use the linked transaction code in place of
            // the company's nickname in the assignee header.
            'directCosts.transaction',
            // The voucher's creator — the Created column's "BY: …" line.
            'user:nUserId,strNickName',
        ])->orderByDesc('nVoucherId')->get();
        // Flatten the assigned AO's user id onto each voucher.
        // All PO's on a voucher share the same assignee, so the first non-null wins.
        $vouchers->each(function ($voucher) {
            $nAssignedUserId = null;

            foreach ($voucher->voucher_suppliers as $vs) {
                $nAssignedUserId = $vs->purchase_order
                    ?->purchaseOrderOptions?->first()
                    ?->purchaseOption
                    ?->transactionItem
                    ?->transaction
                    ?->nAssignedAO;

                if ($nAssignedUserId !== null) {
                    break;
                }
            }

            $voucher->nAssignedUserId = $nAssignedUserId;
            // Who created the voucher — "BY: <nickname>" over the date.
            // NULL when the voucher predates the column: the frontend owns
            // the fallback wording, so we must not ship a fake "—".
            $voucher->strCreatedBy = $voucher->user?->strNickName;
            // Where this voucher stands in the JEV pipeline — the Voucher
            // column prints the next action under the payee name once the
            // voucher is Closed (the finance workflow: journal it, balance
            // it, finalize it, pay it).
            $voucher->strJevStage = $this->resolveJevStage($voucher);
        });

        return $vouchers;
    }

    /**
     * The next JEV-side action a Closed voucher is waiting on:
     *
     *   no-jev            → no journal at all (or its journal was cancelled)
     *   no-entries        → journal raised but no entries recorded yet
     *   unbalanced        → entries exist, but the debit and credit sides
     *                       do not square to the cent
     *   pending-finalize  → balanced, but the journal is still Pending —
     *                       finance must finalize it into the books
     *   pending-paid      → journal is Active (finalized, on the books) —
     *                       only the mark-as-paid step remains
     *
     * Only Closed vouchers print this, but the stage is computed for every
     * row so the frontend can decide (and future screens can reuse it).
     */
    private function resolveJevStage(Voucher $voucher): ?string
    {
        $journal = $voucher->jev;

        // No journal — or a cancelled one the voucher cannot use — means
        // the voucher needs a journal raised in the first place.
        if (!$journal || $journal->cStatus === 'C') {
            return 'no-jev';
        }

        $entries = $journal->entries;
        if ($entries->isEmpty()) {
            return 'no-entries';
        }

        // Same two-sided rule the frontend's computeJevBalance applies:
        // debits are stored positive, credits negative, and both sides
        // must be non-empty and equal to the cent.
        $debits  = round($entries->where('dAmount', '>=', 0)->sum('dAmount'), 2);
        $credits = round(abs($entries->where('dAmount', '<', 0)->sum('dAmount')), 2);

        if ($debits <= 0 || $credits <= 0 || abs($debits - $credits) > 0.001) {
            return 'unbalanced';
        }

        return $journal->cStatus === 'A' ? 'pending-paid' : 'pending-finalize';
    }

    /**
     * show(): one voucher with the full relation chain.
     */
    public function show(string $id): Voucher
    {
        $voucher = Voucher::with([
            'jev',
            'company',
            'user:nUserId,strNickName',
            'supplier:nSupplierId,strSupplierNickName,strSupplierName,strTIN,strAddress',
            'voucher_assignees.assignee',
            // Direct-cost vouchers use the linked transaction code in place of
            // the company's nickname in the assignee header.
            'directCosts.transaction',
            'voucher_suppliers.purchase_order.purchaseOrderOptions.purchaseOption.transactionItem.transaction.company',
            // The supplier's EWT / VAT flags — the PO panel derives every
            // line's EWT (and the grand total) from them; without the
            // relation the lines fall back to the stored per-line dEWT and
            // the grand total can drift one centavo.
            'voucher_suppliers.purchase_order.purchaseOrderOptions.purchaseOption.supplier',
        ])->findOrFail($id);
        // Same "BY: <nickname>" line the list ships with. NULL when the
        // voucher predates the column — the frontend owns the fallback.
        $voucher->strCreatedBy = $voucher->user?->strNickName;

        return $voucher;
    }

    /* --------------------------------------------------------------------- */
    /* Writing                                                                */
    /* --------------------------------------------------------------------- */

    /**
     * createJev(): raises the JEV and links it to the voucher inside one
     * transaction, then announces it.
     *
     * Returns null when the voucher already carries a JEV — the old
     * controller turned that into the 422 "JEV already exists." response.
     */
    public function createJev(string $id): ?Jev
    {
        $voucher = Voucher::findOrFail($id);
        if ($voucher->nJEVId) {
            return null;
        }

        $result = DB::transaction(function () use ($voucher) {
            $jev = Jev::create([
                'strJEVNumber' => Jev::generateNumber(),   // ← add
                'cJEVLinkType' => request()->input('cJEVLinkType'),
                'dtOccur'      => now(),
                'cStatus'      => 'P',
                // The voucher's creator raises the journal too.
                'nUserId'      => auth()->id(),
            ]);

            $voucher->nJEVId = $jev->nJEVId;
            $voucher->save();
            return $jev;
        });

        $this->broadcast('jev_created', $voucher);

        return $result;
    }

    /**
     * store(): the DV number is generated under a row lock, then the linked
     * purchase orders and assignee lines are attached (the children are
     * created outside the numbering transaction, exactly as before).
     */
    public function store(array $data): Voucher
    {
        $voucher = DB::transaction(function () use ($data) {
            $year   = date('Y');
            $prefix = 'DV' . $year . '-';

            $last = Voucher::where('strNumber', 'like', $prefix . '%')
                ->lockForUpdate()
                ->orderByDesc('strNumber')
                ->first();

            $nextSeq   = $last ? (int) substr($last->strNumber, strlen($prefix)) + 1 : 1;
            $strNumber = $prefix . str_pad($nextSeq, 4, '0', STR_PAD_LEFT);

            return Voucher::create([
                'strTitle'      => $data['strTitle'] ?? null,
                'cType'         => $data['cType'] ?? null,
                'nTypeId'       => $data['nTypeId'] ?? null,
                'strNumber'     => $strNumber,
                'cStatus'       => $data['cStatus'] ?? 'A',
                'nCompanyId'    => $data['nCompanyId'] ?? null,
                'cPaymentTerms' => $data['cPaymentTerms'] ?? null, // ← add
                'nJEVId'        => $data['nJEVId'] ?? null,
                'dtCreated'     => now(),
                // Who created the voucher — the Created column's "BY: …".
                'nUserId'       => auth()->id(),
            ]);
        });
        foreach ($data['nPurchaseOrderIds'] ?? [] as $poId) {
            VoucherSupplier::create([
                'nVoucherId'       => $voucher->nVoucherId,
                'nPurchaseOrderId' => $poId,
            ]);
        }

        // In store() — creating first particular:
        foreach ($data['assignees'] ?? [] as $a) {
            VoucherAssignee::create([
                'nVoucherId'    => $voucher->nVoucherId,
                // ❌ REMOVED nCompanyId — ONLY on Voucher now
                'nAssigneeId'   => $a['nAssigneeId'] ?? null,
                'strParticular' => $a['strParticular'] ?? null,
                'nQuantity'     => $a['nQuantity'] ?? 1,
                'strUOM'        => $a['strUOM'] ?? null,
                'dAmount'       => $a['dAmount'] ?? 0,
                'dEWT'          => $a['dEWT'] ?? 0,
            ]);
        }

        $this->broadcast('created', $voucher);

        return $voucher;
    }

    /**
     * update(): the same field map the old controller applied, including the
     * "fall back to what is already stored" columns.
     */
    public function update(int|string $id, array $data): Voucher
    {
        $voucher = Voucher::findOrFail($id);
        $voucher->update([
            'strTitle'      => $data['strTitle'] ?? $voucher->strTitle,
            'cType'         => $data['cType'] ?? $voucher->cType,
            'nTypeId'       => $data['nTypeId'] ?? $voucher->nTypeId,
            'strNumber'     => $data['strNumber'] ?? $voucher->strNumber,
            'cStatus'       => $data['cStatus'] ?? $voucher->cStatus,
            'nCompanyId'    => $data['nCompanyId'] ?? $voucher->nCompanyId,
            'cPaymentTerms' => $data['cPaymentTerms'] ?? $voucher->cPaymentTerms, // ← add
            'nJEVId'        => $data['nJEVId'] ?? $voucher->nJEVId,
            'dtCreated'     => $data['dtCreated'] ?? $voucher->dtCreated,
        ]);
        $this->broadcast('updated', $voucher);

        return $voucher;
    }

    /**
     * destroy(): delete the voucher, then announce it.
     *
     * The journal it raised goes with it — the entries first, then the
     * journal — and so do the links (the POs / assignees it was paying), so
     * nothing is left pointing at a voucher that is gone.
     */
    public function destroy(string $id): Voucher
    {
        $voucher   = Voucher::findOrFail($id);
        $voucherId = $voucher->nVoucherId;

        // ✅ Deleting a voucher is a cancellation in disguise — it takes the
        // journal and the stock with it. Same rule: once the goods have
        // arrived, the voucher is a closed record.
        if ($this->hasArrivedItems($voucher)) {
            throw ValidationException::withMessages([
                'inventory' => 'Cannot delete this voucher: some of the items already arrived and received.',
            ]);
        }

        $this->deleteJevForVoucher(
            $voucher,
            (string) $this->statusCodes()['voucherCancelled']
        );

        VoucherSupplier::where('nVoucherId', $voucherId)->delete();
        VoucherAssignee::where('nVoucherId', $voucherId)->delete();

        $voucher->delete();

        $this->broadcast('deleted', $voucherId);

        return $voucher;
    }

    /**
     * updateStatus() flow, moved verbatim: flips the status, runs the
     * inventory side effects, unwinds the JEV / stock / POs on a cancel, then
     * announces everything AFTER the transaction has committed.
     *
     * (Named changeStatus() because CrudService::updateStatus(int, string)
     * has an incompatible signature — and a different contract.)
     */
    public function changeStatus(Request $request, string $id): Voucher
    {
        $voucher        = Voucher::findOrFail($id);
        $previousStatus = $voucher->cStatus;

        $insertInventory = filter_var(
            $request->input('insertInventory'),
            FILTER_VALIDATE_BOOLEAN
        );
        $removeInventory = filter_var(
            $request->input('removeInventory'),
            FILTER_VALIDATE_BOOLEAN
        );

        // Every code this needs comes from config/mappings.php — the same file
        // MappingController hands the frontend — so the API and the UI can
        // never drift apart. A failed lookup comes back as `false`.
        $codes = $this->statusCodes();

        // What a cancel produces, collected here so it is only announced AFTER
        // the transaction commits — a rolled-back change must not be pushed to
        // the other views.
        $inventoryCancelId = null;
        $movedPOIds        = [];
        // The journal a reopened voucher leaves behind.
        $deletedJevId      = null;

        DB::transaction(function () use (
            $voucher,
            $request,
            $insertInventory,
            $removeInventory,
            $codes,
            $previousStatus,
            &$inventoryCancelId,
            &$movedPOIds,
            &$deletedJevId
        ) {
            $voucher->cStatus = $request->cStatus;
            $voucher->save();

            if ($insertInventory) {
                $this->receiveInventoryForVoucher($voucher);
            }
            if ($removeInventory) {
                $this->removeInventoryForVoucher($voucher);
            }

            // Reopening a voucher voids the journal it was issued against:
            // the link is dropped and the journal goes with its entries, so
            // the reopened voucher starts from a clean journal. Only a REAL
            // reopen counts — a voucher that was already Active keeps its
            // journal.
            if ($codes['voucherActive'] !== false
                && (string) $request->cStatus === (string) $codes['voucherActive']
                && (string) $previousStatus !== (string) $codes['voucherActive']
            ) {
                $deletedJevId = $this->deleteJevForVoucher(
                    $voucher,
                    (string) $codes['voucherCancelled']
                );
            }

            // Cancelling a voucher voids everything it raised:
            //   · the JEV it was issued against,
            //   · the stock posted under that JEV,
            //   · and — supplier vouchers only — the purchase orders it was
            //     paying, which go back to For Payment so the cart can be
            //     processed again.
            if ($codes['voucherCancelled'] !== false
                && (string) $request->cStatus === (string) $codes['voucherCancelled']
            ) {
                // ✅ A voucher whose goods already arrived cannot be cancelled:
                // the items are in hand, the receipts are posted and the
                // journal behind them is on the books. Checked BEFORE anything
                // is written so a rejected cancellation leaves no trace.
                if ($this->hasArrivedItems($voucher)) {
                    throw ValidationException::withMessages([
                        'inventory' => 'Cannot cancel this voucher: some of the items already arrived and received.',
                    ]);
                }

                $jevCancelled = $this->cancelJevForVoucher(
                    $voucher,
                    (string) $codes['voucherCancelled'],
                    (string) $codes['jevCancelled']
                );

                // Only the rows of a JEV we just took down — a JEV still held
                // alive by another voucher keeps its stock.
                if ($jevCancelled) {
                    $inventoryCancelId = $this->cancelInventoryForVoucher(
                        $voucher,
                        (string) $codes['inventoryCancelled']
                    );
                }

                if ((string) $voucher->cType === (string) $codes['supplierType']) {
                    $movedPOIds = $this->returnPOsToForPayment(
                        $voucher,
                        (string) $codes['forPayment'],
                        (string) $codes['poCancelled']
                    );
                }
            }
        });

        $this->broadcast('status_changed', $voucher);

        if ($deletedJevId) {
            // The journal is gone — tell the other views so their open
            // journal panels close too.
            broadcast(new JevUpdated('deleted', $deletedJevId))->toOthers();
        }

        if ($inventoryCancelId) {
            broadcast(new InventoryUpdated('cancelled', $inventoryCancelId))->toOthers();
        }

        foreach ($movedPOIds as $poId) {
            broadcast(new PurchaseOrderUpdated('status_updated', $poId, (string) $codes['forPayment']))->toOthers();
        }

        // ── Sync linked Purchase Orders' nStatus based on paid/unpaid toggle ──
        // Frontend passes the actual status codes it already has via useKeysLabels,
        // so this stays in sync even if the codes ever change.
        $poStatusForPaymentKey  = $request->input('forPaymentKey');
        $poStatusPendingRcptKey = $request->input('pendingReceiptKey');
        $voucherPaidKey         = $request->input('voucherPaidKey');

        if ($poStatusForPaymentKey !== null && $poStatusPendingRcptKey !== null) {
            $targetPOStatus = (string) $request->cStatus === (string) $voucherPaidKey
                ? $poStatusPendingRcptKey  // Paid → move PO to Pending Receipt
                : $poStatusForPaymentKey;  // Unpaid → move PO back to For Payment

            $linkedPOIds = VoucherSupplier::where('nVoucherId', $voucher->nVoucherId)
                ->pluck('nPurchaseOrderId');

            if ($linkedPOIds->isNotEmpty()) {
                PurchaseOrder::whereIn('nPurchaseOrderId', $linkedPOIds)
                    ->update(['nStatus' => $targetPOStatus]);

                foreach ($linkedPOIds as $poId) {
                    broadcast(new PurchaseOrderUpdated('status_updated', $poId, $targetPOStatus))->toOthers();
                }
            }
        }

        return $voucher;
    }

    /* --------------------------------------------------------------------- */
    /* Inventory / JEV / PO side effects (moved verbatim from the controller) */
    /* --------------------------------------------------------------------- */

    /**
     * The purchase items this voucher pays for.
     *
     * @return \Illuminate\Support\Collection<int, int>
     */
    private function voucherItemIds(Voucher $voucher)
    {
        $voucher->loadMissing(
            'voucher_suppliers.purchase_order.purchaseOrderOptions.purchaseOption'
        );

        return $voucher->voucher_suppliers
            ->flatMap(fn($vs) => $vs->purchase_order?->purchaseOrderOptions ?? [])
            ->map(fn($o) => $o->purchaseOption?->nPurchaseItemId)
            ->filter()
            ->unique()
            ->values();
    }

    /**
     * Did any of this voucher's items already arrive (received into stock) or
     * go out again?
     *
     * A receipt is a real movement: the goods are in hand and the journal
     * behind them is on the books. Once that has happened the voucher cannot
     * be cancelled, and it cannot be marked unpaid either — the stock it paid
     * for is already on the books.
     *
     * Positive quantities are receipts, negative ones are deliveries; both
     * count. 'A' = approved (already on a journal), 'P' = pending journal.
     */
    private function hasArrivedItems(Voucher $voucher): bool
    {
        $itemIds = $this->voucherItemIds($voucher);

        if ($itemIds->isEmpty()) {
            return false;
        }

        return Inventory::whereIn('nPurchaseItemId', $itemIds)
            ->where('nQuantity', '!=', 0)
            ->whereIn('cStatus', ['A', 'P'])
            ->exists();
    }

    private function receiveInventoryForVoucher(Voucher $voucher): void
    {
        $voucher->loadMissing('voucher_suppliers.purchase_order.purchaseOrderOptions.purchaseOption');
        $now = now();

        foreach ($voucher->voucher_suppliers as $vs) {
            foreach ($vs->purchase_order?->purchaseOrderOptions ?? [] as $poOption) {
                $opt = $poOption->purchaseOption;
                if (!$opt) continue;

                // Skip if this voucher's JEV already created the row (re-marking as paid)
                $exists = Inventory::where('nPurchaseItemId', $opt->nPurchaseItemId)
                    ->where('nJEVId', $voucher->nJEVId)
                    ->where('cStatus', 'A')
                    ->exists();
                if ($exists) continue;

                Inventory::create([
                    'nPurchaseItemId' => $opt->nPurchaseItemId,
                    'nJEVId'          => $voucher->nJEVId,
                    'nQuantity'       => (int) $opt->nQuantity,
                    'cStatus'         => 'A',
                    'dtLog'           => $now,
                ]);
            }
        }
    }

    private function removeInventoryForVoucher(Voucher $voucher): void
    {
        // Don't pull stock out from under items that already arrived or went
        // out: the goods are in hand (or already gone out), so the voucher
        // cannot be marked unpaid. This is the same rule the Cancel path
        // uses, and the same one the frontend enforces.
        if ($this->hasArrivedItems($voucher)) {
            throw ValidationException::withMessages([
                'inventory' => 'Cannot mark as unpaid: some of the items already arrived and received.',
            ]);
        }

        if (!$voucher->nJEVId) return;

        $rows = Inventory::where('nJEVId', $voucher->nJEVId)
            ->where('cStatus', 'A')
            ->where('nQuantity', '>', 0)
            ->get(['nInventoryId', 'nPurchaseItemId']);

        if ($rows->isEmpty()) return;

        Inventory::whereIn('nInventoryId', $rows->pluck('nInventoryId'))->delete();
    }

    /**
     * Cancelling a voucher takes the JEV raised for it down with it — the
     * entries only make sense while the voucher that justifies them exists,
     * and leaving the JEV Active/Pending would keep a dead journal on the
     * books (it would still show up as the voucher's JEV everywhere else).
     *
     * tblvouchers points at tbljevs, so one JEV can be shared by more than one
     * voucher: it is only cancelled once no other LIVE voucher still points at
     * it — the same "only when nothing else needs it" rule
     * PurchaseOrderController::cancelInventoryForPOs() applies to stock.
     *
     * Returns true when the JEV is this voucher's to unwind — it was
     * cancelled here, or already was — and false when it is left alone. The
     * caller uses that to decide whether the stock behind it may go too.
     */
    private function cancelJevForVoucher(
        Voucher $voucher,
        string $voucherCancelledKey,
        string $jevCancelledKey
    ): bool {
        if (!$voucher->nJEVId || $jevCancelledKey === '') return false;

        $stillInUse = Voucher::where('nJEVId', $voucher->nJEVId)
            ->where('nVoucherId', '!=', $voucher->nVoucherId)
            ->where(fn ($q) => $q->where('cStatus', '!=', $voucherCancelledKey)
                ->orWhereNull('cStatus'))
            ->exists();

        if ($stillInUse) return false;

        Jev::where('nJEVId', $voucher->nJEVId)
            ->where(fn ($q) => $q->where('cStatus', '!=', $jevCancelledKey)
                ->orWhereNull('cStatus'))
            ->update(['cStatus' => $jevCancelledKey]);

        return true;
    }

    /**
     * The voucher's stock goes down with it: every inventory row raised under
     * its JEV flips to Cancelled. All of the JEV's rows move together — the
     * receipts it created and any delivery that inherited the same journal —
     * so an item is never left holding half of an entry. Nothing is deleted,
     * so the receipt history survives with a Cancelled stamp and the batch can
     * be received again later.
     *
     * Rows are found by nJEVId (inventory carries no voucher column), which is
     * why this only ever runs for a JEV the caller just cancelled — batches
     * with nJEVId still null belong to the purchase order, not the voucher.
     *
     * Returns the id of the row that changed (for broadcasting), or null when
     * there was nothing to cancel.
     */
    private function cancelInventoryForVoucher(Voucher $voucher, string $cancelledKey): ?int
    {
        if (!$voucher->nJEVId || $cancelledKey === '') return null;

        $rows = Inventory::where('nJEVId', $voucher->nJEVId)
            ->where(fn ($q) => $q->where('cStatus', '!=', $cancelledKey)
                ->orWhereNull('cStatus'))
            ->get(['nInventoryId']);

        if ($rows->isEmpty()) return null;

        Inventory::whereIn('nInventoryId', $rows->pluck('nInventoryId'))
            ->update(['cStatus' => $cancelledKey]);

        return (int) $rows->first()->nInventoryId;
    }

    /**
     * A supplier voucher exists to pay its purchase orders, so cancelling it
     * hands them back: every linked PO returns to "For Payment" and waits to be
     * paid again. A PO the user already cancelled by hand stays Cancelled, and
     * one already sitting on For Payment is not touched — so an unpaid voucher
     * cancelling changes nothing.
     *
     * Returns the ids that actually moved so changeStatus() can announce them
     * once the transaction has committed.
     */
    private function returnPOsToForPayment(
        Voucher $voucher,
        string $forPaymentKey,
        string $poCancelledKey
    ): array {
        if ($forPaymentKey === '') return [];

        $linkedPOIds = VoucherSupplier::where('nVoucherId', $voucher->nVoucherId)
            ->pluck('nPurchaseOrderId')
            ->filter()
            ->unique()
            ->values();

        if ($linkedPOIds->isEmpty()) return [];

        $toMove = PurchaseOrder::whereIn('nPurchaseOrderId', $linkedPOIds)
            ->where('nStatus', '!=', $forPaymentKey)
            ->when(
                $poCancelledKey !== '',
                fn ($q) => $q->where('nStatus', '!=', $poCancelledKey)
            )
            ->pluck('nPurchaseOrderId');

        if ($toMove->isEmpty()) return [];

        PurchaseOrder::whereIn('nPurchaseOrderId', $toMove)
            ->update(['nStatus' => $forPaymentKey]);

        return $toMove->values()->all();
    }

    /**
     * Reopening a voucher throws its journal away.
     *
     * A reopened voucher is being worked on again, so the journal it was
     * issued against no longer describes it: the voucher's link to it is
     * dropped (nJEVId → null) and the journal goes with its entries.
     *
     * tblvouchers points at tbljevs, so one journal can be shared by more
     * than one voucher — it is only deleted once no other LIVE voucher still
     * points at it. A shared journal keeps its entries and the voucher that
     * still holds it keeps working; only the reopened voucher's own link is
     * dropped.
     *
     * Returns the id of the journal that was deleted (for broadcasting), or
     * null when there was nothing to remove.
     */
    private function deleteJevForVoucher(
        Voucher $voucher,
        string $voucherCancelledKey
    ): ?int {
        if (!$voucher->nJEVId) return null;

        $jevId = (int) $voucher->nJEVId;

        // Another live voucher still holds this journal — leave it alone.
        $stillInUse = Voucher::where('nJEVId', $jevId)
            ->where('nVoucherId', '!=', $voucher->nVoucherId)
            ->where(fn ($q) => $q->where('cStatus', '!=', $voucherCancelledKey)
                ->orWhereNull('cStatus'))
            ->exists();

        if ($stillInUse) {
            // Only this voucher's link is dropped; the journal lives on for
            // the voucher that still points at it.
            $voucher->nJEVId = null;
            $voucher->save();
            return null;
        }

        // The entries go first — the journal's rows are what it holds.
        JevEntries::where('nJEVId', $jevId)->delete();
        Jev::where('nJEVId', $jevId)->delete();

        $voucher->nJEVId = null;
        $voucher->save();

        return $jevId;
    }

    /**
     * The status codes this flow reacts to, pulled straight from
     * config/mappings.php — the file /mappings serves to the frontend, so the
     * API and the UI can never disagree about what a code means. A lookup that
     * fails comes back as `false` and every caller guards for it.
     */
    private function statusCodes(): array
    {
        return [
            'voucherCancelled'   => array_search('Cancelled', config('mappings.voucher_status', []), true),
            'voucherActive'      => array_search('Active', config('mappings.voucher_status', []), true),
            'jevCancelled'       => array_search('Cancelled', config('mappings.jev_status', []), true),
            'inventoryCancelled' => array_search('Cancelled', config('mappings.inventory_status', []), true),
            'forPayment'         => array_search('For Payment', config('mappings.item_purchasing_status', []), true),
            'poCancelled'        => array_search('Cancelled', config('mappings.item_purchasing_status', []), true),
            'supplierType'       => array_search('Supplier', config('mappings.voucher_type', []), true),
        ];
    }
}
