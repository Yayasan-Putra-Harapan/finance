<?php

use App\Services\MasterDataClient;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Data statis disalin dari Master Data Yayasan tiap malam; unit lebih dulu karena yang lain merujuk kodenya.
foreach (['units', 'orang-tua', 'siswa', 'karyawan', 'vendors', 'tahun-ajaran'] as $i => $data) {
    Schedule::command("master:sync-{$data}")
        ->dailyAt(sprintf('00:%02d', $i * 5))
        ->when(fn () => app(MasterDataClient::class)->isConfigured());
}

// Rasio serapan bergantung waktu, jadi status EWS dievaluasi ulang tiap hari walau tanpa transaksi baru.
Schedule::command('ews:evaluasi')->dailyAt('01:00');
Schedule::command('tagihan:ingatkan')->dailyAt('07:00');
