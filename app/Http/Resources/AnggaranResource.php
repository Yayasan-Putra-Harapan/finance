<?php

namespace App\Http\Resources;

use App\Models\Anggaran;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Anggaran */
class AnggaranResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'unit' => [
                'kode_unit' => $this->unit->kode_unit,
                'nama' => $this->unit->nama,
            ],
            'jenis' => $this->jenis,
            'kategori' => $this->kategori,
            'pagu' => (float) $this->pagu,
            'realisasi' => (float) ($this->terpakai ?? 0),
            'periode_mulai' => $this->periode_mulai->format('Y-m-d'),
            'periode_selesai' => $this->periode_selesai->format('Y-m-d'),
            'status' => $this->status,
            'status_ews' => $this->status_ews,
        ];
    }
}
