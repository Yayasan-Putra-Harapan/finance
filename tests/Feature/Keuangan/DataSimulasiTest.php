<?php

namespace Tests\Feature\Keuangan;

use App\Models\EwsSetting;
use App\Models\KasBankAccount;
use App\Models\Transaksi;
use App\Models\Unit;
use App\Services\EvaluasiEwsService;
use App\Services\SesService;
use Database\Seeders\DataSimulasi;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

/**
 * Data simulasi untuk eksperimen alpha dan evaluasi EWS (laporan TA 3.2.2).
 */
class DataSimulasiTest extends TestCase
{
    use RefreshDatabase;

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_seeder_membuat_24_bulan_data_yang_berbeda_tiap_unit_dan_kategori(): void
    {
        Carbon::setTestNow('2027-01-02');
        $this->seed();

        $ses = app(SesService::class);
        $deret = [];

        foreach (Unit::query()->pluck('id') as $unitId) {
            foreach (['Gaji', 'Operasional', 'Pemeliharaan'] as $kategori) {
                $deret[] = array_values($ses->deretHistoris($unitId, $kategori));
            }
        }

        $this->assertCount(9, $deret);

        // Pola relatif (dibagi bulan pertama) harus unik, bukan satu pola yang dikali skala.
        $pola = array_map(fn (array $d) => json_encode(array_map(fn ($n) => round($n / $d[0], 3), $d)), $deret);
        $this->assertCount(9, array_unique($pola));

        foreach ($deret as $d) {
            $this->assertCount(24, $d);
            $this->assertGreaterThan(0, min($d));
        }

        $this->assertSame($ses->eksperimen()['terbaik']['alpha'], EwsSetting::current()->alpha_ses);
        $this->assertSame(9 * 18, app(EvaluasiEwsService::class)->confusionMatrix()['total']);
        $this->assertGreaterThan(0, KasBankAccount::query()->min('saldo'));
    }

    public function test_seeder_tidak_membuat_transaksi_bertanggal_masa_depan_dan_nilainya_tetap(): void
    {
        Carbon::setTestNow('2026-09-15');
        $this->seed();

        $this->assertSame(0, Transaksi::query()->whereDate('tanggal', '>', now())->count());

        // Nilai yang tercatat berasal dari pembangkit berbenih tetap, tidak bergantung kapan seeder dijalankan.
        $unit = Unit::query()->where('kode_unit', 'SMA-01')->sole();
        $this->assertSame(
            DataSimulasi::realisasi()['SMA-01']['Pemeliharaan']['2026-08'],
            app(SesService::class)->deretHistoris($unit->id, 'Pemeliharaan')['2026-08'],
        );
        $this->assertSame(DataSimulasi::realisasi(), DataSimulasi::realisasi());
    }
}
