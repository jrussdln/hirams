<?php

namespace App\Http\Requests\Inventory;

use App\Http\Requests\ApiRequest;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Http\Exceptions\HttpResponseException;

class ClearJevRequest extends ApiRequest
{
    protected string $entityName       = 'JEV';
    protected string $failedMessageKey = 'update_failed';

    public function rules(): array
    {
        return [
            'ids'     => 'required|array|min:1',
            'ids.*'   => 'integer',
        ];
    }

    /**
     * Same 422 envelope as BulkCreateJevRequest — the stock ApiRequest
     * failure path renders a 500 envelope, wrong for a bad payload.
     */
    protected function failedValidation(Validator $validator)
    {
        throw new HttpResponseException(response()->json([
            'message' => 'Validation failed',
            'errors'  => $validator->errors(),
        ], 422));
    }
}
