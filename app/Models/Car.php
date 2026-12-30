<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Car extends Model
{
    protected $table = 'cars';

    protected $fillable = [
        'category_id',
        'brand',
        'model',
        'year',
        'color',
        'plate_number',
        'transmission',
        'fuel_type',
        'seats',
        'odometer',
        'daily_rate',
        'status',
        'status_note',
        'photo_path',
        'description',
    ];

    // Relasi ke kategori mobil
    public function category(): BelongsTo
    {
        return $this->belongsTo(CarCategory::class, 'category_id');
    }

    // Relasi ke booking mobil
    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class, 'car_id');
    }
}
