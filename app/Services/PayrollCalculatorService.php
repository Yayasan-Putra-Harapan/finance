<?php

namespace App\Services;

use App\Models\Karyawan;
use App\Models\Penggajian;
use App\Models\Unit;

class PayrollCalculatorService
{
    public const DEFAULT_TARIF_HADIR = 25000.0;

    public const DEFAULT_TARIF_LEMBUR = 50000.0;

    public const DEFAULT_POTONGAN_TERLAMBAT = 25000.0;

    public const DEFAULT_POTONGAN_ALPHA = 100000.0;

    /**
     * Hitung tunjangan, potongan, dan total gaji berdasarkan rekap presensi.
     *
     * @param  array{hari_hadir?: int, jumlah_terlambat?: int, jumlah_alpha?: int, jam_lembur?: float, tunjangan_tetap?: float, potongan_lain?: float}  $presensi
     * @param  array{tarif_hadir?: float, tarif_lembur?: float, potongan_terlambat?: float, potongan_alpha?: float}  $tarif
     * @return array{tunjangan: float, potongan: float, total_gaji: float}
     */
    public function hitungDariPresensi(float $gajiPokok, array $presensi, array $tarif = []): array
    {
        $hadir = max(0, (int) ($presensi['hari_hadir'] ?? 0));
        $terlambat = max(0, (int) ($presensi['jumlah_terlambat'] ?? 0));
        $alpha = max(0, (int) ($presensi['jumlah_alpha'] ?? 0));
        $lembur = max(0.0, (float) ($presensi['jam_lembur'] ?? 0.0));

        $tunjanganTetap = max(0.0, (float) ($presensi['tunjangan_tetap'] ?? 0.0));
        $potonganLain = max(0.0, (float) ($presensi['potongan_lain'] ?? 0.0));

        $tarifHadir = (float) ($tarif['tarif_hadir'] ?? self::DEFAULT_TARIF_HADIR);
        $tarifLembur = (float) ($tarif['tarif_lembur'] ?? self::DEFAULT_TARIF_LEMBUR);
        $potTerlambat = (float) ($tarif['potongan_terlambat'] ?? self::DEFAULT_POTONGAN_TERLAMBAT);
        $potAlpha = (float) ($tarif['potongan_alpha'] ?? self::DEFAULT_POTONGAN_ALPHA);

        $tunjangan = round($tunjanganTetap + ($hadir * $tarifHadir) + ($lembur * $tarifLembur), 2);
        $potongan = round($potonganLain + ($terlambat * $potTerlambat) + ($alpha * $potAlpha), 2);
        $totalGaji = max(0.0, round($gajiPokok + $tunjangan - $potongan, 2));

        return [
            'tunjangan' => $tunjangan,
            'potongan' => $potongan,
            'total_gaji' => $totalGaji,
        ];
    }

    /**
     * Tarik rekap presensi dari API Presensi (Paket H) dan buat/perbarui draf gaji.
     *
     * @param  array{tarif_hadir?: float, tarif_lembur?: float, potongan_terlambat?: float, potongan_alpha?: float}  $tarif
     * @return array{diproses: int, dilewati_dibayar: int}
     */
    public function generateDariApi(
        PresensiClient $client,
        Unit $unit,
        string $periode,
        float $gajiPokokDefault,
        array $tarif = [],
    ): array {
        $records = $client->rekapBulanan($periode, $unit->kode_unit);
        $diproses = 0;
        $dilewati = 0;

        foreach ($records as $row) {
            $kodePegawai = (string) ($row['kode_pegawai'] ?? '');
            if ($kodePegawai === '') {
                continue;
            }

            $karyawan = Karyawan::query()->where('kode_pegawai', $kodePegawai)->first();
            $namaPegawai = (string) ($karyawan !== null ? $karyawan->nama_pegawai : ($row['nama_pegawai'] ?? $kodePegawai));

            $existing = Penggajian::query()
                ->where('unit_id', $unit->id)
                ->where('kode_pegawai', $kodePegawai)
                ->where('periode', $periode)
                ->first();

            if ($existing && $existing->status === 'dibayar') {
                $dilewati++;

                continue;
            }

            $gajiPokok = $existing
                ? (float) $existing->gaji_pokok
                : (float) (Penggajian::query()
                    ->where('unit_id', $unit->id)
                    ->where('kode_pegawai', $kodePegawai)
                    ->orderByDesc('periode')
                    ->value('gaji_pokok') ?? $gajiPokokDefault);

            $presensi = [
                'hari_hadir' => (int) ($row['hadir'] ?? $row['hari_hadir'] ?? 0),
                'jumlah_terlambat' => (int) ($row['terlambat'] ?? $row['jumlah_terlambat'] ?? 0),
                'jumlah_alpha' => (int) ($row['alpha'] ?? $row['jumlah_alpha'] ?? 0),
                'jam_lembur' => (float) ($row['lembur_jam'] ?? $row['jam_lembur'] ?? 0),
            ];

            $hasil = $this->hitungDariPresensi($gajiPokok, $presensi, $tarif);

            Penggajian::query()->updateOrCreate(
                [
                    'unit_id' => $unit->id,
                    'kode_pegawai' => $kodePegawai,
                    'periode' => $periode,
                ],
                [
                    'nama_pegawai' => $namaPegawai,
                    'gaji_pokok' => $gajiPokok,
                    'tunjangan' => $hasil['tunjangan'],
                    'potongan' => $hasil['potongan'],
                    'hari_hadir' => $presensi['hari_hadir'],
                    'jumlah_terlambat' => $presensi['jumlah_terlambat'],
                    'jumlah_alpha' => $presensi['jumlah_alpha'],
                    'jam_lembur' => $presensi['jam_lembur'],
                    'sumber_presensi' => 'api_presensi',
                    'total_gaji' => $hasil['total_gaji'],
                    'status' => 'draft',
                ],
            );

            $diproses++;
        }

        return ['diproses' => $diproses, 'dilewati_dibayar' => $dilewati];
    }
}
