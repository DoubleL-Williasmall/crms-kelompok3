<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\RentalTransaction;
use App\Models\Notification;
use App\Models\Car;
use App\Services\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class RentalTransactionController extends Controller
{
    // Menampilkan daftar transaksi rental
    public function index(Request $request)
    {
        $validator = validator($request->all(), [
            'status' => ['nullable', 'in:ACTIVE,COMPLETED,LATE'],
            'date_from' => ['nullable', 'date'],
            'date_to' => ['nullable', 'date', 'after_or_equal:date_from'],
            'search' => ['nullable', 'string', 'max:100'],
            'today' => ['nullable', 'boolean'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        if ($validator->fails()) {
            return ApiResponse::error(
                'Filter transaksi tidak valid.',
                $validator->errors()->toArray(),
                422
            );
        }

        $query = RentalTransaction::with([
            'booking.customer',
            'booking.car',
            'staff',
            'returnRecord',
        ]);

        if ($request->status === 'LATE') {
            $query->where('status', 'ACTIVE')
                ->whereHas('booking', function ($q) {
                    $q->where('end_at', '<', now());
                });
        } elseif ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('date_from')) {
            $query->whereDate('pickup_at', '>=', $request->date_from);
        }

        if ($request->filled('date_to')) {
            $query->whereDate('pickup_at', '<=', $request->date_to);
        }

        if ($request->boolean('today')) {
            $query->whereDate('pickup_at', today());
        }

        if ($request->filled('search')) {
            $search = $request->search;

            $query->where(function ($q) use ($search) {
                $q->where('transaction_code', 'like', "%{$search}%")
                    ->orWhereHas('booking', function ($bookingQuery) use ($search) {
                        $bookingQuery->where(
                            'booking_code',
                            'like',
                            "%{$search}%"
                        )->orWhereHas('customer', function ($customerQuery) use ($search) {
                            $customerQuery->where(
                                'name',
                                'like',
                                "%{$search}%"
                            );
                        })->orWhereHas('car', function ($carQuery) use ($search) {
                            $carQuery->where(
                                'plate_number',
                                'like',
                                "%{$search}%"
                            );
                        });
                    });
            });
        }

        $transactions = $query
            ->orderByDesc('pickup_at')
            ->paginate($request->integer('per_page', 10));

        $transactions->getCollection()->transform(
            function ($transaction) {
                $transaction->display_status =
                    $transaction->status === 'ACTIVE'
                    && $transaction->booking
                    && $transaction->booking->end_at < now()
                        ? 'LATE'
                        : $transaction->status;

                return $transaction;
            }
        );

        return ApiResponse::success(
            'Daftar transaksi rental berhasil diambil.',
            $transactions
        );
    }

    // Menampilkan detail transaksi rental
    public function show(string $id)
    {
        $transaction = RentalTransaction::with([
            'booking.customer',
            'booking.car',
            'booking.payments.recorder',
            'staff',
            'returnRecord.staff',
        ])->find($id);

        if (!$transaction) {
            return ApiResponse::error(
                'Transaksi rental tidak ditemukan.',
                [],
                404
            );
        }

        $transaction->display_status =
            $transaction->status === 'ACTIVE'
            && $transaction->booking
            && $transaction->booking->end_at < now()
                ? 'LATE'
                : $transaction->status;

        return ApiResponse::success(
            'Detail transaksi rental berhasil diambil.',
            $transaction
        );
    }

    // Menambahkan atau memperbarui catatan Admin
    public function updateAdminNotes(Request $request, string $id)
    {
        $validator = validator($request->all(), [
            'admin_notes' => ['required', 'string', 'max:1000'],
        ]);

        if ($validator->fails()) {
            return ApiResponse::error(
                'Catatan Admin tidak valid.',
                $validator->errors()->toArray(),
                422
            );
        }

        return DB::transaction(function () use ($request, $id) {
            $transaction = RentalTransaction::lockForUpdate()->find($id);

            if (!$transaction) {
                return ApiResponse::error(
                    'Transaksi rental tidak ditemukan.',
                    [],
                    404
                );
            }

            $booking = Booking::lockForUpdate()
                ->find($transaction->booking_id);

            if (!$booking) {
                return ApiResponse::error(
                    'Booking untuk transaksi ini tidak ditemukan.',
                    [],
                    404
                );
            }

            $booking->admin_notes = $request->admin_notes;
            $booking->save();

            return ApiResponse::success(
                'Catatan Admin berhasil disimpan.',
                [
                    'rental_transaction_id' => $transaction->id,
                    'booking_id' => $booking->id,
                    'admin_notes' => $booking->admin_notes,
                ]
            );
        });
    }

    // Memproses serah terima mobil (PICKUP)
    public function pickup(Request $request, string $bookingId)
    {
        $validator = validator($request->all(), [
            'identity_verified' => ['required', 'accepted'],
            'odometer_out' => ['required', 'integer', 'min:0'],
            'fuel_level_out' => ['required', 'integer', 'between:0,8'],
            'condition_notes' => ['nullable', 'string', 'max:500'],
        ]);

        if ($validator->fails()) {
            return ApiResponse::error(
                'Data pickup tidak valid.',
                $validator->errors()->toArray(),
                422
            );
        }

        return DB::transaction(function () use ($request, $bookingId) {
            $booking = Booking::lockForUpdate()->find($bookingId);

            if (!$booking) {
                return ApiResponse::error(
                    'Booking tidak ditemukan.',
                    [],
                    404
                );
            }

            if ($booking->status !== 'CONFIRMED') {
                return ApiResponse::error(
                    'Pickup hanya dapat dilakukan pada booking yang sudah dikonfirmasi.',
                    [],
                    422
                );
            }

            if ($booking->payment_status !== 'PAID') {
                return ApiResponse::error(
                    'Booking harus lunas sebelum pickup.',
                    [],
                    422
                );
            }

            if (RentalTransaction::where('booking_id', $booking->id)->exists()) {
                return ApiResponse::error(
                    'Transaksi rental untuk booking ini sudah tersedia.',
                    [],
                    409
                );
            }

            $car = Car::lockForUpdate()->find($booking->car_id);

            if (!$car || $car->status !== 'AVAILABLE') {
                return ApiResponse::error(
                    'Mobil tidak tersedia untuk pickup.',
                    [],
                    409
                );
            }

            if ((int) $request->odometer_out < (int) $car->odometer) {
                return ApiResponse::error(
                    'Odometer pickup tidak boleh lebih kecil dari odometer terakhir mobil.',
                    [],
                    422
                );
            }

            $transaction = RentalTransaction::create([
                'transaction_code' => 'RNT-' . strtoupper(Str::random(12)),
                'booking_id' => $booking->id,
                'staff_id' => $request->user()->id,
                'status' => 'ACTIVE',
                'identity_verified' => true,
                'pickup_at' => now(),
                'odometer_out' => $request->odometer_out,
                'fuel_level_out' => $request->fuel_level_out,
                'condition_notes' => $request->condition_notes,
            ]);

            $booking->status = 'PICKED_UP';
            $booking->save();

            $car->status = 'RENTED';
            $car->save();

            Notification::create([
                'user_id' => $booking->customer_id,
                'booking_id' => $booking->id,
                'type' => 'PICKUP_' . $transaction->id,
                'title' => 'Mobil Berhasil Diserahkan',
                'message' => 'Mobil untuk booking '
                    . $booking->booking_code
                    . ' telah diserahkan kepada Customer.',
            ]);

            return ApiResponse::success(
                'Pickup mobil berhasil diproses.',
                [
                    'rental_transaction' => $transaction,
                    'booking_status' => $booking->status,
                    'car_status' => $car->status,
                ],
                [],
                201
            );
        });
    }
}
