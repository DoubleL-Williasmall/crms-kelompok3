<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Car;
use App\Models\Booking;
use App\Models\RentalTransaction;
use App\Models\Payment;
use App\Services\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class ReportController extends Controller
{
    // FR-RPT-01: Dashboard Admin
    public function dashboard(Request $request)
    {
        if ($request->user()->role !== 'ADMIN') {
            return ApiResponse::error(
                'Akses ditolak. Hanya Admin yang dapat melihat dashboard.',
                [],
                403
            );
        }

        // 1. Jumlah mobil berdasarkan status
        $cars = Car::query()
            ->select('status', DB::raw('COUNT(*) as total'))
            ->groupBy('status')
            ->pluck('total', 'status');

        $carSummary = [
            'AVAILABLE' => (int) ($cars['AVAILABLE'] ?? 0),
            'RENTED' => (int) ($cars['RENTED'] ?? 0),
            'MAINTENANCE' => (int) ($cars['MAINTENANCE'] ?? 0),
            'INACTIVE' => (int) ($cars['INACTIVE'] ?? 0),
        ];

        // 2. Booking yang menunggu keputusan Admin
        $pendingBookings = Booking::where('status', 'PENDING')->count();

        // 3. Rental yang masih aktif
        $activeRentals = RentalTransaction::where('status', 'ACTIVE')->count();

        // 4. Rental yang terlambat
        $overdueRentals = RentalTransaction::where('status', 'ACTIVE')
            ->whereHas('booking', function ($query) {
                $query->where('end_at', '<', now());
            })
            ->count();

        // 5. Booking yang menunggu proses refund
        $pendingRefunds = Booking::where(
            'payment_status',
            'REFUND_PENDING'
        )->count();

        // 6. Pendapatan bulan berjalan
        $startOfMonth = Carbon::now()->startOfMonth();
        $endOfMonth = Carbon::now()->endOfMonth();

        $payments = Payment::where('type', 'PAYMENT')
            ->whereBetween('paid_at', [$startOfMonth, $endOfMonth])
            ->sum('amount');

        $refunds = Payment::where('type', 'REFUND')
            ->whereBetween('paid_at', [$startOfMonth, $endOfMonth])
            ->sum('amount');

        $monthlyRevenue = (int) $payments - (int) $refunds;

        return ApiResponse::success(
            'Dashboard Admin berhasil diambil.',
            [
                'cars' => $carSummary,
                'pending_bookings' => $pendingBookings,
                'active_rentals' => $activeRentals,
                'overdue_rentals' => $overdueRentals,
                'pending_refunds' => $pendingRefunds,
                'monthly_revenue' => $monthlyRevenue,
            ]
        );
    }

    // FR-RPT-02: Laporan transaksi rental
    public function transactionReport(Request $request)
    {
        if ($request->user()->role !== 'ADMIN') {
            return ApiResponse::error(
                'Akses ditolak. Hanya Admin yang dapat melihat laporan.',
                [],
                403
            );
        }

        $validated = $request->validate([
            'date_from' => 'nullable|date',
            'date_to' => 'nullable|date|after_or_equal:date_from',
            'status' => 'nullable|in:ACTIVE,COMPLETED',
            'car_id' => 'nullable|integer|exists:cars,id',
            'export' => 'nullable|in:csv',
        ]);

        // Maksimal rentang laporan 366 hari
        if (!empty($validated['date_from']) && !empty($validated['date_to'])) {
            $from = Carbon::parse($validated['date_from']);
            $to = Carbon::parse($validated['date_to']);

            if ($from->diffInDays($to) > 366) {
                return ApiResponse::error(
                    'Rentang tanggal laporan maksimal 366 hari.',
                    [],
                    422
                );
            }
        }

        $query = RentalTransaction::with([
            'booking.car',
            'returnRecord',
        ]);

        // Filter tanggal berdasarkan waktu pickup
        if (!empty($validated['date_from'])) {
            $query->where(
                'pickup_at',
                '>=',
                Carbon::parse($validated['date_from'])->startOfDay()
            );
        }

        if (!empty($validated['date_to'])) {
            $query->where(
                'pickup_at',
                '<=',
                Carbon::parse($validated['date_to'])->endOfDay()
            );
        }

        // Filter status transaksi
        if (!empty($validated['status'])) {
            $query->where('status', $validated['status']);
        }

        // Filter mobil
        if (!empty($validated['car_id'])) {
            $query->whereHas('booking', function ($bookingQuery) use ($validated) {
                $bookingQuery->where('car_id', $validated['car_id']);
            });
        }

        $transactions = $query
            ->orderByDesc('pickup_at')
            ->get();

        $rows = $transactions->map(function ($transaction) {
            $booking = $transaction->booking;
            $car = $booking?->car;
            $return = $transaction->returnRecord;

            return [
                'transaction_code' => $transaction->transaction_code,
                'booking_code' => $booking?->booking_code,
                'car_id' => $car?->id,
                'car_brand' => $car?->brand,
                'car_model' => $car?->model,
                'plate_number' => $car?->plate_number,
                'pickup_at' => $transaction->pickup_at,
                'end_at' => $booking?->end_at,
                'status' => $transaction->status,
                'returned_at' => $return?->returned_at,
                'late_fee' => (int) ($return?->late_fee ?? 0),
                'damage_fee' => (int) ($return?->damage_fee ?? 0),
                'fuel_fee' => (int) ($return?->fuel_fee ?? 0),
            ];
        });

        // Export laporan transaksi ke CSV
        if (($validated['export'] ?? null) === 'csv') {
            return response()->streamDownload(function () use ($rows) {
                $file = fopen('php://output', 'w');

                fputcsv($file, [
                    'Kode Transaksi',
                    'Kode Booking',
                    'ID Mobil',
                    'Merek',
                    'Model',
                    'Nomor Polisi',
                    'Waktu Pickup',
                    'Waktu Akhir Booking',
                    'Status',
                    'Waktu Pengembalian',
                    'Denda Terlambat',
                    'Biaya Kerusakan',
                    'Biaya Bahan Bakar',
                ]);

                foreach ($rows as $row) {
                    fputcsv($file, array_values($row));
                }

                fclose($file);
            }, 'laporan-transaksi.csv', [
                'Content-Type' => 'text/csv',
            ]);
        }

        return ApiResponse::success(
            'Laporan transaksi berhasil diambil.',
            $rows,
            [
                'total' => $rows->count(),
            ]
        );
    }

    // FR-RPT-03: Laporan pendapatan
    public function revenueReport(Request $request)
    {
        if ($request->user()->role !== 'ADMIN') {
            return ApiResponse::error(
                'Akses ditolak. Hanya Admin yang dapat melihat laporan.',
                [],
                403
            );
        }

        $validated = $request->validate([
            'date_from' => 'required|date',
            'date_to' => 'required|date|after_or_equal:date_from',
            'period' => 'required|in:daily,monthly',
            'export' => 'nullable|in:csv',
        ]);

        $from = Carbon::parse($validated['date_from']);
        $to = Carbon::parse($validated['date_to']);

        // Maksimal rentang laporan 366 hari
        if ($from->diffInDays($to) > 366) {
            return ApiResponse::error(
                'Rentang tanggal laporan maksimal 366 hari.',
                [],
                422
            );
        }

        // Pengelompokan pendapatan berdasarkan hari atau bulan
        $groupExpression = $validated['period'] === 'daily'
            ? 'DATE(paid_at)'
            : "DATE_FORMAT(paid_at, '%Y-%m')";

        $revenue = DB::table('payments')
            ->selectRaw("
                {$groupExpression} as period,
                SUM(CASE WHEN type = 'PAYMENT' THEN amount ELSE 0 END) as total_payments,
                SUM(CASE WHEN type = 'REFUND' THEN amount ELSE 0 END) as total_refunds
            ")
            ->whereBetween('paid_at', [
                $from->copy()->startOfDay(),
                $to->copy()->endOfDay(),
            ])
            ->groupBy('period')
            ->orderBy('period')
            ->get()
            ->map(function ($item) {
                $payments = (int) $item->total_payments;
                $refunds = (int) $item->total_refunds;

                return [
                    'period' => $item->period,
                    'total_payments' => $payments,
                    'total_refunds' => $refunds,
                    'net_revenue' => $payments - $refunds,
                ];
            });

        $totalPayments = $revenue->sum('total_payments');
        $totalRefunds = $revenue->sum('total_refunds');
        $netRevenue = $totalPayments - $totalRefunds;

        // Export laporan pendapatan ke CSV
        if (($validated['export'] ?? null) === 'csv') {
            return response()->streamDownload(function () use ($revenue) {
                $file = fopen('php://output', 'w');

                fputcsv($file, [
                    'Periode',
                    'Total Pembayaran',
                    'Total Refund',
                    'Pendapatan Bersih',
                ]);

                foreach ($revenue as $row) {
                    fputcsv($file, array_values($row));
                }

                fclose($file);
            }, 'laporan-pendapatan.csv', [
                'Content-Type' => 'text/csv',
            ]);
        }

        return ApiResponse::success(
            'Laporan pendapatan berhasil diambil.',
            [
                'period_type' => $validated['period'],
                'details' => $revenue,
                'total_payments' => $totalPayments,
                'total_refunds' => $totalRefunds,
                'net_revenue' => $netRevenue,
            ]
        );
    }
}
