<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\ApiResponse;
use Illuminate\Http\JsonResponse;

class UserController extends Controller
{
    // Menampilkan daftar semua pengguna
    public function index(): JsonResponse
    {
        $users = User::select(
            'id',
            'name',
            'email',
            'role',
            'phone',
            'is_active',
            'created_at'
        )->get();

        return ApiResponse::success(
            'Daftar pengguna berhasil diminta.',
            $users,
            ['total' => $users->count()]
        );
    }

    // Menampilkan detail satu pengguna
    public function show(string $id): JsonResponse
    {
        $user = User::select(
            'id',
            'name',
            'email',
            'role',
            'phone',
            'nik',
            'birth_date',
            'sim_number',
            'sim_expiry',
            'address',
            'is_active',
            'created_at'
        )->find($id);

        if (!$user) {
            return ApiResponse::error(
                'Pengguna tidak ditemukan.',
                [],
                404
            );
        }

        return ApiResponse::success(
            'Detail pengguna berhasil diminta.',
            $user
        );
    }
}