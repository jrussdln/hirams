<?php

namespace App\Models;

use App\Models\DirectCostOptions;
use Illuminate\Database\Eloquent\Model;

class DirectCost extends Model
{
    protected $table = 'tbldirectcosts';
    protected $primaryKey = 'nDirectCostID';
    public $timestamps = false;

    protected $fillable = [
        'nTransactionID',
        'nDirectCostOptionID',
        'nVoucherID',
        'dAmount',
        'cStatus'
    ];

    protected $casts = [
        'nVoucherID' => 'integer',
        'dAmount' => 'float',
    ];

    /*
    |--------------------------------------------------------------------------
    | Relationships
    |--------------------------------------------------------------------------
    */

    public function option()
    {
        return $this->belongsTo(
            DirectCostOptions::class,
            'nDirectCostOptionID',
            'nDirectCostOptionID'
        );
    }

    public function voucher()
    {
        return $this->belongsTo(
            Voucher::class,
            'nVoucherID',
            'nVoucherId'
        );
    }

    // The transaction this cost line is charged to.
    public function transaction()
    {
        return $this->belongsTo(
            Transactions::class,
            'nTransactionID',
            'nTransactionId'
        );
    }
}
