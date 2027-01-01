<?php

namespace Database\Seeders;

use App\Models\Anggaran;
use App\Models\EwsSetting;
use App\Models\KasBankAccount;
use App\Models\TagihanSiswa;
use App\Models\Transaksi;
use App\Models\Unit;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Artisan;

class TransaksiSeeder extends Seeder
{
    /**
     * Tanggal dan porsi pencatatan pengeluaran tiap bulan.
     *
     * @var array<string, list<array{int, float, string}>>
     */
    private const PENCATATAN = [
        'Gaji' => [[25, 1.0, 'Penggajian']],
        'Operasional' => [
            [5, 0.30, 'Listrik, air, dan internet'],
            [12, 0.45, 'ATK dan bahan ajar'],
            [22, 0.25, 'Kegiatan sekolah'],
        ],
        'Pemeliharaan' => [[18, 1.0, 'Pemeliharaan sarana']],
    ];

    public function run(): void
    {
        $realisasi = DataSimulasi::realisasi();

        // Alpha sementara supaya eksperimen alpha tidak dihitung ulang di setiap transaksi yang dibuat.
        EwsSetting::current()->update(['alpha_ses' => 0.1]);

        Unit::query()->get()->each(function (Unit $unit) use ($realisasi) {
            // UserSeeder selalu membuat satu Bendahara Unit per unit sebelum seeder ini berjalan.
            $bendahara = User::query()->where('role', User::ROLE_BENDAHARA_UNIT)->where('unit_id', $unit->id)->firstOrFail();
            $bank = KasBankAccount::query()->where('unit_id', $unit->id)->where('jenis', 'bank')->first();
            $kas = KasBankAccount::query()->where('unit_id', $unit->id)->where('jenis', 'kas')->first();

            $anggaran = Anggaran::query()->where('unit_id', $unit->id)->get()
                ->keyBy(fn (Anggaran $a) => $a->kategori.$a->periode_mulai->year);

            foreach (DataSimulasi::TAHUN as $tahun) {
                foreach (range(1, 12) as $nomor) {
                    $bulan = Carbon::create($tahun, $nomor, 1);
                    $data = [
                        'unit_id' => $unit->id,
                        'kas_bank_account_id' => $bank?->id,
                        'created_by' => $bendahara->id,
                    ];

                    $this->catat([
                        ...$data,
                        'anggaran_id' => $anggaran->get("SPP{$tahun}")?->id,
                        'jenis' => 'masuk',
                        'kategori' => 'SPP',
                        'nominal' => DataSimulasi::spp($unit->kode_unit, $tahun),
                        'tanggal' => $bulan->copy()->day(5),
                        'keterangan' => 'Rekap pembayaran SPP bulan '.$bulan->translatedFormat('F Y'),
                    ]);

                    foreach (self::PENCATATAN as $kategori => $baris) {
                        foreach ($baris as [$tanggal, $porsi, $keterangan]) {
                            $this->catat([
                                ...$data,
                                'anggaran_id' => $anggaran->get($kategori.$tahun)?->id,
                                'jenis' => 'keluar',
                                'kategori' => $kategori,
                                'nominal' => $realisasi[$unit->kode_unit][$kategori][$bulan->format('Y-m')] * $porsi,
                                'tanggal' => $bulan->copy()->day($tanggal),
                                'keterangan' => "{$keterangan} bulan ".$bulan->translatedFormat('F Y'),
                            ]);
                        }
                    }
                }
            }

            // Beberapa tagihan siswa individual: sebagian lunas, sebagian masih piutang.
            $siswa = [
                ['kode' => 'S-0001', 'nama' => 'Ahmad Fajar'],
                ['kode' => 'S-0002', 'nama' => 'Siti Rahma'],
                ['kode' => 'S-0003', 'nama' => 'Budi Santoso'],
            ];

            foreach ($siswa as $i => $data) {
                $tagihan = TagihanSiswa::query()->create([
                    'unit_id' => $unit->id,
                    'kode_siswa' => $data['kode'],
                    'nama_siswa' => $data['nama'],
                    'jenis_tagihan' => 'spp',
                    'periode' => now()->format('Y-m'),
                    'nominal' => 500_000,
                    'sisa_tagihan' => 500_000,
                    'status' => 'belum_bayar',
                    'jatuh_tempo' => now()->endOfMonth(),
                ]);

                if ($i < 2) {
                    Transaksi::query()->create([
                        'unit_id' => $unit->id,
                        'tagihan_siswa_id' => $tagihan->id,
                        'kas_bank_account_id' => $kas?->id,
                        'created_by' => $bendahara->id,
                        'jenis' => 'masuk',
                        'anggaran_id' => $anggaran->get('SPP'.now()->year)?->id,
                        'kategori' => 'SPP',
                        'nominal' => 500_000,
                        'tanggal' => now(),
                        'keterangan' => "Pembayaran SPP - {$data['nama']} ({$data['kode']})",
                    ]);
                }
            }
        });

        Artisan::call('ses:eksperimen', ['--simpan' => true]);
        Artisan::call('ews:evaluasi');
    }

    /**
     * Transaksi bertanggal setelah hari ini dilewati.
     *
     * @param  array<string, mixed>  $data
     */
    private function catat(array $data): void
    {
        if ($data['tanggal']->lessThanOrEqualTo(now())) {
            Transaksi::query()->create($data);
        }
    }
}
