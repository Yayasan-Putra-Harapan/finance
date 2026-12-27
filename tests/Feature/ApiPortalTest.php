<?php

namespace Tests\Feature;

use App\Enums\ApiAbility;
use App\Models\ApiClient;
use App\Models\User;
use Firebase\JWT\JWT;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class ApiPortalTest extends TestCase
{
    use RefreshDatabase;

    /**
     * @return array{privateKey: string, jwks: array<string, mixed>}
     */
    private function rsaKeys(): array
    {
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

        return [
            'privateKey' => $privateKey,
            'jwks' => [
                'keys' => [[
                    'kty' => 'RSA',
                    'alg' => 'RS256',
                    'use' => 'sig',
                    'kid' => 'key-1',
                    'n' => rtrim(strtr(base64_encode($details['rsa']['n']), '+/', '-_'), '='),
                    'e' => rtrim(strtr(base64_encode($details['rsa']['e']), '+/', '-_'), '='),
                ]],
            ],
        ];
    }

    public function test_unauthenticated_visitor_cannot_create_api_client_in_portal(): void
    {
        $this->get('/api-portal')->assertOk();

        $this->post('/api-portal/clients', [
            'nama' => 'Sistem Luar',
            'abilities' => [ApiAbility::Units->value],
        ])->assertForbidden();
    }

    public function test_sso_api_portal_logs_in_developer_without_granting_finance_access(): void
    {
        config([
            'services.sso.base_url' => 'https://sso.putraharapan.my.id',
            'services.sso.internal_url' => null,
            'services.sso.client_id' => 'client-portal',
            'services.sso.client_secret' => 'secret-portal',
            'services.sso.redirect' => 'https://finance.putraharapan.my.id/auth/callback',
        ]);
        Cache::forget('sso:jwks');

        $keys = $this->rsaKeys();
        $idToken = JWT::encode([
            'iss' => 'https://sso.putraharapan.my.id',
            'aud' => 'client-portal',
            'sub' => 'dev-bi-1',
            'name' => 'Daiva BI',
            'email' => 'daiva@putraharapan.my.id',
            'role' => 'staf',
            'is_aktif' => true,
            'nonce' => 'nonce-portal',
            'iat' => time(),
            'exp' => time() + 300,
        ], $keys['privateKey'], 'RS256');

        Http::fake([
            'https://sso.putraharapan.my.id/oauth/token' => Http::response(['id_token' => $idToken]),
            'https://sso.putraharapan.my.id/.well-known/jwks.json' => Http::response($keys['jwks']),
        ]);

        $this->get('/api-portal/login')
            ->assertRedirectContains('https://sso.putraharapan.my.id/oauth/authorize');
        $this->assertSame('api_portal', session('sso_purpose'));

        $this->withSession([
            'sso_state' => 'state-portal',
            'sso_nonce' => 'nonce-portal',
            'sso_purpose' => 'api_portal',
        ])->get('/auth/callback?state=state-portal&code=code-portal')
            ->assertRedirect(route('api-portal.index'));

        $this->assertGuest();
        $this->assertSame('dev-bi-1', session('api_portal_user.sub'));

        // Tetap tidak bisa masuk ke sistem keuangan utama.
        $this->get('/dashboard')->assertRedirect('/login');
        $this->get('/keuangan/units')->assertRedirect('/login');
    }

    public function test_portal_user_can_manage_own_api_clients_only(): void
    {
        $session = ['api_portal_user' => ['sub' => 'pic-1', 'name' => 'Eka PPDB', 'email' => 'eka@putraharapan.my.id', 'role' => 'staf']];

        $this->withSession($session)
            ->post('/api-portal/clients', [
                'nama' => 'PPDB',
                'deskripsi' => 'Cek uang pangkal',
                'masa_berlaku_hari' => 90,
            ])
            ->assertRedirect(route('api-portal.index'));

        $own = ApiClient::query()->where('sso_owner_sub', 'pic-1')->first();
        $this->assertNotNull($own);
        $this->assertSame('Eka PPDB', $own->pic_nama);
        $this->assertSame(ApiAbility::baca(), $own->abilities);
        $this->assertNotContains(ApiAbility::WritePenggajian->value, $own->abilities);
        $this->assertFalse($own->is_aktif);
        $this->assertNull($own->ip_diizinkan);
        $this->assertCount(1, $own->tokens);

        $other = ApiClient::query()->create([
            'nama' => 'Milik Orang Lain',
            'abilities' => [ApiAbility::Units->value],
            'sso_owner_sub' => 'pic-2',
        ]);

        $this->withSession($session)
            ->post("/api-portal/clients/{$other->id}/regenerate")
            ->assertForbidden();

        // Belum disetujui (atau diblokir) admin: pemilik tidak bisa mengaktifkan sendiri, tokennya ditolak.
        $this->withSession($session)->post("/api-portal/clients/{$own->id}/toggle")->assertForbidden();
        $token = $own->createToken('uji', $own->abilities)->plainTextToken;
        $this->withToken($token)->getJson('/api/v1/penggajian')->assertForbidden();
        $this->flushHeaders();

        $admin = User::factory()->create(['role' => 'admin']);
        $this->actingAs($admin)->post(route('keuangan.api-clients.toggle', $own))->assertRedirect();
        $this->assertTrue($own->fresh()->is_aktif);

        $this->withSession($session)
            ->post("/api-portal/clients/{$own->id}/toggle")
            ->assertRedirect(route('api-portal.index'));
        $this->assertFalse($own->fresh()->is_aktif);

        // Disetujui admin lalu dinonaktifkan sendiri: boleh diaktifkan lagi. Diblokir admin: tidak.
        $this->withSession($session)->post("/api-portal/clients/{$own->id}/toggle")->assertRedirect();
        $this->actingAs($admin)->post(route('keuangan.api-clients.toggle', $own));
        $this->withSession($session)->post("/api-portal/clients/{$own->id}/toggle")->assertForbidden();

        $this->withSession($session)
            ->delete("/api-portal/clients/{$own->id}")
            ->assertRedirect(route('api-portal.index'));
        $this->assertDatabaseMissing('api_clients', ['id' => $own->id]);
    }
}
