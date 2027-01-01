<?php

namespace App\Http\Controllers\Concerns;

use App\Models\KasBankAccount;
use Closure;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Exists;
use Illuminate\Validation\ValidationException;

/**
 * Aturan bersama untuk semua jalur yang menggerakkan saldo: transaksi, tagihan siswa, gaji, hutang vendor.
 */
trait MencatatUang
{
    private const ATURAN_TANGGAL = ['required', 'date', 'after:2000-01-01', 'before_or_equal:today'];

    /** Akun kas/bank harus milik unit yang sama. */
    protected function kasMilikUnit(int $unitId): Exists
    {
        return Rule::exists('kas_bank_accounts', 'id')->where('unit_id', $unitId);
    }

    /**
     * RAB harus milik unit yang sama, sudah disetujui, jenisnya sesuai arah uang, periodenya mencakup
     * tanggal transaksi, dan kategorinya sama (null = tidak diperiksa). $rabTetap: RAB yang sudah
     * terpasang pada transaksi boleh dipertahankan walau statusnya kini berubah.
     */
    protected function rabMilikUnit(int $unitId, string $jenisTransaksi, ?string $tanggal, ?string $kategori = null, bool $rabTetap = false): Exists
    {
        // Tanggal yang tidak sah sudah ditolak ATURAN_TANGGAL; di sini cukup dilewati.
        $waktu = strtotime((string) $tanggal);
        $tanggal = $waktu === false ? null : date('Y-m-d', $waktu);

        return Rule::exists('anggarans', 'id')->where(fn (Builder $q) => $q
            ->where('unit_id', $unitId)
            ->where('jenis', $jenisTransaksi === 'masuk' ? 'pemasukan' : 'pengeluaran')
            ->when(! $rabTetap, fn (Builder $q) => $q->where('status', 'disetujui'))
            ->when($kategori !== null, fn (Builder $q) => $q->whereRaw('LOWER(kategori) = ?', [mb_strtolower(trim((string) $kategori))]))
            ->when($tanggal, fn (Builder $q) => $q
                ->whereDate('periode_mulai', '<=', $tanggal)
                ->whereDate('periode_selesai', '>=', $tanggal)));
    }

    /** @return array<string, string> */
    protected function pesanRab(): array
    {
        return ['anggaran_id.exists' => 'RAB tidak sesuai. Unit, jenis, dan kategorinya harus sama dengan transaksi, dan tanggal transaksi harus di dalam periode RAB.'];
    }

    /**
     * Jalankan pencatatan dalam satu transaksi database: berhasil semua atau batal semua.
     * Ditolak bila membuat saldo salah satu akun kas/bank yang tersentuh menjadi minus.
     *
     * @template T
     *
     * @param  int|null|list<int|null>  $kasBankId  akun asal dan tujuan bila transaksi dipindah
     * @param  Closure(): T  $kerja
     * @return T
     */
    protected function catatUang(int|array|null $kasBankId, Closure $kerja): mixed
    {
        return DB::transaction(function () use ($kasBankId, $kerja) {
            // Diurutkan supaya dua pencatatan bersamaan tidak saling menunggu.
            $akun = KasBankAccount::query()->whereKey(array_filter((array) $kasBankId))->orderBy('id')->lockForUpdate()->get();

            $hasil = $kerja();

            foreach ($akun as $kas) {
                $sebelum = (float) $kas->saldo;
                $sesudah = (float) $kas->fresh()?->saldo;

                if ($sesudah < 0 && $sesudah < $sebelum) {
                    throw ValidationException::withMessages([
                        'kas_bank_account_id' => "Saldo {$kas->nama} tidak cukup (tersisa Rp ".number_format($sebelum, 0, ',', '.').').',
                    ]);
                }
            }

            return $hasil;
        });
    }
}
