<?php

namespace App\Http\Controllers\Concerns;

use App\Enums\ApiAbility;
use Closure;
use DateTimeInterface;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

trait ManagesApiClients
{
    /** Masa berlaku token dalam hari; bawaan 180 hari (dirotasi berkala). */
    protected function kedaluwarsa(Request $request): DateTimeInterface
    {
        $hari = $request->validate(['masa_berlaku_hari' => ['nullable', 'integer', Rule::in([30, 90, 180, 365])]])['masa_berlaku_hari'] ?? 180;

        return now()->addDays((int) $hari);
    }

    /** @return array<string, mixed> */
    protected function validateClient(Request $request): array
    {
        return $request->validate([
            'nama' => ['required', 'string', 'max:255'],
            'deskripsi' => ['nullable', 'string'],
            'pic_nama' => ['nullable', 'string', 'max:255'],
            'pic_kontak' => ['nullable', 'string', 'max:255'],
            'ip_diizinkan' => ['nullable', 'string', 'max:1000', function (string $attribute, mixed $value, Closure $fail) {
                foreach (preg_split('/[\s,]+/', (string) $value) ?: [] as $ip) {
                    if ($ip !== '' && ! filter_var($ip, FILTER_VALIDATE_IP)) {
                        $fail("\"{$ip}\" bukan alamat IP yang valid (CIDR belum didukung).");
                    }
                }
            }],
            'abilities' => ['required', 'array', 'min:1'],
            'abilities.*' => [Rule::in(ApiAbility::values())],
        ]);
    }
}
