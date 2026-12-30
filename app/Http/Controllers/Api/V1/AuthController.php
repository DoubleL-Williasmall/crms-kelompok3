<?php

namespace App\Http\Controllers\Api\V1;

use Laravel\Sanctum\PersonalAccessToken;
use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:100',
            'email' => 'required|email|max:150|unique:users,email',
            'password' => 'required|string|min:8|confirmed',
            'phone' => 'nullable|string|max:20',
            'nik' => 'nullable|string|size:16|unique:users,nik',
            'birth_date' => 'nullable|date',
            'sim_number' => 'nullable|string|size:16|unique:users,sim_number',
            'sim_expiry' => 'nullable|date',
            'address' => 'nullable|string|max:255',
        ]);

        $user = User::create([
            ...$validated,
            'role' => 'CUSTOMER',
        ]);

        $token = $user->createToken('crms-token')->plainTextToken;

        return ApiResponse::success(
            'Registrasi berhasil.',
            [
                'user' => $user,
                'token' => $token,
            ],
            [],
            201
        );
    }




public function login(Request $request): JsonResponse
{
    $validated = $request->validate([
        'email' => 'required|email',
        'password' => 'required|string',
    ]);

    $user = User::where('email', $validated['email'])->first();

    // Periksa apakah akun ditemukan
    if (!$user) {
        return ApiResponse::error(
            'Email atau password salah.',
            [],
            401
        );
    }

    // Periksa apakah akun sedang terkunci
    if ($user->locked_until && $user->locked_until->isFuture()) {
        return ApiResponse::error(
            'Akun terkunci. Silakan coba lagi setelah 15 menit.',
            [],
            423
        );
    }

    // Reset penghitung jika masa penguncian sudah berakhir
    if ($user->locked_until && $user->locked_until->isPast()) {
        $user->failed_login_count = 0;
        $user->locked_until = null;
        $user->save();
    }

    // Periksa password
    if (!Hash::check($validated['password'], $user->password)) {
        $user->failed_login_count++;

        // Kunci akun setelah 5 kali gagal login
        if ($user->failed_login_count >= 5) {
            $user->locked_until = now()->addMinutes(15);
        }

        $user->save();

        if ($user->locked_until) {
            return ApiResponse::error(
                'Akun terkunci selama 15 menit karena 5 kali gagal login.',
                [],
                423
            );
        }

        return ApiResponse::error(
            'Email atau password salah.',
            [],
            401
        );
    }

    // Periksa status akun
    if (!$user->is_active) {
        return ApiResponse::error(
            'Akun tidak aktif.',
            [],
            403
        );
    }

    // Reset penghitung setelah login berhasil
    $user->failed_login_count = 0;
    $user->locked_until = null;
    $user->save();

    // Buat token login
    $token = $user->createToken('crms-token')->plainTextToken;

    return ApiResponse::success(
        'Login berhasil.',
        [
            'user' => $user,
            'token' => $token,
        ]
    );
}

    public function logout(Request $request): JsonResponse
    {
    $plainTextToken = $request->bearerToken();

    $accessToken = PersonalAccessToken::findToken($plainTextToken);

    if ($accessToken && $accessToken->tokenable_id == $request->user()->id) {
        $accessToken->delete();
    }

    return ApiResponse::success(
        'Logout berhasil.'
    );
}
}