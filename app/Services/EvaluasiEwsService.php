<?php

namespace App\Services;

use App\Models\Anggaran;
use App\Models\EwsSetting;
use Illuminate\Support\Carbon;

/**
 * Evaluasi status EWS dengan confusion matrix 4x4 (laporan TA 3.3.4): status hasil proyeksi dibandingkan
 * dengan status aktual pada bulan yang sama, per kategori anggaran per unit.
 */
class EvaluasiEwsService
{
    public const STATUS = [
        EwsService::STATUS_AMAN,
        EwsService::STATUS_WASPADA,
        EwsService::STATUS_KRITIS,
        EwsService::STATUS_MELEBIHI,
    ];

    public function __construct(
        private readonly SesService $sesService,
        private readonly EwsService $ewsService,
    ) {}

    /**
     * Bulan yang diuji: bulan lengkap dalam periode RAB dengan riwayat minimal 6 bulan sebelumnya.
     * Proyeksi tiap bulan hanya memakai data sebelum bulan itu. Status aktual memakai rumus dan batas
     * yang sama, dengan proyeksi diganti realisasi bulan itu.
     *
     * @return array{
     *     alpha: float,
     *     total: int,
     *     sesuai: int,
     *     tingkat_kesesuaian: float,
     *     matriks: array<string, array<string, int>>,
     *     rincian: list<array{unit: string, kategori: string, bulan: string, pagu: float, realisasi_sebelumnya: float, proyeksi: float, aktual: float, rasio_proyeksi: float, rasio_aktual: float, status_proyeksi: string, status_aktual: string}>
     * } matriks[status aktual][status proyeksi] = jumlah
     */
    public function confusionMatrix(): array
    {
        $alpha = $this->sesService->alphaSistem();
        $setting = EwsSetting::current();
        $matriks = array_fill_keys(self::STATUS, array_fill_keys(self::STATUS, 0));
        $rincian = [];

        $anggarans = Anggaran::query()
            ->with('unit:id,nama')
            ->where('jenis', 'pengeluaran')
            ->where('status', 'disetujui')
            ->where('pagu', '>', 0)
            ->orderBy('unit_id')->orderBy('kategori')->orderBy('periode_mulai')
            ->get();

        foreach ($anggarans as $anggaran) {
            $deret = $this->sesService->deretHistoris($anggaran->unit_id, $anggaran->kategori);
            $pagu = (float) $anggaran->pagu;

            foreach (array_keys($deret) as $i => $bulan) {
                $awal = Carbon::parse("{$bulan}-01");
                $riwayat = array_slice($deret, 0, $i, true);

                if (! $anggaran->mencakupBulan($awal) || ! $this->sesService->riwayatCukup($riwayat)) {
                    continue;
                }

                $forecasts = $this->sesService->hitungForecast(array_values($riwayat), $alpha);
                $proyeksi = $forecasts[count($forecasts) - 1];
                $sebelumnya = $anggaran->realisasiAntara(null, $awal);
                $aktual = $anggaran->realisasiAntara($awal, $awal->copy()->addMonth());

                $rasioProyeksi = EwsService::rasio($sebelumnya + $proyeksi, $pagu);
                $rasioAktual = EwsService::rasio($sebelumnya + $aktual, $pagu);
                $statusProyeksi = $this->ewsService->klasifikasikanProyeksi($rasioProyeksi, $sebelumnya > $pagu, $setting);
                $statusAktual = $this->ewsService->klasifikasikanProyeksi($rasioAktual, $sebelumnya + $aktual > $pagu, $setting);

                $matriks[$statusAktual][$statusProyeksi]++;
                $rincian[] = [
                    'unit' => $anggaran->unit->nama,
                    'kategori' => $anggaran->kategori,
                    'bulan' => $bulan,
                    'pagu' => $pagu,
                    'realisasi_sebelumnya' => $sebelumnya,
                    'proyeksi' => round($proyeksi, 2),
                    'aktual' => $aktual,
                    'rasio_proyeksi' => $rasioProyeksi,
                    'rasio_aktual' => $rasioAktual,
                    'status_proyeksi' => $statusProyeksi,
                    'status_aktual' => $statusAktual,
                ];
            }
        }

        $total = count($rincian);
        $sesuai = array_sum(array_map(fn (string $s) => $matriks[$s][$s], self::STATUS));

        return [
            'alpha' => $alpha,
            'total' => $total,
            'sesuai' => $sesuai,
            'tingkat_kesesuaian' => $total > 0 ? $sesuai / $total * 100 : 0.0,
            'matriks' => $matriks,
            'rincian' => $rincian,
        ];
    }
}
