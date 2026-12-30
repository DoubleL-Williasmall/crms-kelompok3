<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\BookingController;
use App\Http\Controllers\Api\V1\CarCategoryController;
use App\Http\Controllers\Api\V1\CarController;
use App\Http\Controllers\Api\V1\NotificationController;
use App\Http\Controllers\Api\V1\PaymentController;
use App\Http\Controllers\Api\V1\ProfileController;
use App\Http\Controllers\Api\V1\RentalTransactionController;
use App\Http\Controllers\Api\V1\ReturnController;
use App\Http\Controllers\Api\V1\UserController;
use App\Http\Controllers\Api\V1\ReportController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {

    // Mobil
    Route::get('/cars', [CarController::class, 'index']);
    Route::get('/cars/{id}', [CarController::class, 'show']);

    Route::post('/cars', [CarController::class, 'store'])
        ->middleware(['auth:sanctum', 'role:ADMIN']);

    Route::put('/cars/{id}', [CarController::class, 'update'])
        ->middleware(['auth:sanctum', 'role:ADMIN']);

    Route::delete('/cars/{id}', [CarController::class, 'destroy'])
        ->middleware(['auth:sanctum', 'role:ADMIN']);

    // Kategori mobil
    Route::get('/categories', [CarCategoryController::class, 'index']);
    Route::get('/categories/{id}', [CarCategoryController::class, 'show']);

    // Booking
    Route::get('/bookings', [BookingController::class, 'index'])
        ->middleware('auth:sanctum');

    // Riwayat booking Customer dan Admin
    Route::get('/bookings/history', [BookingController::class, 'history'])
        ->middleware('auth:sanctum');

    Route::post('/bookings', [BookingController::class, 'store'])
        ->middleware(['auth:sanctum', 'role:CUSTOMER']);

    Route::post(
        '/bookings/{bookingId}/cancel',
        [BookingController::class, 'cancel']
    )->middleware(['auth:sanctum', 'role:ADMIN,CUSTOMER']);

    Route::post(
        '/bookings/{bookingId}/decision',
        [BookingController::class, 'decide']
    )->middleware(['auth:sanctum', 'role:ADMIN']);

    // Memproses booking NO-SHOW
    Route::post(
        '/bookings/{bookingId}/no-show',
        [BookingController::class, 'noShow']
    )->middleware(['auth:sanctum', 'role:ADMIN,STAFF']);

    // Pembayaran dan refund
    Route::middleware(['auth:sanctum', 'role:ADMIN'])->group(function () {
        Route::post(
            '/bookings/{bookingId}/payments',
            [PaymentController::class, 'store']
        );

        Route::post(
            '/bookings/{bookingId}/refunds',
            [PaymentController::class, 'refund']
        );
    });

    // Rincian tagihan
    Route::get(
        '/bookings/{bookingId}/billing',
        [PaymentController::class, 'billing']
    )->middleware('auth:sanctum');

    // Daftar transaksi rental
    Route::get(
        '/rental-transactions',
        [RentalTransactionController::class, 'index']
    )->middleware(['auth:sanctum', 'role:ADMIN,STAFF']);

    // Detail transaksi rental
    Route::get(
        '/rental-transactions/{id}',
        [RentalTransactionController::class, 'show']
    )->middleware(['auth:sanctum', 'role:ADMIN,STAFF']);

    // Menambahkan atau memperbarui catatan Admin
    Route::put(
        '/rental-transactions/{id}/notes',
        [RentalTransactionController::class, 'updateAdminNotes']
    )->middleware(['auth:sanctum', 'role:ADMIN']);

    // Pickup mobil
    Route::post(
        '/bookings/{bookingId}/pickup',
        [RentalTransactionController::class, 'pickup']
    )->middleware(['auth:sanctum', 'role:ADMIN,STAFF']);

    // Return mobil
    Route::post(
        '/bookings/{bookingId}/return',
        [ReturnController::class, 'store']
    )->middleware(['auth:sanctum', 'role:ADMIN,STAFF']);

    // FR-RPT-01: Dashboard Admin
    Route::get(
        '/reports/dashboard',
        [ReportController::class, 'dashboard']
    )->middleware(['auth:sanctum', 'role:ADMIN']);

    // FR-RPT-02: Laporan transaksi rental
    Route::get(
        '/reports/transactions',
        [ReportController::class, 'transactionReport']
    )->middleware(['auth:sanctum', 'role:ADMIN']);

    // FR-RPT-03: Laporan pendapatan
    Route::get(
        '/reports/revenue',
        [ReportController::class, 'revenueReport']
    )->middleware(['auth:sanctum', 'role:ADMIN']);

    // Autentikasi
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);

    Route::post('/logout', [AuthController::class, 'logout'])
        ->middleware('auth:sanctum');

    // Profil pengguna
    Route::get('/profile', [ProfileController::class, 'show'])
        ->middleware('auth:sanctum');

    Route::put('/profile', [ProfileController::class, 'update'])
        ->middleware('auth:sanctum');

    // Pengelolaan khusus ADMIN
    Route::middleware(['auth:sanctum', 'role:ADMIN'])->group(function () {
        Route::get('/users', [UserController::class, 'index']);
        Route::get('/users/{id}', [UserController::class, 'show']);

        Route::post('/categories', [CarCategoryController::class, 'store']);
        Route::put('/categories/{id}', [CarCategoryController::class, 'update']);
        Route::delete('/categories/{id}', [CarCategoryController::class, 'destroy']);
    });

    // Notifikasi
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/notifications', [NotificationController::class, 'index']);

        Route::patch(
            '/notifications/{id}/read',
            [NotificationController::class, 'markAsRead']
        );

        Route::patch(
            '/notifications/read-all',
            [NotificationController::class, 'markAllAsRead']
        );
    });
});

// API bawaan Laravel
Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');
