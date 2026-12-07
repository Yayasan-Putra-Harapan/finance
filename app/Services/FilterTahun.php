<?php

namespace App\Services;

use App\Models\Anggaran;
use App\Models\Transaksi;
use Carbon\CarbonInterface;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

/**
 * Filter tahun untuk dashboard dan laporan: `?tahun=2025`. Hanya tahun yang punya data
 * (sejak transaksi atau RAB paling awal sampai tahun ini) yang dianggap sah.
 */
class FilterTahun
{
    /**
     * @return list<int> Tahun terbaru lebih dulu.
     */
    public static function daftar(): array
    {
        $sekarang = now()->year;
        $awal = collect([Transaksi::query()->min('tanggal'), Anggaran::query()->min('periode_mulai')])
            ->filter()
            ->map(fn ($t) => Carbon::parse($t)->year)
            ->min() ?? $sekarang;

        return range($sekarang, min($awal, $sekarang));
    }

    public static function tahun(Request $request): int
    {
        $tahun = $request->integer('tahun');

        return in_array($tahun, self::daftar(), true) ? $tahun : now()->year;
    }

    /**
     * Awal dan akhir tahun terpilih; tahun berjalan berhenti di hari ini.
     *
     * @return array{0: CarbonInterface, 1: CarbonInterface}
     */
    public static function periode(int $tahun): array
    {
        return [
            Carbon::create($tahun, 1, 1)->startOfDay(),
            $tahun === now()->year ? now() : Carbon::create($tahun, 12, 31)->endOfDay(),
        ];
    }
}
