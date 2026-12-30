<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ReturnRecord extends Model
{
    protected $table = 'returns';

    const UPDATED_AT = null;

    protected $fillable = [
        'rental_transaction_id',
        'staff_id',
        'returned_at',
        'odometer_in',
        'fuel_level_in',
        'condition_notes',
        'late_fee',
        'damage_fee',
        'fuel_fee',
    ];

    protected function casts(): array
    {
        return [
            'returned_at' => 'datetime',
            'odometer_in' => 'integer',
            'fuel_level_in' => 'integer',
            'late_fee' => 'integer',
            'damage_fee' => 'integer',
            'fuel_fee' => 'integer',
            'created_at' => 'datetime',
        ];
    }

    public function rentalTransaction(): BelongsTo
    {
        return $this->belongsTo(
            RentalTransaction::class,
            'rental_transaction_id'
        );
    }

    public function staff(): BelongsTo
    {
        return $this->belongsTo(User::class, 'staff_id');
    }
}