<?php

namespace App\Http\Controllers\Concerns;

use App\Models\KasBankAccount;
use Closure;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Exists;
use Illuminate\Validation\ValidationException;

/**
 * Aturan bersama untuk semua jalur yang menggerakkan saldo: transaksi, tagihan siswa, gaji, hutang vendor.
 */
trait MencatatUang
{
    /** Batas "besok" karena server memakai UTC, sedangkan tanggal diisi menurut WIB. */
    private const ATURAN_TANGGAL = ['required', 'date', 'after:2000-01-01', 'before_or_equal:tomorrow'];

    /** Akun kas/bank harus milik unit yang sama. */
    protected function kasMilikUnit(int $unitId): Exists
    {
        return Rule::exists('kas_bank_accounts', 'id')->where('unit_id', $unitId);
    }

    /** RAB harus milik unit yang sama, sudah disetujui, dan jenisnya sesuai arah uang. */
    protected function rabMilikUnit(int $unitId, string $jenisTransaksi): Exists
    {
        return Rule::exists('anggarans', 'id')
            ->where('unit_id', $unitId)
            ->where('status', 'disetujui')
            ->where('jenis', $jenisTransaksi === 'masuk' ? 'pemasukan' : 'pengeluaran');
    }

    /**
     * Jalankan pencatatan dalam satu transaksi database: berhasil semua atau batal semua.
     * Ditolak bila membuat saldo akun kas/bank menjadi minus.
     *
     * @template T
     *
     * @param  Closure(): T  $kerja
     * @return T
     */
    protected function catatUang(?int $kasBankId, Closure $kerja): mixed
    {
        return DB::transaction(function () use ($kasBankId, $kerja) {
            $kas = $kasBankId ? KasBankAccount::query()->whereKey($kasBankId)->lockForUpdate()->first() : null;
            $sebelum = (float) $kas?->saldo;

            $hasil = $kerja();

            $sesudah = (float) $kas?->fresh()?->saldo;

            if ($kas && $sesudah < 0 && $sesudah < $sebelum) {
                throw ValidationException::withMessages([
                    'kas_bank_account_id' => "Saldo {$kas->nama} tidak cukup (tersisa Rp ".number_format($sebelum, 0, ',', '.').').',
                ]);
            }

            return $hasil;
        });
    }
}
