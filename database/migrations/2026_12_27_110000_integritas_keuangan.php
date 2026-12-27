<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Kategori lama dari pembayaran tagihan => kategori baku yang dipakai RAB dan laporan. */
    private const KATEGORI = [
        'Tagihan Siswa - Spp' => 'SPP',
        'Tagihan Siswa - Uang Pangkal' => 'Uang Pangkal',
        'Tagihan Siswa - Boarding Fee' => 'Boarding Fee',
        'Tagihan Siswa - Kegiatan' => 'Kegiatan',
    ];

    public function up(): void
    {
        // Menghapus akun tidak boleh ikut menghapus transaksi yang pernah dicatatnya.
        Schema::table('users', fn (Blueprint $table) => $table->softDeletes());
        Schema::table('anggarans', fn (Blueprint $table) => $table->text('alasan_penolakan')->nullable()->after('approved_at'));
        Schema::table('tagihan_siswas', fn (Blueprint $table) => $table->timestamp('diingatkan_at')->nullable()->after('jatuh_tempo'));

        foreach (self::KATEGORI as $lama => $baru) {
            DB::table('buku_besars')->where('akun', "Pendapatan - {$lama}")->update(['akun' => "Pendapatan - {$baru}"]);

            DB::table('anggarans')->where('jenis', 'pemasukan')->where('status', 'disetujui')->where('kategori', $baru)->orderBy('id')
                ->each(fn (object $rab) => DB::table('transaksis')
                    ->where('unit_id', $rab->unit_id)
                    ->where('kategori', $lama)
                    ->whereNull('anggaran_id')
                    ->whereBetween('tanggal', [$rab->periode_mulai, $rab->periode_selesai])
                    ->update(['anggaran_id' => $rab->id]));

            DB::table('transaksis')->where('kategori', $lama)->update(['kategori' => $baru]);
        }
    }

    public function down(): void
    {
        Schema::table('users', fn (Blueprint $table) => $table->dropSoftDeletes());
        Schema::table('anggarans', fn (Blueprint $table) => $table->dropColumn('alasan_penolakan'));
        Schema::table('tagihan_siswas', fn (Blueprint $table) => $table->dropColumn('diingatkan_at'));
    }
};
