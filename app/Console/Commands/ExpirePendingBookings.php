<?php

namespace App\Console\Commands;

use App\Models\Booking;
use App\Models\Notification;
use Carbon\Carbon;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class ExpirePendingBookings extends Command
{
    protected $signature = 'bookings:expire-pending';

    protected $description = 'Mengubah booking PENDING yang terlewat menjadi EXPIRED';

    public function handle(): int
    {
        $now = Carbon::now('Asia/Jakarta');

        $bookingIds = Booking::where('status', 'PENDING')
            ->where('start_at', '<=', $now)
            ->pluck('id');

        $expiredCount = 0;

        foreach ($bookingIds as $bookingId) {
            $expired = DB::transaction(function () use (
                $bookingId,
                $now
            ) {
                $booking = Booking::lockForUpdate()
                    ->find($bookingId);

                if (
                    !$booking
                    || $booking->status !== 'PENDING'
                    || Carbon::parse(
                        $booking->start_at,
                        'Asia/Jakarta'
                    )->gt($now)
                ) {
                    return false;
                }

                $totalPaid = (int) $booking->payments()
                    ->where('type', 'PAYMENT')
                    ->sum('amount');

                $totalRefunded = (int) $booking->payments()
                    ->where('type', 'REFUND')
                    ->sum('amount');

                $booking->status = 'EXPIRED';
                $booking->cancel_fee = 0;

                if ($totalPaid > $totalRefunded) {
                    $booking->payment_status = 'REFUND_PENDING';
                } elseif ($totalRefunded > 0) {
                    $booking->payment_status = 'REFUNDED';
                } else {
                    $booking->payment_status = 'UNPAID';
                }

                $booking->save();

                Notification::firstOrCreate(
                    [
                        'user_id' => $booking->customer_id,
                        'booking_id' => $booking->id,
                        'type' => 'BOOKING_EXPIRED',
                    ],
                    [
                        'title' => 'Booking Kedaluwarsa',
                        'message' => 'Booking '
                            . $booking->booking_code
                            . ' kedaluwarsa karena belum diproses '
                            . 'sebelum jadwal mulai.',
                    ]
                );

                return true;
            });

            if ($expired) {
                $expiredCount++;
            }
        }

        $this->info(
            "Berhasil memproses {$expiredCount} booking kedaluwarsa."
        );

        return self::SUCCESS;
    }
}
