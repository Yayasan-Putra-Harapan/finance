<?php

namespace Tests\Feature\Keuangan;

use App\Models\Karyawan;
use App\Models\Penggajian;
use App\Models\Unit;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class PenggajianPresensiTest extends TestCase
{
    use RefreshDatabase;

    public function test_store_with_hitung_otomatis_computes_tunjangan_potongan_and_total(): void
    {
        $unit = Unit::query()->create(['kode_unit' => 'SD', 'nama' => 'SD Putra Harapan', 'jenjang' => 'SD']);
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);

        $this->actingAs($admin)
            ->post(route('keuangan.penggajian.store'), [
                'unit_id' => $unit->id,
                'kode_pegawai' => 'NIP-01',
                'nama_pegawai' => 'Budi Santoso',
                'periode' => '2026-12',
                'gaji_pokok' => 4_000_000,
                'tunjangan' => 500_000,
                'potongan' => 0,
                'hitung_otomatis' => '1',
                'hari_hadir' => 20,
                'jumlah_terlambat' => 2,
                'jumlah_alpha' => 1,
                'jam_lembur' => 3,
            ])
            ->assertRedirect(route('keuangan.penggajian.index'));

        // tunjangan = 500_000 + (20 * 25_000) + (3 * 50_000) = 1_150_000
        // potongan = (2 * 25_000) + (1 * 100_000) = 150_000
        // total = 4_000_000 + 1_150_000 - 150_000 = 5_000_000
        $gaji = Penggajian::query()->first();
        $this->assertNotNull($gaji);
        $this->assertSame('1150000.00', $gaji->tunjangan);
        $this->assertSame('150000.00', $gaji->potongan);
        $this->assertSame('5000000.00', $gaji->total_gaji);
        $this->assertSame(20, $gaji->hari_hadir);
        $this->assertSame('manual', $gaji->sumber_presensi);
    }

    public function test_hitung_presensi_pulls_api_and_skips_paid_payrolls(): void
    {
        config([
            'services.yayasan_presensi.base_url' => 'https://presensi.putraharapan.my.id/api/v1',
            'services.yayasan_presensi.token' => 'token-presensi',
        ]);

        $unit = Unit::query()->create(['kode_unit' => 'SMP', 'nama' => 'SMP Putra Harapan', 'jenjang' => 'SMP']);
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);

        Karyawan::query()->create([
            'kode_pegawai' => 'NIP-10',
            'nama_pegawai' => 'Siti Aminah',
            'kode_unit' => 'SMP',
            'status_aktif' => true,
        ]);
        Karyawan::query()->create([
            'kode_pegawai' => 'NIP-11',
            'nama_pegawai' => 'Ahmad Fauzi',
            'kode_unit' => 'SMP',
            'status_aktif' => true,
        ]);

        Penggajian::query()->create([
            'unit_id' => $unit->id,
            'kode_pegawai' => 'NIP-11',
            'nama_pegawai' => 'Ahmad Fauzi',
            'periode' => '2026-12',
            'gaji_pokok' => 3_500_000,
            'tunjangan' => 0,
            'potongan' => 0,
            'total_gaji' => 3_500_000,
            'status' => 'dibayar',
        ]);

        Http::fake([
            'https://presensi.putraharapan.my.id/api/v1/rekap-presensi*' => Http::response([
                'data' => [
                    [
                        'kode_pegawai' => 'NIP-10',
                        'hadir' => 22,
                        'terlambat' => 1,
                        'alpha' => 0,
                        'lembur_jam' => 2,
                    ],
                    [
                        'kode_pegawai' => 'NIP-11',
                        'hadir' => 20,
                        'terlambat' => 0,
                        'alpha' => 0,
                        'lembur_jam' => 0,
                    ],
                ],
                'meta' => ['last_page' => 1],
            ]),
        ]);

        $this->actingAs($admin)
            ->post(route('keuangan.penggajian.hitung-presensi'), [
                'unit_id' => $unit->id,
                'periode' => '2026-12',
                'gaji_pokok_default' => 3_500_000,
            ])
            ->assertRedirect(route('keuangan.penggajian.index'));

        $siti = Penggajian::query()->where('kode_pegawai', 'NIP-10')->first();
        $this->assertNotNull($siti);
        $this->assertSame('api_presensi', $siti->sumber_presensi);
        $this->assertSame(22, $siti->hari_hadir);
        // 3_500_000 + (22*25_000 + 2*50_000) - (1*25_000) = 4_125_000
        $this->assertSame('4125000.00', $siti->total_gaji);

        // NIP-11 sudah dibayar, tidak ditimpa.
        $ahmad = Penggajian::query()->where('kode_pegawai', 'NIP-11')->first();
        $this->assertSame('3500000.00', $ahmad?->total_gaji);
    }

    public function test_cli_command_tarik_presensi_works(): void
    {
        config([
            'services.yayasan_presensi.base_url' => 'https://presensi.putraharapan.my.id/api/v1',
            'services.yayasan_presensi.token' => 'token-presensi',
        ]);

        Unit::query()->create(['kode_unit' => 'SMA', 'nama' => 'SMA Putra Harapan', 'jenjang' => 'SMA']);

        Http::fake([
            'https://presensi.putraharapan.my.id/api/v1/rekap-presensi*' => Http::response([
                'data' => [
                    ['kode_pegawai' => 'NIP-99', 'nama_pegawai' => 'Guru SMA', 'hadir' => 20, 'terlambat' => 0, 'alpha' => 0, 'lembur_jam' => 0],
                ],
                'meta' => ['last_page' => 1],
            ]),
        ]);

        $this->artisan('penggajian:tarik-presensi', ['periode' => '2026-12'])
            ->assertSuccessful();

        $this->assertDatabaseHas('penggajians', [
            'kode_pegawai' => 'NIP-99',
            'periode' => '2026-12',
            'sumber_presensi' => 'api_presensi',
        ]);
    }
}
