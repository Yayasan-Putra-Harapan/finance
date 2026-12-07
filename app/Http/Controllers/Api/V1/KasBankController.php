<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\ApiAbility;
use App\Http\Controllers\Controller;
use App\Models\KasBankAccount;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Endpoint baca saldo akun kas dan bank per unit. Nomor rekening sengaja tidak
 * disertakan. Ability: "read:kas-bank". Lihat docs/api-kas-bank.md.
 */
class KasBankController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        abort_unless($request->user('sanctum')?->tokenCan(ApiAbility::KasBank->value), 403, 'Token tidak memiliki akses ke data ini.');

        $request->validate([
            'kode_unit' => ['nullable', 'string'],
            'jenis' => ['nullable', 'string', 'in:kas,bank'],
        ]);

        $akun = KasBankAccount::query()
            ->with('unit:id,kode_unit,nama')
            ->when($request->string('kode_unit')->toString(), fn ($q, $kode) => $q->whereHas('unit', fn ($q) => $q->where('kode_unit', $kode)))
            ->when($request->string('jenis')->toString(), fn ($q, $jenis) => $q->where('jenis', $jenis))
            ->orderBy('unit_id')
            ->orderBy('nama')
            ->get();

        return response()->json([
            'data' => $akun->map(fn (KasBankAccount $a) => [
                'id' => $a->id,
                'unit' => ['kode_unit' => $a->unit->kode_unit, 'nama' => $a->unit->nama],
                'nama' => $a->nama,
                'jenis' => $a->jenis,
                'saldo' => (float) $a->saldo,
            ])->values(),
            'meta' => ['total_saldo' => (float) $akun->sum('saldo')],
        ]);
    }
}
