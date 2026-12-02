<?php

namespace Tests\Feature\Keuangan;

use App\Models\ApiClient;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ApiClientControllerTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->role(User::ROLE_ADMIN)->create();
    }

    public function test_admin_bisa_membuat_klien_api_dengan_ability_terpilih(): void
    {
        $response = $this->actingAs($this->admin)->post(route('keuangan.api-clients.store'), [
            'nama' => 'Sistem PPDB',
            'deskripsi' => 'Verifikasi uang pangkal saat daftar ulang',
            'abilities' => ['read:tagihan-siswa', 'read:pembayaran-spp'],
        ]);

        $response->assertRedirect();
        $client = ApiClient::query()->where('nama', 'Sistem PPDB')->firstOrFail();
        $this->assertSame(['read:tagihan-siswa', 'read:pembayaran-spp'], $client->abilities);
        $this->assertSame(1, $client->tokens()->count());
        $this->assertEqualsCanonicalizing(['read:tagihan-siswa', 'read:pembayaran-spp'], $client->tokens()->first()->abilities);
    }

    public function test_membuat_klien_tanpa_ability_ditolak_validasi(): void
    {
        $response = $this->actingAs($this->admin)->post(route('keuangan.api-clients.store'), [
            'nama' => 'Sistem Tanpa Ability',
            'abilities' => [],
        ]);

        $response->assertSessionHasErrors('abilities');
        $this->assertDatabaseMissing('api_clients', ['nama' => 'Sistem Tanpa Ability']);
    }

    public function test_token_baru_punya_masa_berlaku_dan_pic_tercatat(): void
    {
        $this->actingAs($this->admin)->post(route('keuangan.api-clients.store'), [
            'nama' => 'Sistem HR',
            'pic_nama' => 'Budi',
            'pic_kontak' => '0812',
            'masa_berlaku_hari' => 90,
            'abilities' => ['read:penggajian'],
        ])->assertSessionHasNoErrors();

        $client = ApiClient::query()->where('nama', 'Sistem HR')->firstOrFail();
        $this->assertSame('Budi', $client->pic_nama);
        $this->assertEqualsWithDelta(90, now()->diffInDays($client->tokens()->first()->expires_at), 1);

        $this->actingAs($this->admin)->post(route('keuangan.api-clients.store'), [
            'nama' => 'Bawaan', 'abilities' => ['read:penggajian'],
        ]);
        $this->assertEqualsWithDelta(180, now()->diffInDays(ApiClient::query()->where('nama', 'Bawaan')->first()->tokens()->first()->expires_at), 1);
    }

    public function test_token_kedaluwarsa_ditolak(): void
    {
        $client = ApiClient::query()->create(['nama' => 'Lama', 'is_aktif' => true, 'abilities' => ['read:tagihan-siswa']]);
        $plain = $client->createToken('default', $client->abilities, now()->subDay())->plainTextToken;

        $this->withToken($plain)->getJson('/api/v1/tagihan-siswa')->assertUnauthorized();
    }

    public function test_token_hanya_bisa_dipakai_dari_ip_yang_diizinkan(): void
    {
        $client = ApiClient::query()->create([
            'nama' => 'Terbatas', 'is_aktif' => true, 'abilities' => ['read:tagihan-siswa'], 'ip_diizinkan' => '10.0.0.5, 10.0.0.6',
        ]);
        $plain = $client->createToken('default', $client->abilities)->plainTextToken;

        $this->withServerVariables(['REMOTE_ADDR' => '10.0.0.5'])->withToken($plain)->getJson('/api/v1/tagihan-siswa')->assertOk();
        $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.9'])->withToken($plain)->getJson('/api/v1/tagihan-siswa')->assertForbidden();
    }

    public function test_ip_tidak_valid_ditolak_validasi(): void
    {
        $this->actingAs($this->admin)->post(route('keuangan.api-clients.store'), [
            'nama' => 'X', 'ip_diizinkan' => '10.0.0.1, bukan-ip', 'abilities' => ['read:penggajian'],
        ])->assertSessionHasErrors('ip_diizinkan');
    }

    public function test_regenerate_token_memakai_ability_klien_saat_ini(): void
    {
        $client = ApiClient::query()->create([
            'nama' => 'Sistem Boarding',
            'is_aktif' => true,
            'abilities' => ['read:tagihan-siswa'],
        ]);

        $this->actingAs($this->admin)->put(route('keuangan.api-clients.update', $client), [
            'nama' => 'Sistem Boarding',
            'abilities' => ['read:tagihan-siswa', 'read:hutang-vendor'],
        ])->assertRedirect();

        $client->refresh();
        $this->assertSame(['read:tagihan-siswa', 'read:hutang-vendor'], $client->abilities);

        $this->actingAs($this->admin)->post(route('keuangan.api-clients.regenerate', $client));

        $this->assertEqualsCanonicalizing(
            ['read:tagihan-siswa', 'read:hutang-vendor'],
            $client->tokens()->first()->abilities,
        );
    }
}
