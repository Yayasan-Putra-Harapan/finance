<?php

namespace App\Console\Commands\Penggajian;

use App\Models\Unit;
use App\Services\PayrollCalculatorService;
use App\Services\PresensiClient;
use Illuminate\Console\Command;

class TarikPresensi extends Command
{
    protected $signature = 'penggajian:tarik-presensi {periode? : Format YYYY-MM, default bulan ini} {--unit= : Kode unit opsional} {--gaji-pokok=3500000 : Gaji pokok default jika belum ada riwayat}';

    protected $description = 'Tarik rekap presensi bulanan dari Sistem Presensi (Paket H) dan hitung draf gaji otomatis';

    public function handle(PresensiClient $client, PayrollCalculatorService $calculator): int
    {
        if (! $client->isConfigured()) {
            $this->error('YAYASAN_PRESENSI_API_URL / YAYASAN_PRESENSI_API_TOKEN belum diatur di .env.');

            return self::FAILURE;
        }

        $periode = (string) ($this->argument('periode') ?? now()->format('Y-m'));
        $kodeUnit = $this->option('unit');
        $gajiPokokDefault = (float) $this->option('gaji-pokok');

        $units = Unit::query()
            ->when(filled($kodeUnit), fn ($q) => $q->where('kode_unit', $kodeUnit))
            ->get();

        $totalDiproses = 0;

        foreach ($units as $unit) {
            $hasil = $calculator->generateDariApi($client, $unit, $periode, $gajiPokokDefault);
            $totalDiproses += $hasil['diproses'];
            $this->info("{$unit->kode_unit}: {$hasil['diproses']} draf gaji dihitung ({$hasil['dilewati_dibayar']} dibayar dilewati).");
        }

        $this->info("Selesai. Total {$totalDiproses} draf gaji diperbarui untuk periode {$periode}.");

        return self::SUCCESS;
    }
}
