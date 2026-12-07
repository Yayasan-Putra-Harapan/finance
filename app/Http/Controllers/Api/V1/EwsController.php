<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\ApiAbility;
use App\Http\Controllers\Controller;
use App\Models\Anggaran;
use App\Services\EwsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Endpoint baca status Early Warning System (aman, waspada, kritis, melebihi
 * anggaran) per RAB pengeluaran yang disetujui. Ability: "read:ews".
 * Lihat docs/api-ews.md.
 */
class EwsController extends Controller
{
    public function __construct(private readonly EwsService $ewsService) {}

    public function index(Request $request): JsonResponse
    {
        abort_unless($request->user('sanctum')?->tokenCan(ApiAbility::Ews->value), 403, 'Token tidak memiliki akses ke data ini.');

        $request->validate([
            'kode_unit' => ['nullable', 'string'],
            'status_ews' => ['nullable', 'string', 'in:aman,waspada,kritis,melebihi_anggaran'],
            'tahun' => ['nullable', 'integer', 'min:2000', 'max:2100'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $anggaran = Anggaran::query()
            ->with('unit:id,kode_unit,nama')
            ->where('jenis', 'pengeluaran')
            ->where('status', 'disetujui')
            ->when($request->string('kode_unit')->toString(), fn ($q, $kode) => $q->whereHas('unit', fn ($q) => $q->where('kode_unit', $kode)))
            ->when($request->string('status_ews')->toString(), fn ($q, $status) => $q->where('status_ews', $status))
            ->when($request->integer('tahun'), fn ($q, $tahun) => $q->whereDate('periode_mulai', '<=', "$tahun-12-31")->whereDate('periode_selesai', '>=', "$tahun-01-01"))
            ->orderBy('unit_id')
            ->orderBy('kategori')
            ->paginate($request->integer('per_page') ?: 25);

        return response()->json([
            'data' => $anggaran->getCollection()->map(fn (Anggaran $a) => [
                'id' => $a->id,
                'unit' => ['kode_unit' => $a->unit->kode_unit, 'nama' => $a->unit->nama],
                'kategori' => $a->kategori,
                'pagu' => (float) $a->pagu,
                'realisasi' => $a->realisasi(),
                'rasio_serapan' => round($this->ewsService->hitungRasioSerapan($a), 2),
                'rasio_proyeksi' => $a->rasio_proyeksi,
                'status_ews' => $a->status_ews,
                'status_label' => EwsService::label($a->status_ews),
            ])->values(),
            'meta' => [
                'current_page' => $anggaran->currentPage(),
                'last_page' => $anggaran->lastPage(),
                'per_page' => $anggaran->perPage(),
                'total' => $anggaran->total(),
            ],
        ]);
    }
}
