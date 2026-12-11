<?php

namespace App\Http\Middleware;

use App\Models\ApiAccessLog;
use App\Models\ApiClient;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

/**
 * Token Sanctum yang valid tidak otomatis berarti klien masih boleh akses: admin bisa
 * menonaktifkan klien API tanpa mencabut tokennya. Middleware ini menolak request dari
 * klien yang is_aktif-nya false, dan mencatat last_used_at untuk audit.
 */
class EnsureApiClientActive
{
    public function handle(Request $request, Closure $next): Response
    {
        $client = $request->user('sanctum');

        abort_unless($client instanceof ApiClient && $client->is_aktif, 403, 'Klien API tidak aktif.');

        $ips = $client->ipDiizinkan();
        abort_if($ips !== [] && ! in_array($request->ip(), $ips, true), 403, 'Alamat IP tidak diizinkan untuk token ini.');

        $client->forceFill(['last_used_at' => now()])->saveQuietly();

        $response = $next($request);

        try {
            $method = strtoupper($request->method());
            $aksi = in_array($method, ['GET', 'HEAD'], true) ? 'ambil_data' : 'ubah_data';

            $ringkasan = $aksi === 'ambil_data'
                ? $request->getQueryString()
                : json_encode($request->except(['password', 'token', 'secret']), JSON_UNESCAPED_UNICODE);

            ApiAccessLog::query()->create([
                'api_client_id' => $client->id,
                'method' => $method,
                'endpoint' => '/'.ltrim($request->path(), '/'),
                'aksi' => $aksi,
                'status_code' => $response->getStatusCode(),
                'ip_address' => $request->ip(),
                'ringkasan' => is_string($ringkasan) && $ringkasan !== '' ? Str::limit($ringkasan, 500) : null,
                'created_at' => now(),
            ]);
        } catch (Throwable) {
            // Pencatatan log tidak boleh menggagalkan respons API.
        }

        return $response;
    }
}
