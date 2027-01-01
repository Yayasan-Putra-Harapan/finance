<?php

namespace App\Console\Commands;

use App\Services\EvaluasiEwsService;
use App\Services\EwsService;
use App\Services\SesService;
use Illuminate\Console\Command;

/**
 * Evaluasi EWS (laporan TA 3.3.4): confusion matrix status proyeksi terhadap status aktual.
 */
class ConfusionMatrixEws extends Command
{
    protected $signature = 'ews:confusion-matrix {--csv= : Simpan rincian tiap bulan yang diuji ke berkas CSV}';

    protected $description = 'Bandingkan status EWS hasil proyeksi dengan status aktual memakai confusion matrix';

    public function handle(EvaluasiEwsService $evaluasi): int
    {
        $hasil = $evaluasi->confusionMatrix();

        if ($hasil['total'] === 0) {
            $this->warn('Belum ada bulan yang bisa diuji (butuh riwayat minimal '.SesService::MIN_BULAN_HISTORIS.' bulan sebelum bulan uji).');

            return self::FAILURE;
        }

        $label = array_map(EwsService::label(...), EvaluasiEwsService::STATUS);

        $this->info("Alpha: {$hasil['alpha']}");
        $this->table(
            ['Aktual \\ Proyeksi', ...$label, 'Jumlah'],
            array_map(
                fn (string $aktual) => [EwsService::label($aktual), ...array_values($hasil['matriks'][$aktual]), array_sum($hasil['matriks'][$aktual])],
                EvaluasiEwsService::STATUS,
            ),
        );
        $this->info("Tingkat kesesuaian: {$hasil['sesuai']}/{$hasil['total']} = ".number_format($hasil['tingkat_kesesuaian'], 2).'%');

        if ($csv = $this->option('csv')) {
            $berkas = @fopen($csv, 'w');

            if ($berkas === false) {
                $this->error("Berkas {$csv} tidak bisa ditulis.");

                return self::FAILURE;
            }

            fputcsv($berkas, array_keys($hasil['rincian'][0]), escape: '');

            foreach ($hasil['rincian'] as $baris) {
                fputcsv($berkas, $baris, escape: '');
            }

            fclose($berkas);
            $this->info("Rincian disimpan ke {$csv}");
        }

        return self::SUCCESS;
    }
}
