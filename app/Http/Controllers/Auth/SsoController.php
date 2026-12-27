<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\Unit;
use App\Models\User;
use App\Services\MasterDataClient;
use Firebase\JWT\JWK;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

class SsoController extends Controller
{
    public function redirect(Request $request): RedirectResponse
    {
        return $this->startAuthorize($request, 'login');
    }

    public function redirectApiPortal(Request $request): RedirectResponse
    {
        return $this->startAuthorize($request, 'api_portal');
    }

    private function startAuthorize(Request $request, string $purpose): RedirectResponse
    {
        abort_unless($this->isConfigured(), 404);

        $state = Str::random(40);
        $nonce = Str::random(40);

        $request->session()->put('sso_state', $state);
        $request->session()->put('sso_nonce', $nonce);
        $request->session()->put('sso_purpose', $purpose);

        $query = http_build_query([
            'response_type' => 'code',
            'client_id' => config('services.sso.client_id'),
            'redirect_uri' => $this->redirectUri(),
            'scope' => 'openid profile email mdm',
            'state' => $state,
            'nonce' => $nonce,
        ]);

        return redirect($this->baseUrl().'/oauth/authorize?'.$query);
    }

    public function callback(Request $request): RedirectResponse
    {
        abort_unless($this->isConfigured(), 404);

        $expectedState = (string) $request->session()->pull('sso_state', '');
        $expectedNonce = (string) $request->session()->pull('sso_nonce', '');
        $purpose = (string) $request->session()->pull('sso_purpose', 'login');
        $actualState = (string) $request->input('state', '');

        abort_if(
            $expectedState === '' || ! hash_equals($expectedState, $actualState),
            419,
            'State SSO tidak cocok.'
        );

        abort_if(
            $request->filled('error'),
            403,
            (string) $request->input('error_description', 'Login SSO ditolak.')
        );

        $code = (string) $request->input('code', '');
        abort_if($code === '', 400, 'Kode otorisasi SSO tidak ditemukan.');

        $token = Http::asForm()
            ->withOptions($this->httpOptions())
            ->timeout(15)
            ->post($this->internalUrl().'/oauth/token', [
                'grant_type' => 'authorization_code',
                'client_id' => config('services.sso.client_id'),
                'client_secret' => config('services.sso.client_secret'),
                'redirect_uri' => $this->redirectUri(),
                'code' => $code,
            ])
            ->throw()
            ->json();

        $idToken = (string) ($token['id_token'] ?? '');
        abort_if($idToken === '', 502, 'ID Token tidak dikembalikan oleh server SSO.');

        $claims = $this->verifyIdToken($idToken, $expectedNonce);

        abort_if(($claims['is_aktif'] ?? true) === false, 403, 'Akun Anda tidak aktif.');

        $sub = (string) ($claims['sub'] ?? '');
        abort_if($sub === '', 502, 'Identitas pengguna (sub) tidak valid.');

        $email = isset($claims['email']) && is_string($claims['email']) && $claims['email'] !== ''
            ? $claims['email']
            : null;

        if ($purpose === 'api_portal') {
            $request->session()->put('api_portal_user', [
                'sub' => $sub,
                'name' => (string) ($claims['name'] ?? 'Pengguna SSO'),
                'email' => $email,
                'role' => $claims['role'] ?? null,
            ]);

            return redirect()->route('api-portal.index');
        }

        $user = User::withTrashed()->where('sso_sub', $sub)->first();
        if (! $user && $email !== null) {
            $user = User::withTrashed()->where('email', $email)->first();
        }

        abort_if($user?->trashed() ?? false, 403, 'Akun Anda di sistem keuangan sudah dihapus. Hubungi administrator.');

        if ($user) {
            $user->forceFill([
                'sso_sub' => $sub,
                'name' => $claims['name'] ?? $user->name,
                'email' => $email ?? $user->email,
                'unit_id' => $user->unit_id ?? $this->resolveUnitId($claims['unit_id'] ?? null),
                'email_verified_at' => $user->email_verified_at
                    ?? (($claims['email_verified'] ?? true) ? now() : null),
            ])->save();
        } else {
            $mappedRole = $this->mapRole($claims['role'] ?? null);
            abort_if(
                $mappedRole === null,
                403,
                'Akun Anda belum memiliki akses ke sistem keuangan. Hubungi administrator.'
            );

            $user = User::query()->create([
                'sso_sub' => $sub,
                'name' => $claims['name'] ?? 'Pengguna SSO',
                'email' => $email ?? "{$sub}@sso.local",
                'password' => null,
                'role' => $mappedRole,
                'unit_id' => $this->resolveUnitId($claims['unit_id'] ?? null),
                'email_verified_at' => ($claims['email_verified'] ?? true) ? now() : null,
            ]);
        }

        Auth::login($user, true);
        $request->session()->regenerate();
        $request->session()->put('sso_logged_in', true);

        return redirect()->intended(route('dashboard'));
    }

