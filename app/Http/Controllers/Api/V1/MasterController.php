<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\ApiAbility;
use App\Http\Controllers\Controller;
use App\Models\MetodePembayaran;
use App\Models\Unit;
use App\Models\Vendor;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MasterController extends Controller
{
    public function units(Request $request): JsonResponse
    {
        abort_unless($request->user('sanctum')?->tokenCan(ApiAbility::Units->value), 403, 'Token tidak memiliki akses ke data ini.');

        $units = Unit::query()
            ->orderBy('nama')
            ->get(['id', 'kode_unit', 'nama', 'jenjang', 'jumlah_siswa']);

        return response()->json(['data' => $units]);
    }

    public function vendors(Request $request): JsonResponse
    {
        abort_unless($request->user('sanctum')?->tokenCan(ApiAbility::Vendors->value), 403, 'Token tidak memiliki akses ke data ini.');

        $vendors = Vendor::query()
            ->orderBy('nama')
            ->get(['id', 'kode_vendor', 'nama', 'kontak']);

        return response()->json(['data' => $vendors]);
    }

    public function metodePembayaran(Request $request): JsonResponse
    {
        abort_unless($request->user('sanctum')?->tokenCan(ApiAbility::MetodePembayaran->value), 403, 'Token tidak memiliki akses ke data ini.');

        $metode = MetodePembayaran::query()
            ->where('aktif', true)
            ->orderBy('nama')
            ->get(['id', 'nama', 'tipe']);

        return response()->json(['data' => $metode]);
    }
}
