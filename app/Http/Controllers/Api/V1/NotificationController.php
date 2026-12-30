<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Notification;
use App\Services\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    // Menampilkan notifikasi milik pengguna yang login
    public function index(Request $request): JsonResponse
    {
        $userId = $request->user()->id;

        $notifications = Notification::where('user_id', $userId)
            ->orderByDesc('created_at')
            ->get();

        // Menghitung jumlah notifikasi yang belum dibaca
        $unreadCount = Notification::where('user_id', $userId)
            ->whereNull('read_at')
            ->count();

        return ApiResponse::success(
            'Daftar notifikasi berhasil diminta.',
            $notifications,
            [
                'total' => $notifications->count(),
                'unread_count' => $unreadCount,
            ]
        );
    }

    // Menandai satu notifikasi sebagai sudah dibaca
    public function markAsRead(Request $request, string $id): JsonResponse
    {
        $notification = Notification::where(
            'user_id',
            $request->user()->id
        )->find($id);

        if (!$notification) {
            return ApiResponse::error(
                'Notifikasi tidak ditemukan.',
                [],
                404
            );
        }

        if (!$notification->read_at) {
            $notification->read_at = now();
            $notification->save();
        }

        return ApiResponse::success(
            'Notifikasi berhasil ditandai sudah dibaca.',
            $notification
        );
    }

    // Menandai semua notifikasi sebagai sudah dibaca
    public function markAllAsRead(Request $request): JsonResponse
    {
        Notification::where('user_id', $request->user()->id)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        return ApiResponse::success(
            'Semua notifikasi berhasil ditandai sudah dibaca.'
        );
    }
}