    public function logout(Request $request): Response
    {
        $wasSso = (bool) $request->session()->pull('sso_logged_in', false);

        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        if ($wasSso && $this->isConfigured()) {
            $url = $this->baseUrl().'/oauth/logout?'.http_build_query([
                'client_id' => config('services.sso.client_id'),
            ]);

            return Inertia::location($url);
        }

        return redirect('/');
    }

    /**
     * Verifikasi tanda tangan RS256 dan klaim wajib ID Token dari SSO.
     *
     * @return array<string, mixed>
     */
    private function verifyIdToken(string $idToken, string $expectedNonce): array
    {
        $parts = explode('.', $idToken);
        abort_if(count($parts) !== 3, 401, 'Format ID Token tidak valid.');

        $header = json_decode((string) base64_decode(strtr($parts[0], '-_', '+/'), true), true);
        abort_if(! is_array($header), 401, 'Header ID Token tidak valid.');

        $kid = isset($header['kid']) && is_string($header['kid']) && $header['kid'] !== ''
            ? $header['kid']
            : null;

        $keys = $this->jwksKeys(false);
        if ($kid !== null && ! isset($keys[$kid])) {
            $keys = $this->jwksKeys(true);
        }

        abort_if($keys === [], 502, 'Kunci publik JWKS SSO tidak tersedia.');

        // Dokumentasi SSO: id_token saat ini mungkin tidak menyertakan header kid,
        // sehingga fallback ke kunci pertama di JWKS.
        $key = ($kid !== null && isset($keys[$kid])) ? $keys[$kid] : reset($keys);

        try {
            $decoded = (array) JWT::decode($idToken, $key);
        } catch (Throwable) {
            abort(401, 'Verifikasi tanda tangan ID Token SSO gagal.');
        }

        $iss = (string) ($decoded['iss'] ?? '');
        abort_if($iss !== $this->baseUrl(), 401, 'Issuer ID Token tidak cocok.');

        $aud = $decoded['aud'] ?? null;
        $clientId = (string) config('services.sso.client_id');
        $audValid = is_array($aud) ? in_array($clientId, $aud, true) : $aud === $clientId;
        abort_if(! $audValid, 401, 'Audience ID Token tidak cocok.');

        if ($expectedNonce !== '') {
            $nonce = (string) ($decoded['nonce'] ?? '');
            abort_if(! hash_equals($expectedNonce, $nonce), 401, 'Nonce ID Token tidak cocok.');
        }

        return $decoded;
    }

    /**
     * @return array<string, Key>
     */
    private function jwksKeys(bool $refresh): array
    {
        if ($refresh) {
            Cache::forget('sso:jwks');
        }

        $jwks = Cache::remember('sso:jwks', 3600, function (): array {
            return Http::withOptions($this->httpOptions())
                ->timeout(10)
                ->get($this->internalUrl().'/.well-known/jwks.json')
                ->throw()
                ->json();
        });

        return JWK::parseKeySet($jwks);
    }

    private function resolveUnitId(mixed $mdmUnitId): ?int
    {
        if (! is_numeric($mdmUnitId)) {
            return null;
        }

        $client = app(MasterDataClient::class);
        if (! $client->isConfigured()) {
            return null;
        }

        try {
            $units = Cache::remember('sso:mdm_units_map', 300, function () use ($client): array {
                $map = [];
                foreach ($client->getAllPages('units') as $unit) {
                    if (isset($unit['id'], $unit['kode_unit'])) {
                        $map[(int) $unit['id']] = (string) $unit['kode_unit'];
                    }
                }

                return $map;
            });
        } catch (Throwable) {
            return null;
        }

        $kodeUnit = $units[(int) $mdmUnitId] ?? null;

        return $kodeUnit !== null
            ? Unit::query()->where('kode_unit', $kodeUnit)->value('id')
            : null;
    }

    private function mapRole(mixed $ssoRole): ?string
    {
        return match ($ssoRole) {
            'superadmin', 'admin' => User::ROLE_ADMIN,
            'pimpinan_yayasan' => User::ROLE_PIMPINAN_YAYASAN,
            'bendahara_yayasan' => User::ROLE_BENDAHARA_YAYASAN,
            'bendahara_unit', 'administrasi', 'kepala_sekolah' => User::ROLE_BENDAHARA_UNIT,
            default => null,
        };
    }

    private function isConfigured(): bool
    {
        return filled(config('services.sso.client_id'))
            && filled(config('services.sso.client_secret'));
    }

    private function baseUrl(): string
    {
        return rtrim((string) config('services.sso.base_url'), '/');
    }

    private function internalUrl(): string
    {
        $internal = config('services.sso.internal_url');

        return rtrim((string) (filled($internal) ? $internal : $this->baseUrl()), '/');
    }

    private function redirectUri(): string
    {
        $configured = config('services.sso.redirect');

        return filled($configured) ? (string) $configured : route('sso.callback');
    }

    /**
     * @return array<string, mixed>
     */
    private function httpOptions(): array
    {
        $caBundle = config('services.sso.ca_bundle');

        if (is_string($caBundle) && $caBundle !== '' && is_file($caBundle)) {
            return ['verify' => $caBundle];
        }

        return [];
    }
}
