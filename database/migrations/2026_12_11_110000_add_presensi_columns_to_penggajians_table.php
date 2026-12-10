<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('penggajians', function (Blueprint $table) {
            $table->unsignedSmallInteger('hari_hadir')->nullable()->after('potongan');
            $table->unsignedSmallInteger('jumlah_terlambat')->nullable()->after('hari_hadir');
            $table->unsignedSmallInteger('jumlah_alpha')->nullable()->after('jumlah_terlambat');
            $table->decimal('jam_lembur', 6, 2)->nullable()->after('jumlah_alpha');
            $table->string('sumber_presensi', 30)->nullable()->after('jam_lembur');
        });
    }

    public function down(): void
    {
        Schema::table('penggajians', function (Blueprint $table) {
            $table->dropColumn([
                'hari_hadir',
                'jumlah_terlambat',
                'jumlah_alpha',
                'jam_lembur',
                'sumber_presensi',
            ]);
        });
    }
};
