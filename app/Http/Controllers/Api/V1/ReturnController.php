<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Car;
use App\Models\Notification;
use App\Models\ReturnRecord;
use App\Models\RentalTransaction;
use App\Models\User;
use App\Services\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class ReturnController extends Controller
{
    // Menghitung denda keterlambatan berdasarkan BR-15
    private function calculateLateFee(
        Carbon $endAt,
        Carbon $returnedAt,
        int $dailyRate
    ): int {
        $lateMinutes = max(
            0,
            (int) $endAt->diffInMinutes($returnedAt, false)
        );

        if ($lateMinutes <= 60) {
            return 0;
        }

        $fullDays = intdiv($lateMinutes, 1440);
        $remainingMinutes = $lateMinutes % 1440;
        $remainingHours = (int) ceil($remainingMinutes / 60);

        $extraFee = min(
            $remainingHours * ($dailyRate * 0.10),
            $dailyRate
        );

        return (int) round(
            ($fullDays * $dailyRate) + $extraFee
        );
    }

    // Menghitung ulang status pembayaran setelah return
    private function updatePaymentStatus(Booking $booking): void
    {
        $return = $booking->rentalTransaction?->returnRecord;

        $totalBill = (int) $booking->total_amount
            + (int) ($return?->late_fee ?? 0)
            + (int) ($return?->damage_fee ?? 0)
            + (int) ($return?->fuel_fee ?? 0);

        $paid = (int) $booking->payments()
            ->where('type', 'PAYMENT')
            ->sum('amount');

        $refunded = (int) $booking->payments()
            ->where('type', 'REFUND')
            ->sum('amount');

        $netPaid = $paid - $refunded;

        if ($totalBill === 0 && $netPaid === 0 && $refunded > 0) {
            $booking->payment_status = 'REFUNDED';
        } elseif ($netPaid > $totalBill) {
            $booking->payment_status = 'REFUND_PENDING';
        } elseif ($netPaid === $totalBill && $totalBill > 0) {
            $booking->payment_status = 'PAID';
        } elseif ($netPaid > 0) {
            $booking->payment_status = 'PARTIAL';
        } else {
            $booking->payment_status = 'UNPAID';
        }

        $booking->save();
    }

    // Memproses pengembalian mobil
    public function store(Request $request, string $bookingId)
    {
        $validator = validator($request->all(), [
            'odometer_in' => ['required', 'integer', 'min:0'],
            'fuel_level_in' => ['required', 'integer', 'between:0,8'],
            'condition_notes' => ['nullable', 'string', 'max:500'],
            'damage_fee' => ['nullable', 'integer', 'min:0'],
            'fuel_fee' => ['nullable', 'integer', 'min:0'],
            'car_status' => [
                'required',
                'in:AVAILABLE,MAINTENANCE',
            ],
        ]);

        $validator->after(function ($validator) use ($request) {
            $damageFee = (int) $request->input('damage_fee', 0);
            $fuelFee = (int) $request->input('fuel_fee', 0);

            if (
                ($damageFee > 0 || $fuelFee > 0)
                && !$request->filled('condition_notes')
            ) {
                $validator->errors()->add(
                    'condition_notes',
                    'Catatan kondisi wajib diisi jika ada biaya kerusakan atau bahan bakar.'
                );
            }
        });

        if ($validator->fails()) {
            return ApiResponse::error(
                'Data pengembalian tidak valid.',
                $validator->errors()->toArray(),
                422
            );
        }

        return DB::transaction(function () use ($request, $bookingId) {
            $booking = Booking::with('rentalTransaction.returnRecord')
                ->lockForUpdate()
                ->find($bookingId);

            if (!$booking) {
                return ApiResponse::error(
                    'Booking tidak ditemukan.',
                    [],
                    404
                );
            }

            if ($booking->status !== 'PICKED_UP') {
                return ApiResponse::error(
                    'Pengembalian hanya dapat dilakukan untuk booking yang sudah pickup.',
                    [],
                    422
                );
            }

            $rental = RentalTransaction::where(
                'booking_id',
                $booking->id
            )->lockForUpdate()->first();

            if (!$rental || $rental->status !== 'ACTIVE') {
                return ApiResponse::error(
                    'Transaksi rental aktif tidak ditemukan.',
                    [],
                    404
                );
            }

            if ($rental->returnRecord) {
                return ApiResponse::error(
                    'Mobil untuk booking ini sudah dikembalikan.',
                    [],
                    409
                );
            }

            if ((int) $request->odometer_in < (int) $rental->odometer_out) {
                return ApiResponse::error(
                    'Odometer pengembalian tidak boleh lebih kecil dari odometer pickup.',
                    [],
                    422
                );
            }

            $returnedAt = Carbon::now('Asia/Jakarta');

            $pickupAt = Carbon::parse(
                $rental->pickup_at,
                'Asia/Jakarta'
            );

            if ($returnedAt->lessThan($pickupAt)) {
                return ApiResponse::error(
                    'Waktu pengembalian tidak boleh sebelum waktu pickup.',
                    [],
                    422
                );
            }

            $endAt = Carbon::parse(
                $booking->end_at,
                'Asia/Jakarta'
            );

            $lateFee = $this->calculateLateFee(
                $endAt,
                $returnedAt,
                (int) $booking->daily_rate
            );

            $damageFee = (int) ($request->damage_fee ?? 0);
            $fuelFee = (int) ($request->fuel_fee ?? 0);

            $return = ReturnRecord::create([
                'rental_transaction_id' => $rental->id,
                'staff_id' => $request->user()->id,
                'returned_at' => $returnedAt,
                'odometer_in' => $request->odometer_in,
                'fuel_level_in' => $request->fuel_level_in,
                'condition_notes' => $request->condition_notes,
                'late_fee' => $lateFee,
                'damage_fee' => $damageFee,
                'fuel_fee' => $fuelFee,
            ]);

            $rental->status = 'COMPLETED';
            $rental->save();

            $booking->status = 'COMPLETED';
            $booking->save();

            $car = Car::lockForUpdate()->find($booking->car_id);

            if (!$car) {
                throw new \RuntimeException(
                    'Mobil untuk transaksi ini tidak ditemukan.'
                );
            }

            $car->odometer = $request->odometer_in;
            $car->status = $request->car_status;
            $car->save();

            // Notifikasi otomatis kepada Admin jika mobil masuk MAINTENANCE
            if ($car->status === 'MAINTENANCE') {
                $admins = User::where('role', 'ADMIN')->get();

                foreach ($admins as $admin) {
                    Notification::firstOrCreate(
                        [
                            'user_id' => $admin->id,
                            'booking_id' => $booking->id,
                            'type' => 'CAR_MAINTENANCE_' . $car->id,
                        ],
                        [
                            'title' => 'Mobil Masuk Maintenance',
                            'message' => 'Mobil '
                                . $car->brand . ' ' . $car->model
                                . ' dengan nomor polisi '
                                . $car->plate_number
                                . ' masuk ke status MAINTENANCE setelah pengembalian booking '
                                . $booking->booking_code . '.',
                        ]
                    );
                }
            }

            $booking->setRelation(
                'rentalTransaction',
                $rental->load('returnRecord')
            );

            $this->updatePaymentStatus($booking);

            // Notifikasi kepada Customer setelah pengembalian
            Notification::create([
                'user_id' => $booking->customer_id,
                'booking_id' => $booking->id,
                'type' => 'RETURN_' . $return->id,
                'title' => 'Pengembalian Mobil Berhasil',
                'message' => 'Pengembalian mobil booking '
                    . $booking->booking_code
                    . ' berhasil diproses. '
                    . 'Total biaya tambahan: Rp'
                    . number_format(
                        $lateFee + $damageFee + $fuelFee,
                        0,
                        ',',
                        '.'
                    ),
            ]);

            return ApiResponse::success(
                'Pengembalian mobil berhasil diproses.',
                [
                    'return' => $return,
                    'booking_status' => $booking->status,
                    'rental_status' => $rental->status,
                    'car_status' => $car->status,
                    'late_fee' => $lateFee,
                    'damage_fee' => $damageFee,
                    'fuel_fee' => $fuelFee,
                    'total_additional_fee' => $lateFee + $damageFee + $fuelFee,
                    'payment_status' => $booking->fresh()->payment_status,
                ],
                [],
                201
            );
        });
    }
}
