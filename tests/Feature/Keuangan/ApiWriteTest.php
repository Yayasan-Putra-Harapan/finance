<?php

namespace Tests\Feature\Keuangan;

use App\Enums\ApiAbility;
use App\Models\ApiClient;
use App\Models\Karyawan;
use App\Models\Penggajian;
use App\Models\Siswa;
use App\Models\Unit;
use App\Models\User;
use App\Models\Vendor;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ApiWriteTest extends TestCase
{
    use RefreshDatabase;

    private function createToken(array $abilities): string
    {
        $client = ApiClient::query()->create([
            'nama' => 'Write Client',
            'aktif' => true,
            'abilities' => $abilities,
        ]);

        return $client->createToken('write', $abilities)->plainTextToken;
    }

    public function test_post_tagihan_siswa_enforces_ability_and_creates_unpaid_bill(): void
    {
        Unit::query()->create(['kode_unit' => 'SD', 'nama' => 'SD Putra Harapan', 'jenjang' => 'SD']);
        Siswa::query()->create(['kode_siswa' => 'S-001', 'nama_siswa' => 'Ahmad Fajar', 'kode_unit' => 'SD', 'status_aktif' => true]);

        $readOnly = $this->createToken([ApiAbility::TagihanSiswa->value]);
        $this->withToken($readOnly)
            ->postJson('/api/v1/tagihan-siswa', [
                'kode_unit' => 'SD',
                'kode_siswa' => 'S-001',
                'jenis_tagihan' => 'uang_pangkal',
                'periode' => '2026-07',
                'nominal' => 3_500_000,
                'jatuh_tempo' => '2026-07-15',
            ])
            ->assertForbidden();

        app('auth')->forgetGuards();

        $writeToken = $this->createToken([ApiAbility::WriteTagihanSiswa->value]);
        $this->withToken($writeToken)
            ->postJson('/api/v1/tagihan-siswa', [
                'kode_unit' => 'SD',
                'kode_siswa' => 'S-001',
                'jenis_tagihan' => 'uang_pangkal',
                'periode' => '2026-07',
                'nominal' => 3_500_000,
                'jatuh_tempo' => '2026-07-15',
            ])
            ->assertCreated()
            ->assertJsonPath('data.nama_siswa', 'Ahmad Fajar')
            ->assertJsonPath('data.status', 'belum_bayar');
    }

    public function test_post_hutang_vendor_enforces_ability_and_creates_unpaid_debt(): void
    {
        Unit::query()->create(['kode_unit' => 'BOARDING', 'nama' => 'Boarding School', 'jenjang' => 'Boarding']);
        Vendor::query()->create(['kode_vendor' => 'V-01', 'nama' => 'CV Berkah Pangan']);

        $writeToken = $this->createToken([ApiAbility::WriteHutangVendor->value]);
        $this->withToken($writeToken)
            ->postJson('/api/v1/hutang-vendor', [
                'kode_unit' => 'BOARDING',
                'kode_vendor' => 'V-01',
                'nomor_invoice' => 'INV-001',
                'deskripsi' => 'Bahan makanan minggu 1',
                'nominal' => 2_400_000,
                'jatuh_tempo' => '2026-12-20',
            ])
            ->assertCreated()
            ->assertJsonPath('data.vendor.nama', 'CV Berkah Pangan')
            ->assertJsonPath('data.status', 'belum_lunas');
    }

    public function test_post_penggajian_hitung_presensi_computes_draft_and_skips_paid(): void
    {
        $unit = Unit::query()->create(['kode_unit' => 'SMP', 'nama' => 'SMP Putra Harapan', 'jenjang' => 'SMP']);
        Karyawan::query()->create(['kode_pegawai' => 'NIP-1', 'nama_pegawai' => 'Budi', 'kode_unit' => 'SMP', 'status_aktif' => true]);

        Penggajian::query()->create([
            'unit_id' => $unit->id,
            'kode_pegawai' => 'NIP-2',
            'nama_pegawai' => 'Siti',
            'periode' => '2026-12',
            'gaji_pokok' => 3_500_000,
            'tunjangan' => 0,
            'potongan' => 0,
            'total_gaji' => 3_500_000,
            'status' => 'dibayar',
        ]);

        $writeToken = $this->createToken([ApiAbility::WritePenggajian->value]);
        $this->withToken($writeToken)
            ->postJson('/api/v1/penggajian/hitung-presensi', [
                'kode_unit' => 'SMP',
                'periode' => '2026-12',
                'items' => [
                    ['kode_pegawai' => 'NIP-1', 'hadir' => 22, 'terlambat' => 1, 'alpha' => 0, 'lembur_jam' => 2],
                    ['kode_pegawai' => 'NIP-2', 'hadir' => 20, 'terlambat' => 0, 'alpha' => 0, 'lembur_jam' => 0],
                ],
            ])
            ->assertOk()
            ->assertJsonPath('data.diproses', 1)
            ->assertJsonPath('data.dilewati_dibayar', 1);

        $this->assertDatabaseHas('penggajians', [
            'kode_pegawai' => 'NIP-1',
            'periode' => '2026-12',
            'status' => 'draft',
            'sumber_presensi' => 'api_presensi',
        ]);
    }

    public function test_api_requests_are_logged_and_visible_to_admin(): void
    {
        Unit::query()->create(['kode_unit' => 'SD', 'nama' => 'SD Putra Harapan', 'jenjang' => 'SD']);
        Vendor::query()->create(['kode_vendor' => 'V-01', 'nama' => 'CV Berkah']);
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);

        $token = $this->createToken([ApiAbility::Units->value, ApiAbility::WriteHutangVendor->value]);

        $this->withToken($token)->getJson('/api/v1/units')->assertOk();
        $this->withToken($token)->postJson('/api/v1/hutang-vendor', [
            'kode_unit' => 'SD',
            'kode_vendor' => 'V-01',
            'deskripsi' => 'Beli spidol',
            'nominal' => 100_000,
            'jatuh_tempo' => '2026-12-20',
        ])->assertCreated();

        $this->assertDatabaseHas('api_access_logs', [
            'method' => 'GET',
            'endpoint' => '/api/v1/units',
            'aksi' => 'ambil_data',
            'status_code' => 200,
        ]);

        $this->assertDatabaseHas('api_access_logs', [
            'method' => 'POST',
            'endpoint' => '/api/v1/hutang-vendor',
            'aksi' => 'ubah_data',
            'status_code' => 201,
        ]);

        $this->actingAs($admin)->get('/keuangan/api-clients')->assertOk();
        $this->actingAs($admin)->get('/keuangan/api-clients?aksi=ubah_data')->assertOk();
    }
}
