<?php

namespace App\Console\Commands;

use App\Models\Booking;
use App\Models\RentalTransaction;
use App\Models\Notification;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

#[Signature('app:send-rental-reminders')]
#[Description('Mengirim pengingat pickup, pengembalian, dan overdue rental')]
class SendRentalReminders extends Command
{
    public function handle()
    {
        $now = Carbon::now('Asia/Jakarta');

        $startWindow = $now->copy()->addHours(23)->addMinutes(55);
        $endWindow = $now->copy()->addHours(24);

        // 1. PENGINGAT PICKUP H-1
        $bookings = Booking::where('status', 'CONFIRMED')
            ->where('start_at', '>', $startWindow)
            ->where('start_at', '<=', $endWindow)
            ->get();

        foreach ($bookings as $booking) {
            Notification::firstOrCreate(
                [
                    'user_id' => $booking->customer_id,
                    'booking_id' => $booking->id,
                    'type' => 'PICKUP_REMINDER_H1',
                ],
                [
                    'title' => 'Pengingat Jadwal Pickup',
                    'message' => 'Jadwal pengambilan mobil untuk booking '
                        . $booking->booking_code . ' adalah besok.',
                ]
            );
        }

        // 2. PENGINGAT PENGEMBALIAN H-1
        $transactions = RentalTransaction::with('booking')
            ->where('status', 'ACTIVE')
            ->whereHas('booking', function ($query) use ($startWindow, $endWindow) {
                $query->where('end_at', '>', $startWindow)
                    ->where('end_at', '<=', $endWindow);
            })
            ->get();

        foreach ($transactions as $transaction) {
            $booking = $transaction->booking;

            if (!$booking) {
                continue;
            }

            Notification::firstOrCreate(
                [
                    'user_id' => $booking->customer_id,
                    'booking_id' => $booking->id,
                    'type' => 'RETURN_REMINDER_H1',
                ],
                [
                    'title' => 'Pengingat Pengembalian Mobil',
                    'message' => 'Jadwal pengembalian mobil untuk booking '
                        . $booking->booking_code . ' adalah besok.',
                ]
            );
        }

        // 3. NOTIFIKASI RENTAL TERLAMBAT (OVERDUE)
        $overdueTransactions = RentalTransaction::with('booking')
            ->where('status', 'ACTIVE')
            ->whereHas('booking', function ($query) use ($now) {
                $query->where('end_at', '<', $now);
            })
            ->get();

        $admins = User::where('role', 'ADMIN')->get();

        foreach ($overdueTransactions as $transaction) {
            $booking = $transaction->booking;

            if (!$booking) {
                continue;
            }

            $message = 'Rental dengan kode booking '
                . $booking->booking_code
                . ' telah melewati batas waktu pengembalian.';

            // Notifikasi kepada Customer
            Notification::firstOrCreate(
                [
                    'user_id' => $booking->customer_id,
                    'booking_id' => $booking->id,
                    'type' => 'RENTAL_OVERDUE_CUSTOMER',
                ],
                [
                    'title' => 'Pengembalian Rental Terlambat',
                    'message' => $message,
                ]
            );

            // Notifikasi kepada Staff yang menangani transaksi
            if ($transaction->staff_id) {
                Notification::firstOrCreate(
                    [
                        'user_id' => $transaction->staff_id,
                        'booking_id' => $booking->id,
                        'type' => 'RENTAL_OVERDUE_STAFF',
                    ],
                    [
                        'title' => 'Rental Terlambat',
                        'message' => $message,
                    ]
                );
            }

            // Notifikasi kepada seluruh Admin
            foreach ($admins as $admin) {
                Notification::firstOrCreate(
                    [
                        'user_id' => $admin->id,
                        'booking_id' => $booking->id,
                        'type' => 'RENTAL_OVERDUE_ADMIN',
                    ],
                    [
                        'title' => 'Rental Terlambat',
                        'message' => $message,
                    ]
                );
            }
        }

        $this->info('Pemeriksaan pengingat dan overdue berhasil.');

        return Command::SUCCESS;
    }
}
