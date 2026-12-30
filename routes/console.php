<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Booking PENDING kedaluwarsa otomatis setiap 5 menit
Schedule::command('bookings:expire-pending')
    ->everyFiveMinutes()
    ->withoutOverlapping();

// Pengingat pickup dan pengembalian rental H-1 setiap 5 menit
Schedule::command('app:send-rental-reminders')
    ->everyFiveMinutes()
    ->withoutOverlapping();
