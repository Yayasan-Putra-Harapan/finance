<?php

namespace Tests\Feature\Keuangan;

use App\Enums\ApiAbility;
use App\Models\Anggaran;
use App\Models\ApiClient;
use App\Models\HutangVendor;
use App\Models\KasBankAccount;
use App\Models\MetodePembayaran;
use App\Models\Transaksi;
use App\Models\Unit;
use App\Models\User;
use App\Models\Vendor;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class PengembanganLanjutanTest extends TestCase
{
    use RefreshDatabase;

    public function test_hutang_vendor_lunas_links_to_rab_and_updates_realisasi(): void
    {
        $unit = Unit::query()->create(['kode_unit' => 'SD', 'nama' => 'SD Putra Harapan', 'jenjang' => 'SD']);
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $vendor = Vendor::query()->create(['kode_vendor' => 'V-01', 'nama' => 'CV ATK']);
        $kas = KasBankAccount::query()->create([
            'unit_id' => $unit->id,
            'nama' => 'Kas SD',
            'jenis' => 'kas',
            'saldo' => 10_000_000,
        ]);
        $anggaran = Anggaran::query()->create([
            'unit_id' => $unit->id,
            'kategori' => 'Pembayaran Hutang Vendor',
            'jenis' => 'pengeluaran',
            'pagu' => 5_000_000,
            'periode_mulai' => '2026-01-01',
            'periode_selesai' => '2026-12-31',
            'status' => 'disetujui',
            'created_by' => $admin->id,
        ]);
        $hutang = HutangVendor::query()->create([
            'unit_id' => $unit->id,
            'vendor_id' => $vendor->id,
            'deskripsi' => 'Pembelian kertas',
            'nominal' => 1_500_000,
            'jatuh_tempo' => '2026-06-01',
            'status' => 'belum_lunas',
        ]);

        $this->actingAs($admin)
            ->post(route('keuangan.hutang-vendor.lunas', $hutang), [
                'kas_bank_account_id' => $kas->id,
                'tanggal_lunas' => '2026-06-15',
            ])
            ->assertRedirect(route('keuangan.hutang-vendor.index'));

        $hutang->refresh();
        $this->assertSame('lunas', $hutang->status);
        $this->assertSame(1_500_000.0, $anggaran->realisasi());
    }

    public function test_sso_single_logout_redirects_to_sso_when_logged_in_via_sso(): void
    {
        config([
            'services.sso.base_url' => 'https://sso.putraharapan.my.id',
            'services.sso.client_id' => 'client-123',
            'services.sso.client_secret' => 'secret-456',
        ]);

        $user = User::factory()->create(['role' => User::ROLE_ADMIN]);

        $response = $this->actingAs($user)
            ->withSession(['sso_logged_in' => true])
            ->withHeaders(['X-Inertia' => 'true'])
            ->post('/logout');

        $response->assertStatus(409);
        $this->assertSame(
            'https://sso.putraharapan.my.id/oauth/logout?client_id=client-123',
            $response->headers->get('X-Inertia-Location')
        );
        $this->assertGuest();
    }

    public function test_admin_can_trigger_manual_mdm_sync_and_non_admin_is_forbidden(): void
    {
        $unit = Unit::query()->create(['kode_unit' => 'SMP', 'nama' => 'SMP Putra Harapan', 'jenjang' => 'SMP']);
        $bendahara = User::factory()->create(['role' => User::ROLE_BENDAHARA_UNIT, 'unit_id' => $unit->id]);
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);

        $this->actingAs($bendahara)
            ->post(route('keuangan.master.sync'))
            ->assertForbidden();

        config([
            'services.yayasan_master.base_url' => 'https://mdm.putraharapan.my.id/api/v1',
            'services.yayasan_master.token' => 'token-mdm',
            'services.yayasan_master.anonymize' => false,
        ]);

        Http::fake([
            'https://mdm.putraharapan.my.id/api/v1/units*' => Http::response([
                'data' => [['kode_unit' => 'SMP', 'nama_unit' => 'SMP Putra Harapan', 'jenjang' => 'SMP', 'total_siswa' => 100]],
                'meta' => ['last_page' => 1],
            ]),
            'https://mdm.putraharapan.my.id/api/v1/*' => Http::response(['data' => [], 'meta' => ['last_page' => 1]]),
        ]);

        $this->actingAs($admin)
            ->post(route('keuangan.master.sync'))
            ->assertRedirect(route('keuangan.units.index'));
    }

    public function test_laporan_csv_exports_return_csv_with_utf8_bom(): void
    {
        $unit = Unit::query()->create(['kode_unit' => 'SMA', 'nama' => 'SMA Putra Harapan', 'jenjang' => 'SMA']);
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $kas = KasBankAccount::query()->create(['unit_id' => $unit->id, 'nama' => 'Kas SMA', 'jenis' => 'kas', 'saldo' => 1_000_000]);

        Transaksi::query()->create([
            'unit_id' => $unit->id,
            'kas_bank_account_id' => $kas->id,
            'created_by' => $admin->id,
            'jenis' => 'masuk',
            'kategori' => 'SPP',
            'nominal' => 500_000,
            'tanggal' => '2026-05-10',
            'keterangan' => 'SPP Mei',
        ]);

        $perUnit = $this->actingAs($admin)->get(route('keuangan.laporan.per-unit.export', ['unit' => $unit->id, 'tahun' => 2026]));
        $perUnit->assertOk();
        $this->assertStringStartsWith('text/csv', (string) $perUnit->headers->get('Content-Type'));
        $this->assertStringContainsString('SPP', $perUnit->streamedContent());

        $konsolidasi = $this->actingAs($admin)->get(route('keuangan.laporan.konsolidasi.export', ['tahun' => 2026]));
        $konsolidasi->assertOk();
        $this->assertStringContainsString('SMA Putra Harapan', $konsolidasi->streamedContent());

        $ews = $this->actingAs($admin)->get(route('keuangan.laporan.dashboard-ews.export', ['tahun' => 2026]));
        $ews->assertOk();
        $this->assertStringContainsString('Status EWS', $ews->streamedContent());
    }

    public function test_master_api_endpoints_enforce_abilities_and_return_data(): void
    {
        Unit::query()->create(['kode_unit' => 'TK', 'nama' => 'TK Putra Harapan', 'jenjang' => 'TK']);
        Vendor::query()->create(['kode_vendor' => 'V-02', 'nama' => 'Toko Buku']);
        MetodePembayaran::query()->create(['nama' => 'Transfer Bank', 'tipe' => 'transfer', 'aktif' => true]);

        $client = ApiClient::query()->create([
            'nama' => 'Test Client',
            'aktif' => true,
            'abilities' => [ApiAbility::Units->value, ApiAbility::Vendors->value],
        ]);
        $token = $client->createToken('test', $client->abilities)->plainTextToken;

        $this->withToken($token)
            ->getJson('/api/v1/units')
            ->assertOk()
            ->assertJsonFragment(['kode_unit' => 'TK']);

        $this->withToken($token)
            ->getJson('/api/v1/vendors')
            ->assertOk()
            ->assertJsonFragment(['kode_vendor' => 'V-02']);

        $this->withToken($token)
            ->getJson('/api/v1/metode-pembayaran')
            ->assertForbidden();
    }
}
