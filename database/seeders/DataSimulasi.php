<?php

namespace Database\Seeders;

use Random\Engine\Mt19937;
use Random\Randomizer;

/**
 * Pembangkit data simulasi pengeluaran bulanan, Januari 2025 s.d. Desember 2026.
 *
 * realisasi = basis kategori x skala unit x kenaikan tahun x pola musiman x variasi acak
 *
 * Variasi acak memakai benih (seed) tetap, jadi nilainya selalu sama setiap kali dibuat ulang.
 * Pola dan pagu ditetapkan dari asumsi kegiatan sekolah, bukan disesuaikan dengan hasil pengujian.
 */
class DataSimulasi
{
    public const TAHUN = [2025, 2026];

    private const BENIH = 2026;

    private const KENAIKAN_PER_TAHUN = 0.05;

    /** Skala belanja tiap unit terhadap basis. */
    private const SKALA_UNIT = ['SD-01' => 1.0, 'SMP-01' => 0.9, 'SMA-01' => 1.1];

    /** Kelonggaran pagu RAB terhadap rencana belanja setahun: ada unit yang longgar, pas, dan ketat. */
    private const KELONGGARAN_PAGU = ['SD-01' => 1.05, 'SMP-01' => 1.0, 'SMA-01' => 0.95];

    /**
     * basis: belanja per bulan pada 2025. variasi: batas variasi acak (0.08 = kurang lebih 8%).
     * musim: faktor Januari s.d. Desember.
     * - Gaji: tetap tiap bulan, THR sebulan gaji pada Maret (Idulfitri 2025 dan 2026).
     * - Operasional: naik saat ujian akhir (Juni), tahun ajaran baru (Juli), dan ujian semester (Desember).
     * - Pemeliharaan: perbaikan besar saat libur sekolah (Juni, Juli, Desember).
     */
    public const KATEGORI = [
        'Gaji' => ['basis' => 38_000_000, 'variasi' => 0.02, 'musim' => [1, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1]],
        'Operasional' => ['basis' => 18_000_000, 'variasi' => 0.08, 'musim' => [1, 0.95, 0.95, 1, 1.05, 1.2, 1.4, 1.1, 1, 1, 0.95, 1.15]],
        'Pemeliharaan' => ['basis' => 4_500_000, 'variasi' => 0.2, 'musim' => [0.8, 0.8, 0.8, 0.9, 0.9, 1.4, 1.8, 1, 0.9, 0.9, 0.8, 1.2]],
    ];

    /**
     * @return array<string, array<string, array<string, float>>> [kode unit][kategori]["YYYY-MM"] = realisasi
     */
    public static function realisasi(): array
    {
        $acak = new Randomizer(new Mt19937(self::BENIH));
        $hasil = [];

        foreach (array_keys(self::SKALA_UNIT) as $kode) {
            foreach (self::KATEGORI as $kategori => $k) {
                foreach (self::TAHUN as $tahun) {
                    foreach ($k['musim'] as $i => $faktor) {
                        $variasi = 1 + $acak->getFloat(-$k['variasi'], $k['variasi']);
                        $hasil[$kode][$kategori][sprintf('%d-%02d', $tahun, $i + 1)]
                            = round(self::basis($kode, $kategori, $tahun) * $faktor * $variasi, -3);
                    }
                }
            }
        }

        return $hasil;
    }

    /** Pagu RAB setahun = rencana belanja (tanpa variasi acak) x kelonggaran, dibulatkan ke jutaan. */
    public static function pagu(string $kode, string $kategori, int $tahun): float
    {
        $rencana = self::basis($kode, $kategori, $tahun) * array_sum(self::KATEGORI[$kategori]['musim']);

        return round($rencana * self::KELONGGARAN_PAGU[$kode], -6);
    }

    /** Penerimaan SPP per bulan: 20% di atas belanja dasar supaya kas unit tetap positif. */
    public static function spp(string $kode, int $tahun): float
    {
        $belanja = array_sum(array_map(fn (string $k) => self::basis($kode, $k, $tahun), array_keys(self::KATEGORI)));

        return round($belanja * 1.2, -5);
    }

    private static function basis(string $kode, string $kategori, int $tahun): float
    {
        return self::KATEGORI[$kategori]['basis'] * self::SKALA_UNIT[$kode]
            * (1 + self::KENAIKAN_PER_TAHUN) ** ($tahun - self::TAHUN[0]);
    }
}
