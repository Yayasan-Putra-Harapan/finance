<?php

namespace Database\Seeders;

use App\Models\Anggaran;
use App\Models\Unit;
use App\Models\User;
use Illuminate\Database\Seeder;

class AnggaranSeeder extends Seeder
{
    public function run(): void
    {
        $pimpinan = User::query()->where('role', User::ROLE_PIMPINAN_YAYASAN)->first();

        Unit::query()->get()->each(function (Unit $unit) use ($pimpinan) {
            foreach (DataSimulasi::TAHUN as $tahun) {
                $pagu = [
                    'pemasukan' => [
                        'SPP' => DataSimulasi::spp($unit->kode_unit, $tahun) * 12,
                        'BOS' => 150_000_000,
                        'Infaq' => 40_000_000,
                    ],
                    'pengeluaran' => [],
                ];

                foreach (array_keys(DataSimulasi::KATEGORI) as $kategori) {
                    $pagu['pengeluaran'][$kategori] = DataSimulasi::pagu($unit->kode_unit, $kategori, $tahun);
                }

                foreach ($pagu as $jenis => $perKategori) {
                    foreach ($perKategori as $kategori => $nilai) {
                        Anggaran::query()->create([
                            'unit_id' => $unit->id,
                            'jenis' => $jenis,
                            'kategori' => $kategori,
                            'pagu' => $nilai,
                            'periode_mulai' => "{$tahun}-01-01",
                            'periode_selesai' => "{$tahun}-12-31",
                            'status' => 'disetujui',
                            'approved_by' => $pimpinan?->id,
                            'approved_at' => now(),
                        ]);
                    }
                }
            }
        });
    }
}
