<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class RentalTransaction extends Model
{
    protected $table = 'rental_transactions';

    const UPDATED_AT = null;

    protected $fillable = [
        'transaction_code',
        'booking_id',
        'staff_id',
        'status',
        'identity_verified',
        'pickup_at',
        'odometer_out',
        'fuel_level_out',
        'condition_notes',
    ];

    protected function casts(): array
    {
        return [
            'identity_verified' => 'boolean',
            'pickup_at' => 'datetime',
            'odometer_out' => 'integer',
            'fuel_level_out' => 'integer',
            'created_at' => 'datetime',
        ];
    }

    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class, 'booking_id');
    }

    public function staff(): BelongsTo
    {
        return $this->belongsTo(User::class, 'staff_id');
    }

    public function returnRecord(): HasOne
    {
        return $this->hasOne(ReturnRecord::class, 'rental_transaction_id');
    }
}