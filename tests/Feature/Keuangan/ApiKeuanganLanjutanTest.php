<?php

namespace Tests\Feature\Keuangan;

use App\Models\Anggaran;
use App\Models\ApiClient;
use App\Models\KasBankAccount;
use App\Models\Transaksi;
use App\Models\Unit;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ApiKeuanganLanjutanTest extends TestCase
{
    use RefreshDatabase;

    private Unit $unit;

    private ApiClient $client;

    protected function setUp(): void
    {
        parent::setUp();

        $this->unit = Unit::query()->create(['kode_unit' => 'U1', 'nama' => 'Unit Satu', 'jenjang' => 'SD']);
        $bank = KasBankAccount::query()->create(['unit_id' => $this->unit->id, 'nama' => 'Bank', 'jenis' => 'bank', 'nomor_rekening' => '123456', 'saldo' => 750_000]);
        $rab = Anggaran::query()->create([
            'unit_id' => $this->unit->id, 'jenis' => 'pengeluaran', 'kategori' => 'Operasional', 'pagu' => 1_000_000,
            'periode_mulai' => '2026-01-01', 'periode_selesai' => '2026-12-31', 'status' => 'disetujui',
        ]);
        Transaksi::query()->create([
            'unit_id' => $this->unit->id, 'anggaran_id' => $rab->id, 'kas_bank_account_id' => $bank->id,
            'created_by' => User::factory()->create()->id, 'jenis' => 'keluar', 'kategori' => 'Operasional',
            'nominal' => 250_000, 'tanggal' => '2026-03-05',
        ]);

        $this->client = ApiClient::query()->create(['nama' => 'Executive Dashboard', 'is_aktif' => true, 'abilities' => ['read:anggaran', 'read:transaksi', 'read:kas-bank', 'read:ews']]);
    }

    private function panggil(string $route, string $ability, array $query = [])
    {
        app('auth')->forgetGuards(); // guard Sanctum menyimpan token request pertama
        $token = $this->client->createToken('default', [$ability])->plainTextToken;

        return $this->withHeader('Authorization', "Bearer {$token}")->getJson(route($route, $query));
    }

    public function test_setiap_endpoint_menolak_token_tanpa_ability_yang_sesuai(): void
    {
        foreach (['anggaran', 'transaksi', 'kas-bank', 'ews'] as $nama) {
            $this->panggil("api.v1.$nama.index", 'read:penggajian')->assertForbidden();
        }
    }

    public function test_anggaran_dan_ews_menyertakan_realisasi(): void
    {
        $this->panggil('api.v1.anggaran.index', 'read:anggaran', ['tahun' => 2026])
            ->assertOk()
            ->assertJsonPath('data.0.realisasi', 250000)
            ->assertJsonPath('data.0.unit.kode_unit', 'U1');

        $this->panggil('api.v1.ews.index', 'read:ews')
            ->assertOk()
            ->assertJsonPath('data.0.rasio_serapan', fn ($v) => $v > 0)
            ->assertJsonPath('meta.total', 1);

        $this->panggil('api.v1.anggaran.index', 'read:anggaran', ['tahun' => 2020])->assertJsonCount(0, 'data');
    }

    public function test_transaksi_dan_kas_bank_tanpa_nomor_rekening(): void
    {
        $this->panggil('api.v1.transaksi.index', 'read:transaksi', ['jenis' => 'keluar', 'dari' => '2026-03-01'])
            ->assertOk()
            ->assertJsonPath('data.0.nominal', 250000);

        $this->panggil('api.v1.kas-bank.index', 'read:kas-bank')
            ->assertOk()
            ->assertJsonPath('meta.total_saldo', 500000)
            ->assertJsonMissingPath('data.0.nomor_rekening');
    }
}
