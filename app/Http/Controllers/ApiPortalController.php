<?php

namespace App\Http\Controllers;

use App\Enums\ApiAbility;
use App\Http\Controllers\Concerns\FlashesToast;
use App\Http\Controllers\Concerns\ManagesApiClients;
use App\Models\ApiClient;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Portal mandiri bagi developer/PIC sistem lain untuk membuat & mengelola Klien API
 * setelah autentikasi lewat SSO Yayasan, tanpa masuk ke dashboard keuangan.
 */
class ApiPortalController extends Controller
{
    use FlashesToast, ManagesApiClients;

    public function index(Request $request): Response
    {
        $portalUser = $this->resolvePortalUser($request);

        $clients = $portalUser !== null
            ? ApiClient::query()
                ->withMax('tokens as token_expires_at', 'expires_at')
                ->where(function ($q) use ($portalUser) {
                    if ($portalUser['sub'] !== null) {
                        $q->where('sso_owner_sub', $portalUser['sub']);
                    }
                    if ($portalUser['user_id'] !== null) {
                        $q->orWhere('created_by', $portalUser['user_id']);
                    }
                })
                ->orderByDesc('created_at')
                ->get()
            : [];

        return Inertia::render('api-portal/index', [
            'portalUser' => $portalUser,
            'ssoEnabled' => filled(config('services.sso.client_id')) && filled(config('services.sso.client_secret')),
            'clients' => $clients,
            'abilityOptions' => ApiAbility::options(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $portalUser = $this->requirePortalUser($request);
        $data = $request->validate([
            'nama' => ['required', 'string', 'max:255'],
            'deskripsi' => ['nullable', 'string'],
        ]);

        $client = ApiClient::query()->create([
            'nama' => $data['nama'],
            'deskripsi' => $data['deskripsi'] ?? null,
            'abilities' => ApiAbility::baca(),
            // Login SSO saja tidak cukup untuk membaca data keuangan: admin harus menyetujui dulu.
            'is_aktif' => false,
            'ip_diizinkan' => null,
            'pic_nama' => $portalUser['name'],
            'pic_kontak' => $portalUser['email'],
            'created_by' => $portalUser['user_id'],
            'sso_owner_sub' => $portalUser['sub'],
        ]);

        $token = $client->createToken('default', $client->abilities, $this->kedaluwarsa($request));

        Inertia::flash('apiToken', $token->plainTextToken);
        $this->toastSuccess('Klien API dibuat dan menunggu persetujuan admin keuangan. Salin token sekarang, token tidak akan ditampilkan lagi.');

        return to_route('api-portal.index');
    }

    public function regenerateToken(Request $request, ApiClient $apiClient): RedirectResponse
    {
        $portalUser = $this->requirePortalUser($request);
        abort_unless($this->ownsClient($portalUser, $apiClient), 403, 'Anda tidak berhak mengelola klien API ini.');

        $apiClient->tokens()->delete();
        $token = $apiClient->createToken('default', $apiClient->abilities, $this->kedaluwarsa($request));

        Inertia::flash('apiToken', $token->plainTextToken);
        $this->toastSuccess('Token baru berhasil diterbitkan. Token lama sudah tidak berlaku.');

        return to_route('api-portal.index');
    }

    public function toggleActive(Request $request, ApiClient $apiClient): RedirectResponse
    {
        $portalUser = $this->requirePortalUser($request);
        abort_unless($this->ownsClient($portalUser, $apiClient), 403, 'Anda tidak berhak mengelola klien API ini.');

        abort_if(! $apiClient->is_aktif && $apiClient->disetujui_at === null, 403, 'Klien API ini perlu disetujui admin keuangan.');

        $apiClient->update(['is_aktif' => ! $apiClient->is_aktif]);
        $this->toastSuccess($apiClient->is_aktif ? 'Klien API diaktifkan.' : 'Klien API dinonaktifkan.');

        return to_route('api-portal.index');
    }

    public function destroy(Request $request, ApiClient $apiClient): RedirectResponse
    {
        $portalUser = $this->requirePortalUser($request);
        abort_unless($this->ownsClient($portalUser, $apiClient), 403, 'Anda tidak berhak mengelola klien API ini.');

        $apiClient->tokens()->delete();
        $apiClient->delete();
        $this->toastSuccess('Klien API berhasil dihapus.');

        return to_route('api-portal.index');
    }

    public function logout(Request $request): RedirectResponse
    {
        $request->session()->forget('api_portal_user');
        $this->toastSuccess('Sesi Portal API Developer telah ditutup.');

        return to_route('api-portal.index');
    }

    /**
     * @return array{sub: ?string, name: string, email: ?string, role: ?string, user_id: ?int}|null
     */
    private function resolvePortalUser(Request $request): ?array
    {
        $sso = $request->session()->get('api_portal_user');
        if (is_array($sso) && ! empty($sso['sub'])) {
            return [
                'sub' => (string) $sso['sub'],
                'name' => (string) ($sso['name'] ?? 'Pengguna SSO'),
                'email' => isset($sso['email']) ? (string) $sso['email'] : null,
                'role' => isset($sso['role']) ? (string) $sso['role'] : null,
                'user_id' => null,
            ];
        }

        $user = $request->user();
        if ($user && $user->isAdmin()) {
            return [
                'sub' => $user->sso_sub,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'user_id' => $user->id,
            ];
        }

        return null;
    }

    /**
     * @return array{sub: ?string, name: string, email: ?string, role: ?string, user_id: ?int}
     */
    private function requirePortalUser(Request $request): array
    {
        $portalUser = $this->resolvePortalUser($request);
        abort_if($portalUser === null, 403, 'Silakan login dengan SSO terlebih dahulu.');

        return $portalUser;
    }

    /**
     * @param  array{sub: ?string, name: string, email: ?string, role: ?string, user_id: ?int}  $portalUser
     */
    private function ownsClient(array $portalUser, ApiClient $apiClient): bool
    {
        if ($portalUser['sub'] !== null && $apiClient->sso_owner_sub === $portalUser['sub']) {
            return true;
        }

        return $portalUser['user_id'] !== null && $apiClient->created_by === $portalUser['user_id'];
    }
}
