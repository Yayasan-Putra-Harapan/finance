<?php

namespace App\Http\Controllers\Concerns;

use App\Models\Unit;
use Closure;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

trait ScopesToUnit
{
    /**
     * Unit yang sedang difilter untuk request ini. Bendahara Unit selalu dikunci ke unitnya
     * sendiri; peran tingkat yayasan boleh memilih unit tertentu lewat query `?unit_id=` atau
     * null untuk melihat semua unit.
     */
    protected function resolveUnitId(Request $request): ?int
    {
        $user = $request->user();

        if (! $user->canViewAllUnits()) {
            return $user->unit_id;
        }

        return $request->integer('unit_id') ?: null;
    }

    /**
     * Pilihan unit di formulir dan saringan: hanya unit sendiri bagi Bendahara Unit.
     *
     * @return Collection<int, Unit>
     */
    protected function unitTerlihat(Request $request): Collection
    {
        $user = $request->user();

        return Unit::query()
            ->when(! $user->canViewAllUnits(), fn ($q) => $q->whereKey($user->unit_id))
            ->orderBy('nama')
            ->get(['id', 'nama']);
    }

    /**
     * Pastikan Bendahara Unit hanya bisa menulis data ke unitnya sendiri.
     */
    protected function authorizeUnit(Request $request, int $unitId): void
    {
        $user = $request->user();

        abort_unless($user->canViewAllUnits() || $user->unit_id === $unitId, 403);
    }

    /**
     * Periksa lalu simpan dalam satu antrean per unit, supaya klik ganda tidak lolos dari pemeriksaan data ganda.
     *
     * @template T
     *
     * @param  Closure(): T  $kerja
     * @return T
     */
    protected function antrePerUnit(int $unitId, Closure $kerja): mixed
    {
        return DB::transaction(function () use ($unitId, $kerja) {
            Unit::query()->whereKey($unitId)->lockForUpdate()->first();

            return $kerja();
        });
    }
}
