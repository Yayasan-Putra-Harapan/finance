<?php

namespace Tests\Feature\Keuangan;

use App\Models\Anggaran;
use App\Models\EwsSetting;
use App\Models\Transaksi;
use App\Models\Unit;
use App\Models\User;
use App\Services\EvaluasiEwsService;
use App\Services\EwsService;
use App\Services\SesService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/**
 * Perhitungan EWS berbasis proyeksi SES dan evaluasinya dengan confusion matrix (laporan TA 3.3.2 dan 3.3.4).
 */
class EwsProyeksiTest extends TestCase
{
    use RefreshDatabase;

    private Unit $unit;

    private int $userId;

    protected function setUp(): void
    {
        parent::setUp();

        $this->unit = Unit::query()->create(['kode_unit' => 'U1', 'nama' => 'Unit Satu', 'jenjang' => 'SD']);
        $this->userId = User::factory()->create()->id;
        Carbon::setTestNow('2026-07-15');
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    private function rab(float $pagu, string $kategori = 'Operasional', string $selesai = '2026-12-31'): Anggaran
    {
        return Anggaran::query()->create([
            'unit_id' => $this->unit->id, 'jenis' => 'pengeluaran', 'kategori' => $kategori, 'pagu' => $pagu,
            'periode_mulai' => '2026-01-01', 'periode_selesai' => $selesai, 'status' => 'disetujui',
        ]);
    }

    private function catat(Anggaran $rab, float $nominal, string $tanggal): void
    {
        Transaksi::query()->create([
            'unit_id' => $rab->unit_id, 'anggaran_id' => $rab->id, 'created_by' => $this->userId,
            'jenis' => 'keluar', 'kategori' => $rab->kategori, 'nominal' => $nominal, 'tanggal' => $tanggal,
        ]);
    }

    /** @param  list<float>  $nominal  pengeluaran per bulan mulai Januari 2026 */
    private function catatBulanan(Anggaran $rab, array $nominal): void
    {
        foreach ($nominal as $i => $n) {
            $this->catat($rab, $n, sprintf('2026-%02d-10', $i + 1));
        }
    }

    public function test_bulan_berjalan_tidak_dihitung_dua_kali(): void
    {
        $rab = $this->rab(1000);
        $this->catatBulanan($rab, array_fill(0, 6, 100));
        $this->catat($rab, 60, '2026-07-05'); // masih di bawah proyeksi Juli (100)

        $this->assertSame(0.7, $rab->fresh()->rasio_proyeksi);
    }

    public function test_realisasi_bulan_berjalan_dipakai_bila_sudah_melewati_proyeksi(): void
    {
        $rab = $this->rab(1000);
        $this->catatBulanan($rab, array_fill(0, 6, 100));
        $this->catat($rab, 250, '2026-07-05');

        $this->assertSame(0.85, $rab->fresh()->rasio_proyeksi);
        $this->assertSame(EwsService::STATUS_WASPADA, $rab->fresh()->status_ews);
    }

    /** @return array<string, array{float, string}> */
    public static function batasStatus(): array
    {
        return [
            'di bawah 80%' => [0.7999, EwsService::STATUS_AMAN],
            'tepat 80%' => [0.80, EwsService::STATUS_WASPADA],
            'di bawah 90%' => [0.8999, EwsService::STATUS_WASPADA],
            'tepat 90%' => [0.90, EwsService::STATUS_KRITIS],
            'tepat 100%' => [1.00, EwsService::STATUS_KRITIS],
            'di atas 100%' => [1.0001, EwsService::STATUS_MELEBIHI],
        ];
    }

    #[DataProvider('batasStatus')]
    public function test_batas_status_sesuai_tabel_laporan(float $rasio, string $status): void
    {
        $this->assertSame($status, app(EwsService::class)->klasifikasikanProyeksi($rasio, false));
    }

    public function test_proyeksi_tidak_ditambahkan_setelah_periode_rab_berakhir(): void
    {
        $rab = $this->rab(1000, selesai: '2026-06-30');
        $this->catatBulanan($rab, array_fill(0, 6, 100));

        $this->assertSame(0.6, $rab->fresh()->rasio_proyeksi);
    }

    public function test_satu_alpha_dipakai_untuk_semua_deret(): void
    {
        // Deret naik: alpha terbaik besar. Deret naik-turun: alpha terbaik kecil.
        $this->catatBulanan($this->rab(1e6, 'Gaji'), [100, 200, 300, 400, 500, 600]);
        $this->catatBulanan($this->rab(1e6, 'Operasional'), [100, 105, 95, 105, 95, 105]);

        $ses = app(SesService::class);
        $alpha = $ses->eksperimen()['terbaik']['alpha'];

        $this->assertSame($alpha, $ses->proyeksikan($this->unit->id, 'Gaji')['alpha']);
        $this->assertSame($alpha, $ses->proyeksikan($this->unit->id, 'Operasional')['alpha']);
    }

    public function test_bulan_tanpa_transaksi_bernilai_nol_dalam_deret(): void
    {
        $rab = $this->rab(1e6);
        $this->catat($rab, 100, '2026-03-10');
        $this->catat($rab, 100, '2026-05-10');

        $this->assertEquals(
            ['2026-03' => 100, '2026-04' => 0, '2026-05' => 100, '2026-06' => 0],
            app(SesService::class)->deretHistoris($this->unit->id, 'Operasional'),
        );
    }

    public function test_proyeksi_disimpan_untuk_bulan_berjalan_walau_dihitung_tanggal_31(): void
    {
        $this->catatBulanan($this->rab(1e6), array_fill(0, 6, 100));
        Carbon::setTestNow('2026-07-31');

        $this->assertSame('2026-07', app(SesService::class)->proyeksikanDanSimpan($this->unit->id, 'Operasional')->periode_proyeksi);
    }

    public function test_confusion_matrix_membandingkan_status_proyeksi_dengan_status_aktual(): void
    {
        EwsSetting::current()->update(['alpha_ses' => 0.5]);
        // Juli: proyeksi 0.70 dan aktual 0.70 (Aman, Aman).
        // Agustus: proyeksi (700+100)/1000 = 0.80 Waspada, aktual (700+250)/1000 = 0.95 Kritis.
        // September: F = 0.5*250 + 0.5*100 = 175, (950+175)/1000 Melebihi, aktual 0.97 Kritis.
        $this->catatBulanan($this->rab(1000), [100, 100, 100, 100, 100, 100, 100, 250, 20, 5]);
        Carbon::setTestNow('2026-10-20'); // Oktober belum lengkap, tidak diuji

        $hasil = app(EvaluasiEwsService::class)->confusionMatrix();

        $this->assertSame(3, $hasil['total']);
        $this->assertSame(1, $hasil['sesuai']);
        $this->assertEqualsWithDelta(33.333, $hasil['tingkat_kesesuaian'], 0.001);
        // matriks[aktual][proyeksi]
        $this->assertSame(1, $hasil['matriks']['aman']['aman']);
        $this->assertSame(1, $hasil['matriks']['kritis']['waspada']);
        $this->assertSame(1, $hasil['matriks']['kritis']['melebihi_anggaran']);
        $this->assertSame(['2026-07', '2026-08', '2026-09'], array_column($hasil['rincian'], 'bulan'));
    }

    public function test_confusion_matrix_melewati_bulan_dengan_riwayat_kurang_dari_enam_bulan(): void
    {
        $this->catatBulanan($this->rab(1000), array_fill(0, 6, 100));

        $this->assertSame(0, app(EvaluasiEwsService::class)->confusionMatrix()['total']);
        $this->artisan('ews:confusion-matrix')->assertFailed();
    }

    public function test_command_confusion_matrix_menampilkan_kesesuaian_dan_menulis_csv(): void
    {
        $this->catatBulanan($this->rab(10_000), array_fill(0, 8, 100));
        Carbon::setTestNow('2026-09-01');
        $csv = tempnam(sys_get_temp_dir(), 'cm');

        $this->artisan('ews:confusion-matrix', ['--csv' => $csv])
            ->expectsOutputToContain('Tingkat kesesuaian: 2/2 = 100.00%')
            ->assertSuccessful();

        $this->assertCount(3, file($csv)); // judul kolom + Juli + Agustus
        unlink($csv);
    }
}
