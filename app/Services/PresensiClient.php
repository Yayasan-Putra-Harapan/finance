<?php

namespace App\Services;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;
use RuntimeException;

/**
 * Klien REST API Sistem Presensi (Paket H) untuk menarik rekap kehadiran
 * guru dan karyawan per periode sebagai dasar perhitungan gaji di SiKeu.
 */
class PresensiClient
{
    private readonly ?string $baseUrl;

    private readonly ?string $token;

    public function __construct(?string $baseUrl = null, ?string $token = null)
    {
        $this->baseUrl = $baseUrl ?? config('services.yayasan_presensi.base_url');
        $this->token = $token ?? config('services.yayasan_presensi.token');
    }

    public function isConfigured(): bool
    {
        return filled($this->baseUrl) && filled($this->token);
    }

    /**
     * Ambil seluruh rekap presensi bulanan (mengikuti meta.last_page jika ada).
     *
     * @return list<array<string, mixed>>
     */
    public function rekapBulanan(string $periode, ?string $kodeUnit = null): array
    {
        if (! $this->isConfigured()) {
            throw new RuntimeException('YAYASAN_PRESENSI_API_URL / YAYASAN_PRESENSI_API_TOKEN belum dikonfigurasi di .env.');
        }

        $page = 1;
        $items = [];

        do {
            $query = array_filter([
                'periode' => $periode,
                'kode_unit' => $kodeUnit,
                'page' => $page,
            ], fn ($v) => $v !== null && $v !== '');

            $response = $this->client()
                ->get('/rekap-presensi', $query)
                ->throw()
                ->json();

            foreach ($response['data'] ?? [] as $item) {
                $items[] = $item;
            }

            $lastPage = (int) ($response['meta']['last_page'] ?? 1);
            $page++;
        } while ($page <= $lastPage);

        return $items;
    }

    private function client(): PendingRequest
    {
        $request = Http::baseUrl(rtrim((string) $this->baseUrl, '/'))
            ->withToken((string) $this->token)
            ->acceptJson()
            ->timeout(20);

        $caBundle = config('services.yayasan_presensi.ca_bundle');
        if (is_string($caBundle) && $caBundle !== '' && is_file($caBundle)) {
            $request = $request->withOptions(['verify' => $caBundle]);
        }

        return $request;
    }
}
