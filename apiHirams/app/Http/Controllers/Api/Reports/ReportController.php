<?php

namespace App\Http\Controllers\Api\Reports;

use App\Http\Controllers\Api\ApiController;
use App\Models\SqlErrors;
use App\Services\Reports\ReportService;
use Exception;
use Illuminate\Http\JsonResponse;

class ReportController extends ApiController
{
    public function __construct(private readonly ReportService $service)
    {
    }

    /**
     * Management Reports → Sales → Top Grossing.
     *
     * Clients are grouped by client + office and ranked by their summed
     * collected amount. See ReportService::topGrossingClients().
     */
    public function topGrossingClients(): JsonResponse
    {
        try {
            $data = $this->service->topGrossingClients();

            return response()->json([
                'message' => __('messages.retrieve_success', ['name' => 'Top grossing clients']),
                'clients' => $data['clients'],
                'summary' => $data['summary'],
            ]);
        } catch (Exception $e) {
            SqlErrors::create([
                'dtDate'   => now(),
                'strError' => "Error retrieving top grossing clients: " . $e->getMessage(),
            ]);

            return response()->json([
                'message' => 'Failed to retrieve top grossing clients',
                'error'   => $e->getMessage(),
            ], 500);
        }
    }
}
