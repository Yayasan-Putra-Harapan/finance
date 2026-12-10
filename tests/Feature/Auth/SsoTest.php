<?php

namespace Tests\Feature\Auth;

use App\Models\Unit;
use App\Models\User;
use App\Services\MasterDataClient;
use Firebase\JWT\JWT;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class SsoTest extends TestCase
{
    use RefreshDatabase;

    private function configureSso(): void
    {
        config([
            'services.sso.base_url' => 'https://sso.putraharapan.my.id',
            'services.sso.internal_url' => null,
            'services.sso.client_id' => 'client-finance-123',
            'services.sso.client_secret' => 'secret-finance-456',
            'services.sso.redirect' => 'https://finance.kalanalabs.com/auth/callback',
        ]);
    }

    /**
     * @return array{privateKey: string, jwks: array<string, mixed>}
     */
    private function generateRsaKeyPair(): array
    {
        // Disposable test-only RSA keypair (avoiding openssl_pkey_new dependency on OPENSSL_CONF on Windows).
        $privateKey = <<<'PEM'
-----BEGIN PRIVATE KEY-----
MIIEuwIBADANBgkqhkiG9w0BAQEFAASCBKUwggShAgEAAoIBAQDIba4oZM+XqG/a
8pUj+HkVw0Yjn4MAmyIqP/5J7Lg/2/eO2uyz4alzMzbNnErEY60iuBvFBAVo1Xyw
flNNI2ULY4umGLg8nK/msY3/EijrJ2Pc398WV8F/LtObAeiE/GD0HwznXu7YkjMA
w8jq1e4WTGYKnnxm+1ll7C9i5oltCs9xqif7yNXZezSsqCTD/6KtGRPvZyNpokK1
17WhqJr1aTxBbeeMHWF5Up/Jal/gA2ByeZ5q4B35rgqIAFmuaHmuPs+LabIq5IYa
OMdnX+WgOkvCQ1oD0lenXY4VgilwXXZRCYG7SoxY1FT6+vDpb1mqTYnSDAI2bopI
nXJsI7xvAgMBAAECggEAAaRfEU50RGp8doTBvWIa1GRIPeTfu1tFwMj+xHt7WI/s
7dXC78Ot8B/QwjH0aUL2MvjjLRb6JObvIafYXYmOswoe8mDBvFPKtSR7QoqGWOXL
/FJXoBfnKlYe8bMZ5x4WfLqZMjMDcjUwbg0KdDqfZnk8Kh6kJ5zn1SGKG/tTAwut
oJgoJRgTnfkF3hXaYuVBmyv3JF082B6C3UCbN1XJHU3RcMwdJrLdn0VP4gQMVT9G
W1rMBjXSpFah3Py7C6XnngrZ3fKmg90LUbyozMDLnFw5NJ5ypSZ6EnNzpIzpy1Kx
wq+w17xt6pqOpNRm6ONDUTC2bxSbvfO9uhfp8DN/MQKBgQD8t3YY3ieN85KgiszM
Lw4ahK50mjMeHd/plc92o2FNmTdhRjXIiMCwjlKpL/A8P+YU/aPnEBRSNgoI7fpg
T5mu5/Lnnv/wDf4xB1Oj5kRpAGSuqTf5tEBFKSP/FMZ0gcRkpeVC9ujkR5S5on+r
ikcMPaRTBvdltYAID2dtjXhVbQKBgQDLCE7JrAzimylu/KyGDzvMOpyAye3Vm0ad
g1P9aoHTzTliGAnduEbcRZaFcijbPH6/PJi64SF28oVE2bFINVn7LWA6cGTVUhB8
8RXlW5pT9cw4svzZ/IVIqHjk4tgV9KiSgRCiuDR/BD6xsnG7gdkvpdxQQbcmweSu
W2SJrZubywJ/Ue8pWuar7FoMMADQZWLcL7zU0vkrmZgWAKWRneVaps4GJoOc7Gdq
EdQS+MeSG/abojKZ8VBFRmI+3qZJhvBH421QU8g5MptWzo6Rj5IYm/KEshwrCcpn
DAVKpmkV7rAj/H3M1uk2mMyca5ND0VoDrvRNUp3vmApAeFyGK/6yBQKBgQC/7E+G
BlR71U66crGnXDkbmoAcokVnuYtsFBvOHuMw0vuehbi11Z9uU32xEbQbYjkyD1cU
uQIITcK6zcnuxzgS3tbrBxnaKOQbJ06abBgbq+tr4Y5xhWp8v3zgaKr5PjgnnUeb
eeNt+hZFpbgrFti2WORFHYnDYmAIja4hE3JYNwKBgC/TQz1dRq+xcl9ML/SDsyYX
j2ns/NBOo2C8Yz+tOunkl4/FIOhawxgojpkjrkDalBNHEInMBGO2CVKlwV24xJ5e
A9g8G6JEHguw31qvetlH5mVTKMvbZsg4JhnvKQIqgskgtKhzNzzVOxIdw5XlZ8AM
7MToGDSPmvevx5wcPH5p
-----END PRIVATE KEY-----
PEM;

        $res = openssl_pkey_get_private($privateKey);
        $this->assertNotFalse($res);

        $details = openssl_pkey_get_details($res);
        $this->assertIsArray($details);

        $n = rtrim(strtr(base64_encode($details['rsa']['n']), '+/', '-_'), '=');
        $e = rtrim(strtr(base64_encode($details['rsa']['e']), '+/', '-_'), '=');

        return [
            'privateKey' => $privateKey,
            'jwks' => [
                'keys' => [
                    [
                        'kty' => 'RSA',
                        'alg' => 'RS256',
                        'use' => 'sig',
                        'kid' => 'key-1',
                        'n' => $n,
                        'e' => $e,
                    ],
                ],
            ],
        ];
    }

    public function test_redirect_returns_404_when_sso_not_configured(): void
    {
        config(['services.sso.client_id' => null, 'services.sso.client_secret' => null]);

        $this->get('/auth/redirect')->assertNotFound();
    }

    public function test_redirect_sends_user_to_sso_authorize_endpoint(): void
    {
        $this->configureSso();

        $response = $this->get('/auth/redirect');

        $response->assertRedirect();
        $location = (string) $response->headers->get('Location');
        $this->assertStringStartsWith('https://sso.putraharapan.my.id/oauth/authorize?', $location);
        $this->assertStringContainsString('client_id=client-finance-123', $location);
        $this->assertStringContainsString('scope=openid+profile+email+mdm', $location);
        $this->assertNotEmpty(session('sso_state'));
        $this->assertNotEmpty(session('sso_nonce'));
    }

    public function test_callback_rejects_mismatched_state(): void
    {
        $this->configureSso();

        $this->withSession(['sso_state' => 'expected-state'])
            ->get('/auth/callback?state=wrong-state&code=abc')
            ->assertStatus(419);
    }

    public function test_callback_verifies_id_token_without_kid_and_logs_in_new_admin(): void
    {
        $this->configureSso();
        Cache::forget('sso:jwks');
        $keys = $this->generateRsaKeyPair();

        $idToken = JWT::encode([
            'iss' => 'https://sso.putraharapan.my.id',
            'aud' => 'client-finance-123',
            'sub' => '42',
            'name' => 'Admin SSO',
            'email' => 'admin.sso@putraharapan.my.id',
            'email_verified' => true,
            'role' => 'superadmin',
            'is_aktif' => true,
            'nonce' => 'nonce-123',
            'iat' => time(),
            'exp' => time() + 300,
        ], $keys['privateKey'], 'RS256');

        Http::fake([
            'https://sso.putraharapan.my.id/oauth/token' => Http::response([
                'token_type' => 'Bearer',
                'expires_in' => 900,
                'access_token' => 'access-token-xyz',
                'id_token' => $idToken,
            ]),
            'https://sso.putraharapan.my.id/.well-known/jwks.json' => Http::response($keys['jwks']),
        ]);

        $response = $this->withSession([
            'sso_state' => 'state-123',
            'sso_nonce' => 'nonce-123',
        ])->get('/auth/callback?state=state-123&code=auth-code-123');

        $response->assertRedirect(route('dashboard'));
        $this->assertAuthenticated();

        $user = User::query()->where('sso_sub', '42')->first();
        $this->assertNotNull($user);
        $this->assertSame(User::ROLE_ADMIN, $user->role);
        $this->assertNull($user->password);
    }

    public function test_callback_links_existing_user_by_email_and_preserves_finance_role(): void
    {
        $this->configureSso();
        Cache::forget('sso:jwks');
        $keys = $this->generateRsaKeyPair();

        $unit = Unit::query()->create(['kode_unit' => 'SD', 'nama' => 'SD Putra Harapan', 'jenjang' => 'SD']);
        $existing = User::factory()->create([
            'email' => 'bendahara.sd@putraharapan.my.id',
            'role' => User::ROLE_BENDAHARA_UNIT,
            'unit_id' => $unit->id,
        ]);

        $idToken = JWT::encode([
            'iss' => 'https://sso.putraharapan.my.id',
            'aud' => 'client-finance-123',
            'sub' => '99',
            'name' => 'Bendahara SD',
            'email' => 'bendahara.sd@putraharapan.my.id',
            'email_verified' => true,
            'role' => 'staf',
            'is_aktif' => true,
            'nonce' => 'nonce-abc',
            'iat' => time(),
            'exp' => time() + 300,
        ], $keys['privateKey'], 'RS256');

        Http::fake([
            'https://sso.putraharapan.my.id/oauth/token' => Http::response(['id_token' => $idToken]),
            'https://sso.putraharapan.my.id/.well-known/jwks.json' => Http::response($keys['jwks']),
        ]);

        $this->withSession([
            'sso_state' => 'state-abc',
            'sso_nonce' => 'nonce-abc',
        ])->get('/auth/callback?state=state-abc&code=code-abc')
            ->assertRedirect(route('dashboard'));

        $existing->refresh();
        $this->assertSame('99', $existing->sso_sub);
        $this->assertSame(User::ROLE_BENDAHARA_UNIT, $existing->role);
        $this->assertSame($unit->id, $existing->unit_id);
    }

    public function test_callback_rejects_unmapped_new_user_role(): void
    {
        $this->configureSso();
        Cache::forget('sso:jwks');
        $keys = $this->generateRsaKeyPair();

        $idToken = JWT::encode([
            'iss' => 'https://sso.putraharapan.my.id',
            'aud' => 'client-finance-123',
            'sub' => '77',
            'name' => 'Guru Biasa',
            'email' => 'guru@putraharapan.my.id',
            'role' => 'guru',
            'is_aktif' => true,
            'nonce' => 'nonce-guru',
            'iat' => time(),
            'exp' => time() + 300,
        ], $keys['privateKey'], 'RS256');

        Http::fake([
            'https://sso.putraharapan.my.id/oauth/token' => Http::response(['id_token' => $idToken]),
            'https://sso.putraharapan.my.id/.well-known/jwks.json' => Http::response($keys['jwks']),
        ]);

        $this->withSession([
            'sso_state' => 'state-guru',
            'sso_nonce' => 'nonce-guru',
        ])->get('/auth/callback?state=state-guru&code=code-guru')
            ->assertForbidden();

        $this->assertGuest();
    }

    public function test_master_sync_handles_null_nis_and_nip_with_mdm_id_fallback(): void
    {
        config([
            'services.yayasan_master.base_url' => 'https://mdm.putraharapan.my.id/api/v1',
            'services.yayasan_master.token' => 'test-token',
            'services.yayasan_master.anonymize' => false,
        ]);

        Http::fake([
            'https://mdm.putraharapan.my.id/api/v1/siswa*' => Http::response([
                'data' => [
                    ['id' => 65, 'nis' => null, 'nama_lengkap' => 'Siswa Tanpa NIS', 'status' => 'aktif'],
                ],
                'meta' => ['last_page' => 1],
            ]),
            'https://mdm.putraharapan.my.id/api/v1/karyawan*' => Http::response([
                'data' => [
                    ['id' => 24, 'nip' => null, 'nama' => 'Pegawai Tanpa NIP', 'role' => 'staf', 'email' => 'pegawai@putraharapan.my.id', 'is_aktif' => true],
                ],
                'meta' => ['last_page' => 1],
            ]),
        ]);

        app()->forgetInstance(MasterDataClient::class);

        $this->artisan('master:sync-siswa')->assertSuccessful();
        $this->artisan('master:sync-karyawan')->assertSuccessful();

        $this->assertDatabaseHas('siswa', ['kode_siswa' => 'MDM-65', 'nama_siswa' => 'Siswa Tanpa NIS']);
        $this->assertDatabaseHas('karyawan', ['kode_pegawai' => 'MDM-24', 'nama_pegawai' => 'Pegawai Tanpa NIP']);
    }
}
