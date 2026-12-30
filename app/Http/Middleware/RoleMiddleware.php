<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use App\Services\ApiResponse;
use Symfony\Component\HttpFoundation\Response;

class RoleMiddleware
{
    public function handle(Request $request, Closure $next, ...$roles): Response
    {
        $user = $request->user();

        if (!$user) {
            return ApiResponse::error(
                'Anda harus login terlebih dahulu.',
                [],
                401
            );
        }

        if (!in_array($user->role, $roles)) {
            return ApiResponse::error(
                'Anda tidak memiliki izin untuk mengakses fitur ini.',
                [],
                403
            );
        }

        return $next($request);
    }
}