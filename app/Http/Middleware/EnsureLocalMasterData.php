<?php

namespace App\Http\Middleware;

use App\Services\MasterDataClient;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureLocalMasterData
{
    /**
     * Data statis (unit, vendor) hanya boleh diubah di sini selama Master Data Yayasan belum terhubung.
     */
    public function handle(Request $request, Closure $next): Response
    {
        abort_if(app(MasterDataClient::class)->isConfigured(), 403, 'Data ini dikelola di Master Data Yayasan.');

        return $next($request);
    }
}
