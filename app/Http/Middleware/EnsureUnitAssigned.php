<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUnitAssigned
{
    /**
     * Akun tingkat unit tanpa unit tidak boleh masuk: filter unit bernilai null berarti "semua unit".
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        abort_if($user && ! $user->canViewAllUnits() && $user->unit_id === null, 403, 'Akun belum ditugaskan ke unit. Hubungi admin.');

        return $next($request);
    }
}
