<?php

namespace Tests\Feature\Keuangan;

use App\Enums\ApiAbility;
use App\Models\ApiClient;
use App\Models\KasBankAccount;
use App\Models\SesProjection;
use App\Models\TagihanSiswa;
use App\Models\Transaksi;
use App\Models\Unit;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ApiAnalitikBiTest extends TestCase
{
    use RefreshDatabase;

    private function createToken(array $abilities): string
    {
        $client = ApiClient::query()->create([
            'nama' => 'BI Client',
            'aktif' => true,
            'abilities' => $abilities,
        ]);

        return $client->createToken('bi', $abilities)->plainTextToken;
    }

    public function test_piutang_aging_computes_buckets_and_enforces_ability(): void
    {
        $unit = Unit::query()->create(['kode_unit' => 'SD', 'nama' => 'SD Putra Harapan', 'jenjang' => 'SD']);

        TagihanSiswa::query()->create([
            'unit_id' => $unit->id,
            'kode_siswa' => 'S-1',
            'nama_siswa' => 'Siswa 1',
            'jenis_tagihan' => 'spp',
            'periode' => '2026-12',
            'nominal' => 500_000,
            'sisa_tagihan' => 500_000,
            'status' => 'belum_bayar',
            'jatuh_tempo' => '2026-12-20',
        ]);
        TagihanSiswa::query()->create([
            'unit_id' => $unit->id,
            'kode_siswa' => 'S-2',
            'nama_siswa' => 'Siswa 2',
            'jenis_tagihan' => 'spp',
            'periode' => '2026-11',
            'nominal' => 400_000,
            'sisa_tagihan' => 300_000,
            'status' => 'sebagian',
            'jatuh_tempo' => '2026-11-25',
        ]);
        TagihanSiswa::query()->create([
            'unit_id' => $unit->id,
            'kode_siswa' => 'S-3',
            'nama_siswa' => 'Siswa 3',
            'jenis_tagihan' => 'spp',
            'periode' => '2026-08',
            'nominal' => 600_000,
            'sisa_tagihan' => 600_000,
            'status' => 'belum_bayar',
            'jatuh_tempo' => '2026-08-10',
        ]);

        $denied = $this->createToken([ApiAbility::Units->value]);
        $this->withToken($denied)
            ->getJson('/api/v1/laporan/piutang-aging?tanggal_acuan=2026-12-10')
            ->assertForbidden();

        app('auth')->forgetGuards();

        $allowed = $this->createToken([ApiAbility::LaporanRingkasan->value]);
        $this->withToken($allowed)
            ->getJson('/api/v1/laporan/piutang-aging?tanggal_acuan=2026-12-10')
            ->assertOk()
            ->assertJsonPath('data.jumlah_tagihan', 3)
            ->assertJsonPath('data.total_tunggakan', 1400000)
            ->assertJsonPath('data.aging.belum_jatuh_tempo.total', 500000)
            ->assertJsonPath('data.aging.1_30_hari.total', 300000)
            ->assertJsonPath('data.aging.lebih_90_hari.total', 600000);
    }

    public function test_arus_kas_proyeksi_ses_and_buku_besar_endpoints(): void
    {
        $unit = Unit::query()->create(['kode_unit' => 'SMP', 'nama' => 'SMP Putra Harapan', 'jenjang' => 'SMP']);
        $user = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $kas = KasBankAccount::query()->create(['unit_id' => $unit->id, 'nama' => 'Kas SMP', 'jenis' => 'kas', 'saldo' => 5_000_000]);

        Transaksi::query()->create([
            'unit_id' => $unit->id,
            'kas_bank_account_id' => $kas->id,
            'created_by' => $user->id,
            'jenis' => 'masuk',
            'kategori' => 'SPP',
            'nominal' => 2_000_000,
            'tanggal' => '2026-03-10',
            'keterangan' => 'SPP Maret',
        ]);
        Transaksi::query()->create([
            'unit_id' => $unit->id,
            'kas_bank_account_id' => $kas->id,
            'created_by' => $user->id,
            'jenis' => 'keluar',
            'kategori' => 'Operasional',
            'nominal' => 750_000,
            'tanggal' => '2026-03-15',
            'keterangan' => 'ATK Maret',
        ]);

        SesProjection::query()->create([
            'unit_id' => $unit->id,
            'kategori' => 'Operasional',
            'periode_proyeksi' => '2026-04',
            'alpha' => 0.30,
            'proyeksi' => 800_000,
            'mape' => 5.5,
            'computed_at' => now(),
        ]);

        $token = $this->createToken([
            ApiAbility::LaporanRingkasan->value,
            ApiAbility::Ews->value,
            ApiAbility::Transaksi->value,
        ]);

        $this->withToken($token)
            ->getJson('/api/v1/laporan/arus-kas?tahun=2026&kode_unit=SMP')
            ->assertOk()
            ->assertJsonPath('meta.total_pemasukan', 2000000)
            ->assertJsonPath('meta.total_pengeluaran', 750000)
            ->assertJsonPath('meta.surplus_defisit', 1250000)
            ->assertJsonCount(12, 'data');

        $this->withToken($token)
            ->getJson('/api/v1/proyeksi-ses?kode_unit=SMP')
            ->assertOk()
            ->assertJsonFragment(['kategori' => 'Operasional', 'periode_proyeksi' => '2026-04']);

        $this->withToken($token)
            ->getJson('/api/v1/buku-besar?kode_unit=SMP')
            ->assertOk()
            ->assertJsonFragment(['akun' => 'Pendapatan - SPP'])
            ->assertJsonFragment(['akun' => 'Beban - Operasional']);
    }
}
