<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Notification;
use App\Models\Payment;
use App\Services\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class PaymentController extends Controller
{
    // Menghitung total tagihan booking
    private function calculateBill(Booking $booking): int
    {
        if (in_array($booking->status, [
            'CANCELLED',
            'REJECTED',
            'EXPIRED',
        ])) {
            return (int) $booking->cancel_fee;
        }

        $return = $booking->rentalTransaction?->returnRecord;

        return (int) $booking->total_amount
            + (int) ($return?->late_fee ?? 0)
            + (int) ($return?->damage_fee ?? 0)
            + (int) ($return?->fuel_fee ?? 0);
    }

    // Menghitung ulang status pembayaran
    private function updatePaymentStatus(Booking $booking): void
    {
        $paid = (int) $booking->payments()
            ->where('type', 'PAYMENT')
            ->sum('amount');

        $refunded = (int) $booking->payments()
            ->where('type', 'REFUND')
            ->sum('amount');

        $netPaid = $paid - $refunded;
        $totalBill = $this->calculateBill($booking);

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

    // Mencatat pembayaran
    public function store(Request $request, string $bookingId)
    {
        $validator = validator($request->all(), [
            'amount' => ['required', 'integer', 'min:1'],
            'method' => [
                'required',
                Rule::in(['CASH', 'TRANSFER']),
            ],
            'reference_number' => [
                'nullable',
                'required_if:method,TRANSFER',
                'string',
                'max:100',
            ],
            'notes' => ['nullable', 'string', 'max:255'],
        ]);

        if ($validator->fails()) {
            return ApiResponse::error(
                'Data pembayaran tidak valid.',
                $validator->errors()->toArray(),
                422
            );
        }

        return DB::transaction(function () use (
            $request,
            $bookingId
        ) {
            $booking = Booking::with(
                'rentalTransaction.returnRecord'
            )->lockForUpdate()->find($bookingId);

            if (!$booking) {
                return ApiResponse::error(
                    'Booking tidak ditemukan.',
                    [],
                    404
                );
            }

            // Pembayaran hanya untuk booking CONFIRMED
            // atau tagihan pembatalan yang masih kurang.
            $isCancellation = in_array($booking->status, [
                'CANCELLED',
                'REJECTED',
                'EXPIRED',
            ]);

            if (
                !$isCancellation
                && !in_array($booking->status, [
                    'CONFIRMED',
                    'PICKED_UP',
                    'COMPLETED',
                ])
            ) {
                return ApiResponse::error(
                    'Pembayaran hanya dapat dicatat untuk booking yang sudah dikonfirmasi.',
                    [],
                    422
                );
            }

            $amount = (int) $request->amount;

            $totalBill = $this->calculateBill($booking);

            $paid = (int) $booking->payments()
                ->where('type', 'PAYMENT')
                ->sum('amount');

            $refunded = (int) $booking->payments()
                ->where('type', 'REFUND')
                ->sum('amount');

            $remaining = $totalBill - ($paid - $refunded);

            if ($amount > $remaining || $remaining <= 0) {
                return ApiResponse::error(
                    'Nominal pembayaran melebihi sisa tagihan.',
                    ['amount' => [
                        'Sisa tagihan: Rp' . number_format(
                            max(0, $remaining),
                            0,
                            ',',
                            '.'
                        ),
                    ]],
                    422
                );
            }

            $payment = Payment::create([
                'booking_id' => $booking->id,
                'recorded_by' => $request->user()->id,
                'type' => 'PAYMENT',
                'method' => $request->method,
                'amount' => $amount,
                'paid_at' => now(),
                'reference_number' => $request->reference_number,
                'notes' => $request->notes,
            ]);

            $this->updatePaymentStatus($booking);

            Notification::create([
                'user_id' => $booking->customer_id,
                'booking_id' => $booking->id,
                'type' => 'PAYMENT_' . $payment->id,
                'title' => 'Pembayaran Berhasil Dicatat',
                'message' => 'Pembayaran booking '
                    . $booking->booking_code
                    . ' sebesar Rp'
                    . number_format($amount, 0, ',', '.')
                    . ' berhasil dicatat.',
            ]);

            return ApiResponse::success(
                'Pembayaran berhasil dicatat.',
                [
                    'payment' => $payment,
                    'payment_status' => $booking->fresh()->payment_status,
                ],
                [],
                201
            );
        });
    }

    // Mencatat refund
    public function refund(Request $request, string $bookingId)
    {
        $validator = validator($request->all(), [
            'amount' => ['required', 'integer', 'min:1'],
            'method' => [
                'required',
                Rule::in(['CASH', 'TRANSFER']),
            ],
            'reference_number' => [
                'nullable',
                'required_if:method,TRANSFER',
                'string',
                'max:100',
            ],
            'notes' => ['nullable', 'string', 'max:255'],
        ]);

        if ($validator->fails()) {
            return ApiResponse::error(
                'Data refund tidak valid.',
                $validator->errors()->toArray(),
                422
            );
        }

        return DB::transaction(function () use (
            $request,
            $bookingId
        ) {
            $booking = Booking::with(
                'rentalTransaction.returnRecord'
            )->lockForUpdate()->find($bookingId);

            if (!$booking) {
                return ApiResponse::error(
                    'Booking tidak ditemukan.',
                    [],
                    404
                );
            }

            $this->updatePaymentStatus($booking);
            $booking->refresh();

            if ($booking->payment_status !== 'REFUND_PENDING') {
                return ApiResponse::error(
                    'Booking tidak memiliki refund yang menunggu diproses.',
                    [],
                    422
                );
            }

            $paid = (int) $booking->payments()
                ->where('type', 'PAYMENT')
                ->sum('amount');

            $refunded = (int) $booking->payments()
                ->where('type', 'REFUND')
                ->sum('amount');

            $excess = $paid - $refunded
                - $this->calculateBill($booking);

            $amount = (int) $request->amount;

            if ($amount > $excess || $excess <= 0) {
                return ApiResponse::error(
                    'Nominal refund melebihi kelebihan pembayaran.',
                    ['amount' => [
                        'Maksimal refund: Rp' . number_format(
                            max(0, $excess),
                            0,
                            ',',
                            '.'
                        ),
                    ]],
                    422
                );
            }

            $payment = Payment::create([
                'booking_id' => $booking->id,
                'recorded_by' => $request->user()->id,
                'type' => 'REFUND',
                'method' => $request->method,
                'amount' => $amount,
                'paid_at' => now(),
                'reference_number' => $request->reference_number,
                'notes' => $request->notes,
            ]);

            $this->updatePaymentStatus($booking);

            // Memberi tahu Customer bahwa refund sudah dicatat.
            Notification::create([
                'user_id' => $booking->customer_id,
                'booking_id' => $booking->id,
                'type' => 'REFUND_' . $payment->id,
                'title' => 'Refund Berhasil Dicatat',
                'message' => 'Refund booking '
                    . $booking->booking_code
                    . ' sebesar Rp'
                    . number_format($amount, 0, ',', '.')
                    . ' berhasil dicatat.',
            ]);

            return ApiResponse::success(
                'Refund berhasil dicatat.',
                [
                    'payment' => $payment,
                    'payment_status' => $booking->fresh()->payment_status,
                ],
                [],
                201
            );
        });
    }

    // Melihat rincian tagihan
    public function billing(Request $request, string $bookingId)
    {
        $booking = Booking::with(
            'payments',
            'rentalTransaction.returnRecord'
        )->find($bookingId);

        if (!$booking) {
            return ApiResponse::error(
                'Booking tidak ditemukan.',
                [],
                404
            );
        }

        if (
            $request->user()->role === 'CUSTOMER'
            && $booking->customer_id !== $request->user()->id
        ) {
            return ApiResponse::error(
                'Kamu tidak memiliki akses ke tagihan ini.',
                [],
                403
            );
        }

        $totalBill = $this->calculateBill($booking);

        $paid = (int) $booking->payments
            ->where('type', 'PAYMENT')
            ->sum('amount');

        $refunded = (int) $booking->payments
            ->where('type', 'REFUND')
            ->sum('amount');

        $netPaid = $paid - $refunded;

        return ApiResponse::success(
            'Rincian tagihan berhasil ditampilkan.',
            [
                'booking_code' => $booking->booking_code,
                'total_rent' => $booking->total_amount,
                'cancel_fee' => $booking->cancel_fee,
                'late_fee' => $booking->rentalTransaction?->returnRecord?->late_fee ?? 0,
                'damage_fee' => $booking->rentalTransaction?->returnRecord?->damage_fee ?? 0,
                'fuel_fee' => $booking->rentalTransaction?->returnRecord?->fuel_fee ?? 0,
                'total_bill' => $totalBill,
                'total_paid' => $paid,
                'total_refunded' => $refunded,
                'remaining' => $totalBill - $netPaid,
                'payment_status' => $booking->payment_status,
            ]
        );
    }
}
