<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\ApiAbility;
use App\Http\Controllers\Controller;
use App\Http\Resources\AnggaranResource;
use App\Models\Anggaran;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Endpoint baca RAB/anggaran beserta realisasinya, untuk Executive Dashboard dan
 * modul analitik. Ability: "read:anggaran". Lihat docs/api-anggaran.md.
 */
class AnggaranController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        abort_unless($request->user('sanctum')?->tokenCan(ApiAbility::Anggaran->value), 403, 'Token tidak memiliki akses ke data ini.');

        $request->validate([
            'kode_unit' => ['nullable', 'string'],
            'jenis' => ['nullable', 'string', 'in:pemasukan,pengeluaran'],
            'status' => ['nullable', 'string'],
            'tahun' => ['nullable', 'integer', 'min:2000', 'max:2100'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $anggaran = Anggaran::query()
            ->with('unit:id,kode_unit,nama')
            ->withSum('transaksis as terpakai', 'nominal')
            ->when($request->string('kode_unit')->toString(), fn ($q, $kode) => $q->whereHas('unit', fn ($q) => $q->where('kode_unit', $kode)))
            ->when($request->string('jenis')->toString(), fn ($q, $jenis) => $q->where('jenis', $jenis))
            ->when($request->string('status')->toString(), fn ($q, $status) => $q->where('status', $status))
            ->when($request->integer('tahun'), fn ($q, $tahun) => $q->whereDate('periode_mulai', '<=', "$tahun-12-31")->whereDate('periode_selesai', '>=', "$tahun-01-01"))
            ->orderByDesc('periode_mulai')
            ->orderByDesc('id')
            ->paginate($request->integer('per_page') ?: 25);

        return AnggaranResource::collection($anggaran)->response();
    }
}
