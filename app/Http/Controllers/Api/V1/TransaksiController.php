<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\ApiAbility;
use App\Http\Controllers\Controller;
use App\Http\Resources\TransaksiResource;
use App\Models\Transaksi;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Endpoint baca transaksi pemasukan dan pengeluaran, untuk analitik dan audit
 * sistem lain. Ability: "read:transaksi". Lihat docs/api-transaksi.md.
 */
class TransaksiController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        abort_unless($request->user('sanctum')?->tokenCan(ApiAbility::Transaksi->value), 403, 'Token tidak memiliki akses ke data ini.');

        $request->validate([
            'kode_unit' => ['nullable', 'string'],
            'jenis' => ['nullable', 'string', 'in:masuk,keluar'],
            'kategori' => ['nullable', 'string'],
            'dari' => ['nullable', 'date'],
            'sampai' => ['nullable', 'date'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $transaksi = Transaksi::query()
            ->with('unit:id,kode_unit,nama')
            ->when($request->string('kode_unit')->toString(), fn ($q, $kode) => $q->whereHas('unit', fn ($q) => $q->where('kode_unit', $kode)))
            ->when($request->string('jenis')->toString(), fn ($q, $jenis) => $q->where('jenis', $jenis))
            ->when($request->string('kategori')->toString(), fn ($q, $kategori) => $q->where('kategori', $kategori))
            ->when($request->date('dari'), fn ($q, $dari) => $q->whereDate('tanggal', '>=', $dari))
            ->when($request->date('sampai'), fn ($q, $sampai) => $q->whereDate('tanggal', '<=', $sampai))
            ->orderByDesc('tanggal')
            ->orderByDesc('id')
            ->paginate($request->integer('per_page') ?: 25);

        return TransaksiResource::collection($transaksi)->response();
    }
}
