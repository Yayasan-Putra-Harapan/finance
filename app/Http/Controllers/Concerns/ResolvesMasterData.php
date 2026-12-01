<?php

namespace App\Http\Controllers\Concerns;

use App\Models\Karyawan;
use App\Models\Siswa;
use App\Models\Unit;
use Illuminate\Validation\ValidationException;

trait ResolvesMasterData
{
    /**
     * Nama siswa/pegawai diambil dari hasil sinkron master data. Selama unit itu belum punya
     * data sinkron, nama ketikan pengguna dipakai.
     *
     * @param  class-string<Siswa|Karyawan>  $model
     */
    protected function namaDariMaster(string $model, int $unitId, ?string $kode, ?string $namaInput, string $kolom): string
    {
        $suffix = $model === Siswa::class ? 'siswa' : 'pegawai';
        $query = $model::query()
            ->where('kode_unit', Unit::query()->findOrFail($unitId)->kode_unit)
            ->where('status_aktif', true);

        if ((clone $query)->exists()) {
            $nama = $query->where("kode_{$suffix}", $kode)->value("nama_{$suffix}");

            if ($nama === null) {
                throw ValidationException::withMessages([$kolom => "Kode {$suffix} tidak ada di master data unit ini."]);
            }

            return $nama;
        }

        if (blank($namaInput)) {
            throw ValidationException::withMessages(["nama_{$suffix}" => "Nama {$suffix} wajib diisi."]);
        }

        return $namaInput;
    }
}
