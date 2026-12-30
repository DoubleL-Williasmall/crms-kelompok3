<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Exceptions\BusinessRuleException;
use App\Models\Booking;
use App\Models\Car;
use App\Models\Notification;
use App\Models\User;
use App\Services\ApiResponse;
use App\Services\RentalBusinessService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

class BookingController extends Controller
{
    // Menampilkan daftar booking
    public function index(Request $request)
    {
        $user = $request->user();

        $query = Booking::with(['car', 'customer']);

        if ($user->role === 'CUSTOMER') {
            $query->where('customer_id', $user->id);
        }

        $bookings = $query->latest()->get();

        return ApiResponse::success(
            'Daftar booking berhasil diambil.',
            $bookings,
            ['total' => $bookings->count()]
        );
    }

    // Menampilkan riwayat booking Customer dan Admin
    public function history(Request $request)
    {
        $user = $request->user();

        if (!in_array($user->role, ['ADMIN', 'CUSTOMER'])) {
            return ApiResponse::error(
                'Anda tidak memiliki izin melihat riwayat booking.',
                [],
                403
            );
        }

        $validator = Validator::make($request->all(), [
            'status' => [
                'nullable',
                'in:COMPLETED,REJECTED,CANCELLED,EXPIRED',
            ],
            'date_from' => ['nullable', 'date'],
            'date_to' => [
                'nullable',
                'date',
                'after_or_equal:date_from',
            ],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        if ($validator->fails()) {
            return ApiResponse::error(
                'Filter riwayat booking tidak valid.',
                $validator->errors()->toArray(),
                422
            );
        }

        $query = Booking::with(['car', 'customer'])
            ->whereIn('status', [
                'COMPLETED',
                'REJECTED',
                'CANCELLED',
                'EXPIRED',
            ]);

        // Customer hanya melihat riwayat miliknya
        if ($user->role === 'CUSTOMER') {
            $query->where('customer_id', $user->id);
        }

        // Filter status
        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        // Filter tanggal mulai booking
        if ($request->filled('date_from')) {
            $query->whereDate('start_at', '>=', $request->date_from);
        }

        if ($request->filled('date_to')) {
            $query->whereDate('start_at', '<=', $request->date_to);
        }

        $history = $query
            ->orderByDesc('created_at')
            ->paginate(10);

        return ApiResponse::success(
            'Riwayat booking berhasil diambil.',
            $history
        );
    }

    // Membuat booking baru
    public function store(
        Request $request,
        RentalBusinessService $businessService
    ) {
        $validator = Validator::make($request->all(), [
            'car_id' => ['required', 'integer', 'exists:cars,id'],
            'start_at' => ['required', 'date'],
            'end_at' => ['required', 'date', 'after:start_at'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        if ($validator->fails()) {
            return ApiResponse::error(
                'Data booking tidak valid.',
                $validator->errors()->toArray(),
                422
            );
        }

        $user = $request->user();

        try {
            if (empty($user->birth_date)) {
                return ApiResponse::error(
                    'Tanggal lahir harus diisi sebelum melakukan booking.',
                    [
                        'birth_date' => [
                            'Tanggal lahir belum tersedia pada profil Customer.'
                        ]
                    ],
                    422
                );
            }

            $age = Carbon::parse($user->birth_date)
                ->diffInYears(Carbon::parse($request->start_at));

            $businessService->validateRenterAge((int) $age);

            $now = Carbon::now('Asia/Jakarta');

            $startAt = Carbon::parse(
                $request->start_at,
                'Asia/Jakarta'
            );

            $minimumStart = $now->copy()->addHours(2);
            $maximumStart = $now->copy()->addDays(90);

            if ($startAt->lt($minimumStart)) {
                throw new BusinessRuleException(
                    'Jadwal booking minimal 2 jam dari waktu sekarang.',
                    422,
                    [
                        'start_at' => [
                            'Waktu mulai sewa terlalu dekat atau sudah lewat.'
                        ]
                    ]
                );
            }

            if ($startAt->gt($maximumStart)) {
                throw new BusinessRuleException(
                    'Jadwal booking maksimal 90 hari dari waktu sekarang.',
                    422,
                    [
                        'start_at' => [
                            'Waktu mulai sewa melebihi batas 90 hari.'
                        ]
                    ]
                );
            }

            $endAt = Carbon::parse(
                $request->end_at,
                'Asia/Jakarta'
            );

            $startHour = (int) $startAt->format('H');
            $endHour = (int) $endAt->format('H');

            if ($startHour < 8 || $startHour >= 20) {
                throw new BusinessRuleException(
                    'Jam mulai sewa harus antara pukul 08.00 sampai 20.00 WIB.',
                    422,
                    [
                        'start_at' => [
                            'Waktu mulai sewa berada di luar jam operasional.'
                        ]
                    ]
                );
            }

            if ($endHour < 8 || $endHour >= 20) {
                throw new BusinessRuleException(
                    'Jam pengembalian harus antara pukul 08.00 sampai 20.00 WIB.',
                    422,
                    [
                        'end_at' => [
                            'Waktu pengembalian berada di luar jam operasional.'
                        ]
                    ]
                );
            }

            if (empty($user->sim_expiry)) {
                throw new BusinessRuleException(
                    'Masa berlaku SIM A harus diisi sebelum melakukan booking.',
                    422,
                    [
                        'sim_expiry' => [
                            'Tanggal kedaluwarsa SIM A belum tersedia.'
                        ]
                    ]
                );
            }

            if (
                Carbon::parse($user->sim_expiry)->lt(
                    Carbon::parse($request->end_at)->startOfDay()
                )
            ) {
                throw new BusinessRuleException(
                    'SIM A harus masih berlaku sampai tanggal pengembalian mobil.',
                    422,
                    [
                        'sim_expiry' => [
                            'Masa berlaku SIM A tidak mencakup seluruh masa sewa.'
                        ]
                    ]
                );
            }

            $booking = DB::transaction(function () use (
                $request,
                $user,
                $businessService
            ) {
                $car = Car::where('id', $request->car_id)
                    ->lockForUpdate()
                    ->first();

                if (!$car) {
                    throw new BusinessRuleException(
                        'Mobil tidak ditemukan.',
                        404
                    );
                }

                $activeBookingCount = Booking::where(
                    'customer_id',
                    $user->id
                )
                    ->whereIn('status', [
                        'PENDING',
                        'CONFIRMED',
                        'PICKED_UP'
                    ])
                    ->count();

                if ($activeBookingCount >= 2) {
                    throw new BusinessRuleException(
                        'Customer hanya boleh memiliki maksimal 2 booking aktif.',
                        422,
                        [
                            'booking' => [
                                'Selesaikan atau batalkan booking aktif sebelumnya.'
                            ]
                        ]
                    );
                }

                if (in_array($car->status, ['MAINTENANCE', 'INACTIVE'])) {
                    throw new BusinessRuleException(
                        'Mobil sedang tidak tersedia untuk disewa.',
                        409
                    );
                }

                $existingBookings = Booking::where('car_id', $car->id)
                    ->whereIn('status', [
                        'PENDING',
                        'CONFIRMED',
                        'PICKED_UP'
                    ])
                    ->get(['id', 'start_at', 'end_at'])
                    ->map(function ($booking) {
                        return [
                            'id' => $booking->id,
                            'start_at' => $booking->start_at,
                            'end_at' => $booking->end_at,
                        ];
                    })
                    ->toArray();

                $businessService->assertNoScheduleConflict(
                    $existingBookings,
                    $request->start_at,
                    $request->end_at
                );

                $cost = $businessService->calculateRentalCost(
                    $request->start_at,
                    $request->end_at,
                    (int) $car->daily_rate
                );

                if ($cost['days'] > 30) {
                    throw new BusinessRuleException(
                        'Durasi sewa maksimal 30 hari.',
                        422,
                        [
                            'duration_days' => [
                                'Durasi sewa tidak boleh lebih dari 30 hari.'
                            ]
                        ]
                    );
                }

                do {
                    $bookingCode = 'BK-'
                        . now()->format('Ymd')
                        . '-'
                        . Str::upper(Str::random(4));
                } while (
                    Booking::where('booking_code', $bookingCode)->exists()
                );

                $booking = Booking::create([
                    'booking_code' => $bookingCode,
                    'customer_id' => $user->id,
                    'car_id' => $car->id,
                    'start_at' => $request->start_at,
                    'end_at' => $request->end_at,
                    'duration_days' => $cost['days'],
                    'daily_rate' => $car->daily_rate,
                    'total_amount' => $cost['total'],
                    'status' => 'PENDING',
                    'payment_status' => 'UNPAID',
                    'notes' => $request->notes,
                ]);

                $admins = User::where('role', 'ADMIN')->get();

                foreach ($admins as $admin) {
                    Notification::create([
                        'user_id' => $admin->id,
                        'booking_id' => $booking->id,
                        'type' => 'BOOKING_CREATED',
                        'title' => 'Booking Baru',
                        'message' => 'Customer mengajukan booking dengan kode '
                            . $booking->booking_code,
                    ]);
                }

                return $booking;
            });

            return ApiResponse::success(
                'Booking berhasil dibuat.',
                $booking->load(['car', 'customer']),
                [],
                201
            );

        } catch (BusinessRuleException $e) {
            return ApiResponse::error(
                $e->getMessage(),
                $e->errors,
                $e->statusCode
            );
        }
    }

    // Admin mengonfirmasi atau menolak booking
    public function decide(
        Request $request,
        string $bookingId,
        RentalBusinessService $businessService
    ) {
        $validator = Validator::make($request->all(), [
            'decision' => ['required', 'in:CONFIRMED,REJECTED'],
            'reason' => [
                'required_if:decision,REJECTED',
                'nullable',
                'string',
                'min:5',
                'max:255',
            ],
        ]);

        if ($validator->fails()) {
            return ApiResponse::error(
                'Keputusan booking tidak valid.',
                $validator->errors()->toArray(),
                422
            );
        }

        try {
            $booking = DB::transaction(function () use (
                $request,
                $bookingId,
                $businessService
            ) {
                $booking = Booking::lockForUpdate()->find($bookingId);

                if (!$booking) {
                    throw new BusinessRuleException(
                        'Booking tidak ditemukan.',
                        404
                    );
                }

                if ($booking->status !== 'PENDING') {
                    throw new BusinessRuleException(
                        'Hanya booking PENDING yang dapat diputuskan.',
                        409
                    );
                }

                $now = Carbon::now('Asia/Jakarta');

                $startAt = Carbon::parse(
                    $booking->start_at,
                    'Asia/Jakarta'
                );

                if ($startAt->lte($now)) {
                    throw new BusinessRuleException(
                        'Booking tidak dapat diputuskan karena jadwal mulai sudah terlewat.',
                        422
                    );
                }

                $decision = $request->decision;

                if ($decision === 'CONFIRMED') {
                    $car = Car::where('id', $booking->car_id)
                        ->lockForUpdate()
                        ->first();

                    if (!$car) {
                        throw new BusinessRuleException(
                            'Mobil tidak ditemukan.',
                            404
                        );
                    }

                    if (in_array($car->status, [
                        'MAINTENANCE',
                        'INACTIVE',
                    ])) {
                        throw new BusinessRuleException(
                            'Mobil sedang tidak tersedia untuk dikonfirmasi.',
                            409
                        );
                    }

                    $existingBookings = Booking::where(
                        'car_id',
                        $car->id
                    )
                        ->where('id', '!=', $booking->id)
                        ->whereIn('status', [
                            'PENDING',
                            'CONFIRMED',
                            'PICKED_UP',
                        ])
                        ->get(['id', 'start_at', 'end_at'])
                        ->map(function ($item) {
                            return [
                                'id' => $item->id,
                                'start_at' => $item->start_at,
                                'end_at' => $item->end_at,
                            ];
                        })
                        ->toArray();

                    $businessService->assertNoScheduleConflict(
                        $existingBookings,
                        $booking->start_at,
                        $booking->end_at
                    );

                    $booking->status = 'CONFIRMED';
                    $booking->admin_notes = $request->reason;

                } else {
                    $booking->status = 'REJECTED';
                    $booking->cancel_reason = $request->reason;

                    $totalPaid = (int) $booking->payments()
                        ->where('type', 'PAYMENT')
                        ->sum('amount');

                    $totalRefunded = (int) $booking->payments()
                        ->where('type', 'REFUND')
                        ->sum('amount');

                    if ($totalPaid > $totalRefunded) {
                        $booking->payment_status = 'REFUND_PENDING';
                    } else {
                        $booking->payment_status = 'UNPAID';
                    }
                }

                $booking->save();

                Notification::create([
                    'user_id' => $booking->customer_id,
                    'booking_id' => $booking->id,
                    'type' => 'BOOKING_' . $decision,
                    'title' => $decision === 'CONFIRMED'
                        ? 'Booking Dikonfirmasi'
                        : 'Booking Ditolak',
                    'message' => $decision === 'CONFIRMED'
                        ? 'Booking ' . $booking->booking_code
                            . ' telah dikonfirmasi Admin.'
                        : 'Booking ' . $booking->booking_code
                            . ' ditolak. Alasan: '
                            . $request->reason,
                ]);

                return $booking->load(['car', 'customer']);
            });

            return ApiResponse::success(
                'Keputusan booking berhasil diproses.',
                $booking
            );

        } catch (BusinessRuleException $e) {
            return ApiResponse::error(
                $e->getMessage(),
                $e->errors,
                $e->statusCode
            );
        }
    }

    // Memproses booking yang tidak diambil (NO-SHOW)
    public function noShow(Request $request, string $bookingId)
    {
        try {
            $booking = DB::transaction(function () use (
                $request,
                $bookingId
            ) {
                $user = $request->user();

                if (!in_array($user->role, ['ADMIN', 'STAFF'])) {
                    throw new BusinessRuleException(
                        'Hanya Admin atau Staff yang dapat memproses no-show.',
                        403
                    );
                }

                $booking = Booking::lockForUpdate()->find($bookingId);

                if (!$booking) {
                    throw new BusinessRuleException(
                        'Booking tidak ditemukan.',
                        404
                    );
                }

                if ($booking->status !== 'CONFIRMED') {
                    throw new BusinessRuleException(
                        'No-show hanya dapat diproses untuk booking CONFIRMED.',
                        409
                    );
                }

                $now = Carbon::now('Asia/Jakarta');

                $startAt = Carbon::parse(
                    $booking->start_at,
                    'Asia/Jakarta'
                );

                if ($now->lt($startAt->copy()->addHours(3))) {
                    throw new BusinessRuleException(
                        'No-show hanya dapat diproses setelah 3 jam dari jadwal mulai booking.',
                        422
                    );
                }

                $booking->status = 'CANCELLED';
                $booking->cancel_reason = 'NO_SHOW';
                $booking->cancel_fee = (int) $booking->daily_rate;

                $totalPaid = (int) $booking->payments()
                    ->where('type', 'PAYMENT')
                    ->sum('amount');

                $totalRefunded = (int) $booking->payments()
                    ->where('type', 'REFUND')
                    ->sum('amount');

                $netPaid = $totalPaid - $totalRefunded;
                $noShowFee = (int) $booking->cancel_fee;

                if ($netPaid > $noShowFee) {
                    $booking->payment_status = 'REFUND_PENDING';
                } elseif ($netPaid >= $noShowFee && $netPaid > 0) {
                    $booking->payment_status = 'PAID';
                } elseif ($netPaid > 0) {
                    $booking->payment_status = 'PARTIAL';
                } else {
                    $booking->payment_status = 'UNPAID';
                }

                $booking->save();

                Notification::create([
                    'user_id' => $booking->customer_id,
                    'booking_id' => $booking->id,
                    'type' => 'BOOKING_NO_SHOW',
                    'title' => 'Booking Dibatalkan karena No-Show',
                    'message' => 'Booking '
                        . $booking->booking_code
                        . ' dibatalkan karena Customer tidak mengambil mobil. '
                        . 'Biaya no-show: Rp'
                        . number_format($noShowFee, 0, ',', '.'),
                ]);

                return $booking->load(['car', 'customer']);
            });

            return ApiResponse::success(
                'Booking berhasil diproses sebagai NO-SHOW.',
                $booking
            );

        } catch (BusinessRuleException $e) {
            return ApiResponse::error(
                $e->getMessage(),
                $e->errors,
                $e->statusCode
            );
        }
    }

    // Membatalkan booking oleh Customer atau Admin
    public function cancel(Request $request, string $bookingId)
    {
        $validator = Validator::make($request->all(), [
            'reason' => ['required', 'string', 'min:3', 'max:255'],
        ]);

        if ($validator->fails()) {
            return ApiResponse::error(
                'Alasan pembatalan tidak valid.',
                $validator->errors()->toArray(),
                422
            );
        }

        try {
            $booking = DB::transaction(function () use (
                $request,
                $bookingId
            ) {
                $user = $request->user();

                $booking = Booking::lockForUpdate()->find($bookingId);

                if (!$booking) {
                    throw new BusinessRuleException(
                        'Booking tidak ditemukan.',
                        404
                    );
                }

                if (
                    $user->role === 'CUSTOMER'
                    && (int) $booking->customer_id !== (int) $user->id
                ) {
                    throw new BusinessRuleException(
                        'Anda tidak berhak membatalkan booking ini.',
                        403
                    );
                }

                if (!in_array($user->role, ['ADMIN', 'CUSTOMER'])) {
                    throw new BusinessRuleException(
                        'Anda tidak memiliki izin membatalkan booking.',
                        403
                    );
                }

                if (!in_array($booking->status, [
                    'PENDING',
                    'CONFIRMED',
                ])) {
                    throw new BusinessRuleException(
                        'Hanya booking PENDING atau CONFIRMED yang dapat dibatalkan.',
                        409
                    );
                }

                $now = Carbon::now('Asia/Jakarta');

                $startAt = Carbon::parse(
                    $booking->start_at,
                    'Asia/Jakarta'
                );

                if ($user->role === 'CUSTOMER') {
                    if (
                        $booking->status === 'PENDING'
                        && $now->gte($startAt)
                    ) {
                        throw new BusinessRuleException(
                            'Booking PENDING hanya dapat dibatalkan sebelum jadwal mulai.',
                            422
                        );
                    }

                    if (
                        $booking->status === 'CONFIRMED'
                        && $now->gt($startAt->copy()->subHours(24))
                    ) {
                        throw new BusinessRuleException(
                            'Booking CONFIRMED hanya dapat dibatalkan paling lambat 24 jam sebelum mulai.',
                            422
                        );
                    }
                }

                $booking->status = 'CANCELLED';
                $booking->cancel_fee = 0;
                $booking->cancel_reason = $request->reason;

                $totalPaid = (int) $booking->payments()
                    ->where('type', 'PAYMENT')
                    ->sum('amount');

                $totalRefunded = (int) $booking->payments()
                    ->where('type', 'REFUND')
                    ->sum('amount');

                if ($totalPaid > $totalRefunded) {
                    $booking->payment_status = 'REFUND_PENDING';
                } elseif ($totalRefunded > 0) {
                    $booking->payment_status = 'REFUNDED';
                } else {
                    $booking->payment_status = 'UNPAID';
                }

                $booking->save();

                if ($user->role === 'CUSTOMER') {
                    $admins = User::where('role', 'ADMIN')->get();

                    foreach ($admins as $admin) {
                        Notification::create([
                            'user_id' => $admin->id,
                            'booking_id' => $booking->id,
                            'type' => 'BOOKING_CANCELLED_BY_CUSTOMER',
                            'title' => 'Booking Dibatalkan Customer',
                            'message' => 'Customer membatalkan booking '
                                . $booking->booking_code
                                . '. Alasan: ' . $request->reason,
                        ]);
                    }
                } else {
                    Notification::create([
                        'user_id' => $booking->customer_id,
                        'booking_id' => $booking->id,
                        'type' => 'BOOKING_CANCELLED_BY_ADMIN',
                        'title' => 'Booking Dibatalkan Admin',
                        'message' => 'Booking '
                            . $booking->booking_code
                            . ' dibatalkan Admin. Alasan: '
                            . $request->reason,
                    ]);
                }

                return $booking->load(['car', 'customer']);
            });

            return ApiResponse::success(
                'Booking berhasil dibatalkan.',
                $booking
            );

        } catch (BusinessRuleException $e) {
            return ApiResponse::error(
                $e->getMessage(),
                $e->errors,
                $e->statusCode
            );
        }
    }
}
