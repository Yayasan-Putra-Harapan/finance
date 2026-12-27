<?php

namespace App\Http\Controllers\Keuangan;

use App\Enums\ApiAbility;
use App\Http\Controllers\Concerns\FlashesToast;
use App\Http\Controllers\Concerns\ManagesApiClients;
use App\Http\Controllers\Controller;
use App\Models\ApiAccessLog;
use App\Models\ApiClient;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ApiClientController extends Controller
{
    use FlashesToast, ManagesApiClients;

    public function index(Request $request): Response
    {
        $aksi = $request->string('aksi')->toString();

        return Inertia::render('keuangan/api-clients/index', [
            'clients' => ApiClient::query()->withMax('tokens as token_expires_at', 'expires_at')->orderByDesc('created_at')->get(),
            'abilityOptions' => ApiAbility::options(),
            'logs' => ApiAccessLog::query()
                ->with('apiClient:id,nama,pic_nama,pic_kontak')
                ->when(in_array($aksi, ['ambil_data', 'ubah_data'], true), fn ($q) => $q->where('aksi', $aksi))
                ->orderByDesc('created_at')
                ->orderByDesc('id')
                ->limit(100)
                ->get(),
            'filterAksi' => in_array($aksi, ['ambil_data', 'ubah_data'], true) ? $aksi : 'semua',
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validateClient($request);

        $client = ApiClient::query()->create([
            ...$data,
            'disetujui_at' => now(),
            'created_by' => $request->user()->id,
        ]);

        $token = $client->createToken('default', $client->abilities, $this->kedaluwarsa($request));

        Inertia::flash('apiToken', $token->plainTextToken);
        $this->toastSuccess('Klien API berhasil dibuat. Salin token sekarang, token tidak akan ditampilkan lagi.');

        return to_route('keuangan.api-clients.index');
    }

    /**
     * Ubah nama/deskripsi/ability klien. Ability token yang sudah terbit ikut diperbarui,
     * supaya izin yang dicabut admin langsung tidak berlaku.
     */
    public function update(Request $request, ApiClient $apiClient): RedirectResponse
    {
        $apiClient->update($this->validateClient($request));
        $apiClient->tokens()->update(['abilities' => json_encode($apiClient->abilities)]);
        $this->toastSuccess('Klien API berhasil diperbarui. Perubahan izin langsung berlaku.');

        return to_route('keuangan.api-clients.index');
    }

    /**
     * Cabut token lama, terbitkan token baru dengan ability klien saat ini (mis. token
     * lama bocor, atau ability baru saja diubah lewat update()).
     */
    public function regenerateToken(Request $request, ApiClient $apiClient): RedirectResponse
    {
        $apiClient->tokens()->delete();
        $token = $apiClient->createToken('default', $apiClient->abilities, $this->kedaluwarsa($request));

        Inertia::flash('apiToken', $token->plainTextToken);
        $this->toastSuccess('Token baru berhasil diterbitkan. Token lama sudah tidak berlaku.');

        return to_route('keuangan.api-clients.index');
    }

    public function toggleActive(ApiClient $apiClient): RedirectResponse
    {
        $aktif = ! $apiClient->is_aktif;
        // Dinonaktifkan admin = persetujuan dicabut, sehingga pemilik di portal tidak bisa mengaktifkannya lagi.
        $apiClient->update(['is_aktif' => $aktif, 'disetujui_at' => $aktif ? now() : null]);
        $this->toastSuccess($apiClient->is_aktif ? 'Klien API diaktifkan.' : 'Klien API dinonaktifkan.');

        return to_route('keuangan.api-clients.index');
    }

    public function destroy(ApiClient $apiClient): RedirectResponse
    {
        $apiClient->tokens()->delete();
        $apiClient->delete();
        $this->toastSuccess('Klien API berhasil dihapus.');

        return to_route('keuangan.api-clients.index');
    }
}
