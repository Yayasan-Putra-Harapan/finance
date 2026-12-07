<?php

namespace App\Http\Resources;

use App\Models\Transaksi;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Transaksi */
class TransaksiResource extends JsonResource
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
            'nominal' => (float) $this->nominal,
            'tanggal' => $this->tanggal->format('Y-m-d'),
            'keterangan' => $this->keterangan,
        ];
    }
}
