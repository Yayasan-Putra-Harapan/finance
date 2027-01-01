<?php

namespace App\Services;

use App\Models\EwsSetting;
use App\Models\SesProjection;
use App\Models\Transaksi;
use App\Models\Unit;
use Illuminate\Support\Carbon;

class SesService
{
    public const MIN_BULAN_HISTORIS = 6;

    /**
     * Nilai alpha yang diuji untuk mencari kesalahan (MAPE) terkecil.
     *
     * @var list<float>
     */
    private const ALPHA_CANDIDATES = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];

    /**
     * Ambil deret realisasi pengeluaran bulanan untuk satu unit & kategori, urut kronologis, dari bulan
     * pertama yang punya transaksi sampai bulan lengkap terakhir. Bulan tanpa transaksi bernilai 0.
     *
     * @return array<string, float> key = "YYYY-MM", value = total realisasi
     */
    public function deretHistoris(int $unitId, string $kategori): array
    {
        $deret = Transaksi::query()
            ->where('unit_id', $unitId)
            ->where('kategori', $kategori)
            ->where('jenis', 'keluar')
            // Bulan berjalan belum lengkap; mengikutkannya membuat proyeksi terlalu rendah.
            ->whereDate('tanggal', '<', now()->startOfMonth())
            ->get()
            ->groupBy(fn (Transaksi $t) => Carbon::parse($t->tanggal)->format('Y-m'))
            ->map(fn ($rows) => (float) $rows->sum('nominal'))
            ->sortKeys()
            ->all();

        if ($deret === []) {
            return [];
        }

        $lengkap = [];

        for ($bulan = Carbon::parse(array_key_first($deret).'-01'); $bulan->lessThan(now()->startOfMonth()); $bulan->addMonth()) {
            $lengkap[$bulan->format('Y-m')] = $deret[$bulan->format('Y-m')] ?? 0.0;
        }

        return $lengkap;
    }

    /**
     * Riwayat cukup bila ada transaksi pada minimal 6 bulan (bulan bernilai 0 tidak dihitung).
     *
     * @param  array<string, float>  $deret
     */
    public function riwayatCukup(array $deret): bool
    {
        return count(array_filter($deret)) >= self::MIN_BULAN_HISTORIS;
    }

    /**
     * F_{t+1} = alpha * X_t + (1 - alpha) * F_t, dengan F_1 = X_1.
     *
     * @param  list<float>  $actuals
     * @return list<float> forecast untuk setiap titik t=1..n, plus proyeksi n+1 di index terakhir
     */
    public function hitungForecast(array $actuals, float $alpha): array
    {
        $forecasts = [];
        $forecasts[0] = $actuals[0];

        foreach ($actuals as $t => $actual) {
            if ($t === 0) {
                continue;
            }
            $forecasts[$t] = $alpha * $actuals[$t - 1] + (1 - $alpha) * $forecasts[$t - 1];
        }

        $n = count($actuals) - 1;
        $forecasts[] = $alpha * $actuals[$n] + (1 - $alpha) * $forecasts[$n];

        return array_values($forecasts);
    }

    /**
     * MAPE dihitung dari t=2..n (titik pertama tidak punya forecast yang berarti karena F_1 = X_1).
     *
     * @param  list<float>  $actuals
     * @param  list<float>  $forecasts  hasil dari hitungForecast() (indeks n+1 = proyeksi, diabaikan)
     */
    public function hitungMape(array $actuals, array $forecasts): float
    {
        $errors = [];

        for ($t = 1; $t < count($actuals); $t++) {
            if ($actuals[$t] == 0.0) {
                continue;
            }
            $errors[] = abs(($actuals[$t] - $forecasts[$t]) / $actuals[$t]);
        }

        if ($errors === []) {
            return 0.0;
        }

        return (array_sum($errors) / count($errors)) * 100;
    }

    /**
     * Uji setiap nilai alpha kandidat pada satu deret: MAPE dan proyeksi periode berikutnya.
     *
     * @param  list<float>  $actuals
     * @return list<array{alpha: float, mape: float, proyeksi: float}>
     */
    public function ujiAlpha(array $actuals): array
    {
        return array_map(function (float $alpha) use ($actuals) {
            $forecasts = $this->hitungForecast($actuals, $alpha);

            return [
                'alpha' => $alpha,
                'mape' => $this->hitungMape($actuals, $forecasts),
                'proyeksi' => $forecasts[count($forecasts) - 1],
            ];
        }, self::ALPHA_CANDIDATES);
    }

    /**
     * Satu alpha untuk seluruh sistem: nilai tetap (EwsSetting::alpha_ses) bila diatur, selain itu
     * alpha dengan rata-rata MAPE terkecil dari eksperimen seluruh deret.
     */
    public function alphaSistem(): float
    {
        return EwsSetting::current()->alpha_ses
            ?? $this->eksperimen()['terbaik']['alpha']
            ?? self::ALPHA_CANDIDATES[0];
    }

    /**
     * Proyeksi bulan berikutnya untuk satu unit & kategori dengan alpha sistem.
     *
     * @return array{alpha: float, mape: float, proyeksi: float, uji: list<array{alpha: float, mape: float, proyeksi: float}>}|null null jika data historis < 6 bulan
     */
    public function proyeksikan(int $unitId, string $kategori): ?array
    {
        $deret = $this->deretHistoris($unitId, $kategori);

        if (! $this->riwayatCukup($deret)) {
            return null;
        }

        $actuals = array_values($deret);
        $alpha = $this->alphaSistem();
        $forecasts = $this->hitungForecast($actuals, $alpha);

        return [
            'alpha' => $alpha,
            'mape' => $this->hitungMape($actuals, $forecasts),
            'proyeksi' => $forecasts[count($forecasts) - 1],
            'uji' => $this->ujiAlpha($actuals),
        ];
    }

    /**
     * Eksperimen peramalan (proposal Bab III, Increment 2): rata-rata MAPE tiap alpha di seluruh
     * deret unit x kategori pengeluaran yang punya riwayat >= 6 bulan. Alpha dengan rata-rata
     * MAPE terkecil adalah kandidat parameter tetap sistem.
     *
     * @return array{jumlah_deret: int, per_alpha: list<array{alpha: float, mape: float}>, terbaik: array{alpha: float, mape: float}|null}
     */
    public function eksperimen(): array
    {
        $totals = [];
        $jumlah = 0;

        foreach (Unit::query()->pluck('id') as $unitId) {
            $kategoris = Transaksi::query()->where('unit_id', $unitId)->where('jenis', 'keluar')->distinct()->pluck('kategori');

            foreach ($kategoris as $kategori) {
                $deret = $this->deretHistoris($unitId, $kategori);

                if (! $this->riwayatCukup($deret)) {
                    continue;
                }

                $jumlah++;

                foreach ($this->ujiAlpha(array_values($deret)) as $baris) {
                    $totals[(string) $baris['alpha']][] = $baris['mape'];
                }
            }
        }

        $perAlpha = [];

        foreach ($totals as $alpha => $mapes) {
            $perAlpha[] = ['alpha' => (float) $alpha, 'mape' => array_sum($mapes) / count($mapes)];
        }

        $terbaik = array_reduce($perAlpha, fn ($c, $b) => $c === null || $b['mape'] < $c['mape'] ? $b : $c);

        return ['jumlah_deret' => $jumlah, 'per_alpha' => $perAlpha, 'terbaik' => $terbaik];
    }

    /**
     * Hitung proyeksi terbaik dan simpan sebagai record SesProjection untuk periode berikutnya.
     */
    public function proyeksikanDanSimpan(int $unitId, string $kategori): ?SesProjection
    {
        $hasil = $this->proyeksikan($unitId, $kategori);

        if ($hasil === null) {
            return null;
        }

        // Deret berakhir di bulan lengkap terakhir, jadi bulan yang diproyeksikan adalah bulan berjalan.
        $periodeProyeksi = now()->format('Y-m');

        return SesProjection::query()->updateOrCreate(
            ['unit_id' => $unitId, 'kategori' => $kategori, 'periode_proyeksi' => $periodeProyeksi],
            [
                'alpha' => $hasil['alpha'],
                'proyeksi' => $hasil['proyeksi'],
                'mape' => min($hasil['mape'], 9999.99),
                'computed_at' => now(),
            ],
        );
    }
}
