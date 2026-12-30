<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Booking extends Model
{
    protected $table = 'bookings';

    protected $fillable = [
        'booking_code',
        'customer_id',
        'car_id',
        'start_at',
        'end_at',
        'duration_days',
        'daily_rate',
        'total_amount',
        'status',
        'payment_status',
        'notes',
        'cancel_reason',
        'cancel_fee',
        'admin_notes',
    ];

    public function car(): BelongsTo
    {
        return $this->belongsTo(Car::class, 'car_id');
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'customer_id');
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class, 'booking_id');
    }

    public function rentalTransaction(): HasOne
    {
        return $this->hasOne(RentalTransaction::class, 'booking_id');
    }
}