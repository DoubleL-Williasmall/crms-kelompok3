<?php

namespace App\Http\Controllers\Api\V1;

use Illuminate\Http\Request;
use App\Http\Controllers\Controller;
use App\Models\CarCategory;
use App\Services\ApiResponse;
use Illuminate\Http\JsonResponse;

class CarCategoryController extends Controller
{
    // Menampilkan semua kategori mobil
    public function index(): JsonResponse
    {
        $categories = CarCategory::all();

        return ApiResponse::success(
            'Daftar kategori mobil berhasil diminta.',
            $categories,
            ['total' => $categories->count()]
        );
    }

    // Menampilkan detail kategori mobil
    public function show(string $id): JsonResponse
    {
        $category = CarCategory::find($id);

        if (!$category) {
            return ApiResponse::error(
                'Kategori mobil tidak ditemukan.',
                [],
                404
            );
        }

        return ApiResponse::success(
            'Detail kategori mobil berhasil diminta.',
            $category
        );
    }

    // Menambahkan kategori mobil
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:50|unique:car_categories,name',
            'description' => 'nullable|string|max:255',
        ]);

        $category = CarCategory::create($validated);

        return ApiResponse::success(
            'Kategori mobil berhasil ditambahkan.',
            $category,
            [],
            201
        );
    }

    // Mengubah kategori mobil
    public function update(Request $request, string $id): JsonResponse
    {
        $category = CarCategory::find($id);

        if (!$category) {
            return ApiResponse::error(
                'Kategori mobil tidak ditemukan.',
                [],
                404
            );
        }

        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:50|unique:car_categories,name,' . $id,
            'description' => 'sometimes|nullable|string|max:255',
        ]);

        $category->update($validated);

        return ApiResponse::success(
            'Kategori mobil berhasil diperbarui.',
            $category
        );
    }

    // Menghapus kategori mobil
    public function destroy(string $id): JsonResponse
    {
        $category = CarCategory::find($id);

        if (!$category) {
            return ApiResponse::error(
                'Kategori mobil tidak ditemukan.',
                [],
                404
            );
        }

        $category->delete();

        return ApiResponse::success(
            'Kategori mobil berhasil dihapus.'
        );
    }
}
