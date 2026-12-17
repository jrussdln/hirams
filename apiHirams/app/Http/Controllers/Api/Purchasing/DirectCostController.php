<?php

namespace App\Http\Controllers\Api\Purchasing;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\DirectCost\StoreDirectCostRequest;
use App\Http\Requests\DirectCost\UpdateDirectCostRequest;
use App\Services\Purchasing\DirectCostService;
use Illuminate\Http\Request;

/**
 * Legacy-shape controller: no try/catch and no return types on purpose —
 * raw models and the { success, directCosts, totalEWT } payload must stay
 * byte-identical, so nothing is wrapped in the modern envelope.
 */
class DirectCostController extends ApiController
{
    public function __construct(private readonly DirectCostService $service)
    {
    }

    public function index(Request $request)
    {
        $result = $this->service->costsWithTotalEWT(
            $request->nTransactionID,
            $request->boolean('withEWT')
        );

        return response()->json([
            'success'     => true,
            'directCosts' => $result['directCosts'],
            'totalEWT'    => $result['totalEWT'],
        ]);
    }

    /**
     * The status of a direct-cost line follows the caller's role, not a value
     * sent by the client: management's line is Active (A), everyone else's is
     * Pending (P). Both letters come from config('mappings.direct_cost_status')
     * — the same map the frontend reads to print the label — so API and UI
     * cannot drift apart.
     */
    private function statusForCaller(Request $request): string
    {
        return $this->isManagement($request)
            ? $this->statusCode('Active', 'A')
            : $this->statusCode('Pending', 'P');
    }

    /** Letter for a label in config('mappings.direct_cost_status'). */
    private function statusCode(string $label, string $fallback): string
    {
        $map = config('mappings.direct_cost_status', []);

        return (string) (array_search($label, $map, true) ?: $fallback);
    }

    /** Same definition as the client: first two user_types are management. */
    private function isManagement(Request $request): bool
    {
        $managementTypes = array_slice(
            array_keys(config('mappings.user_types', [])),
            0,
            2
        );
        $callerType = (string) ($request->user()?->cUserType ?? '');

        return in_array($callerType, $managementTypes, true);
    }

    public function store(StoreDirectCostRequest $request)
    {
        $data = array_merge($request->validated(), [
            'cStatus' => $this->statusForCaller($request),
        ]);

        return $this->service->create($data);
    }

    public function show($id)
    {
        return $this->service->findWithOptions($id);
    }

    public function update(UpdateDirectCostRequest $request, $id)
    {
        $data = $request->validated();
        $current = $this->service->find($id);

        // A non-management edit that RAISES the amount above the last recorded
        // (approved) amount sends the line back to Pending for approval.
        // Lowering it — and any management edit — keeps the current status.
        if (
            ! $this->isManagement($request) &&
            (float) ($data['dAmount'] ?? 0) > (float) $current->dAmount
        ) {
            $data['cStatus'] = $this->statusCode('Pending', 'P');
        }

        return $this->service->update($id, $data);
    }

    /**
     * Approve one pending direct-cost line. Management only — the Approve
     * button on the modal's pending rows calls this.
     */
    public function approve(Request $request, $id)
    {
        if (! $this->isManagement($request)) {
            return response()->json([
                'message' => 'Only management can approve direct costs.',
            ], 403);
        }

        $cost = $this->service->updateStatus(
            (int) $id,
            $this->statusCode('Active', 'A')
        );

        return response()->json([
            'message'   => 'Direct cost approved.',
            'directCost' => $cost,
        ]);
    }

    /**
     * Attach the voucher created from an active direct-cost row.
     */
    public function linkVoucher(Request $request, $id)
    {
        $data = $request->validate([
            'nVoucherID' => 'required|integer|exists:tblvouchers,nVoucherId',
        ]);

        return response()->json(
            $this->service->update((int) $id, [
                'nVoucherID' => $data['nVoucherID'],
            ])
        );
    }

    public function destroy($id)
    {
        $this->service->delete($id);

        return response()->json(['message' => 'Deleted']);
    }
}
