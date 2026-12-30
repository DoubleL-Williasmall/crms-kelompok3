<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Car;
use App\Services\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CarController extends Controller
{
    // Menampilkan semua mobil
    public function index(): JsonResponse
    {
        $cars = Car::with('category')->get();

        return ApiResponse::success(
            'Daftar mobil berhasil diminta.',
            $cars,
            ['total' => $cars->count()]
        );
    }

    // Menampilkan detail mobil
    public function show(string $id): JsonResponse
    {
        $car = Car::with('category')->find($id);

        if (!$car) {
            return ApiResponse::error(
                'Mobil tidak ditemukan.',
                [],
                404
            );
        }

        return ApiResponse::success(
            'Detail mobil berhasil diminta.',
            $car
        );
    }

    // Menambahkan mobil baru
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'category_id' => 'required|integer|exists:car_categories,id',
            'brand' => 'required|string|max:50',
            'model' => 'required|string|max:50',
            'year' => 'required|integer|min:2000',
            'color' => 'required|string|max:30',
            'plate_number' => 'required|string|max:15|unique:cars,plate_number',
            'transmission' => [
                'required',
                Rule::in(['MANUAL', 'AUTOMATIC']),
            ],
            'fuel_type' => [
                'required',
                Rule::in(['BENSIN', 'DIESEL', 'HYBRID', 'LISTRIK']),
            ],
            'seats' => 'required|integer|between:2,16',
            'odometer' => 'sometimes|integer|min:0',
            'daily_rate' => 'required|integer|min:1',
            'status' => [
                'sometimes',
                Rule::in(['AVAILABLE', 'RENTED', 'MAINTENANCE', 'INACTIVE']),
            ],
            'status_note' => 'nullable|string|max:255',
            'description' => 'nullable|string|max:500',
        ]);

        $car = Car::create($validated);

        return ApiResponse::success(
            'Mobil berhasil ditambahkan.',
            $car->load('category'),
            [],
            201
        );
    }

    // Mengubah informasi mobil
    public function update(Request $request, string $id): JsonResponse
    {
        $car = Car::find($id);

        if (!$car) {
            return ApiResponse::error(
                'Mobil tidak ditemukan.',
                [],
                404
            );
        }

        $validated = $request->validate([
            'category_id' => 'sometimes|required|integer|exists:car_categories,id',
            'brand' => 'sometimes|required|string|max:50',
            'model' => 'sometimes|required|string|max:50',
            'year' => 'sometimes|required|integer|min:2000',
            'color' => 'sometimes|required|string|max:30',
            'plate_number' => 'sometimes|required|string|max:15|unique:cars,plate_number,' . $id,
            'transmission' => [
                'sometimes',
                'required',
                Rule::in(['MANUAL', 'AUTOMATIC']),
            ],
            'fuel_type' => [
                'sometimes',
                'required',
                Rule::in(['BENSIN', 'DIESEL', 'HYBRID', 'LISTRIK']),
            ],
            'seats' => 'sometimes|required|integer|between:2,16',
            'odometer' => 'sometimes|required|integer|min:0',
            'daily_rate' => 'sometimes|required|integer|min:1',
            'status_note' => 'sometimes|nullable|string|max:255',
            'description' => 'sometimes|nullable|string|max:500',
        ]);

        $car->update($validated);

        return ApiResponse::success(
            'Data mobil berhasil diperbarui.',
            $car->fresh()->load('category')
        );
    }

    // Menonaktifkan mobil tanpa menghapus data
    public function destroy(string $id): JsonResponse
    {
        $car = Car::find($id);

        if (!$car) {
            return ApiResponse::error(
                'Mobil tidak ditemukan.',
                [],
                404
            );
        }

        // Memeriksa booking yang masih aktif
        $hasActiveBooking = $car->bookings()
            ->whereIn('status', [
                'PENDING',
                'CONFIRMED',
                'PICKED_UP',
            ])
            ->exists();

        if ($hasActiveBooking) {
            return ApiResponse::error(
                'Mobil memiliki booking aktif sehingga tidak dapat dinonaktifkan.',
                [],
                409
            );
        }

        // Mengubah status tanpa menghapus data mobil
        $car->status = 'INACTIVE';
        $car->save();

        return ApiResponse::success(
            'Mobil berhasil dinonaktifkan.',
            $car->fresh()->load('category')
        );
    }
}