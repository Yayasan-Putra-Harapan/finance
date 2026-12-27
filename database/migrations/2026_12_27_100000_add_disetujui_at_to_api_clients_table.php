<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('api_clients', function (Blueprint $table) {
            $table->timestamp('disetujui_at')->nullable()->after('is_aktif');
        });

        // Klien yang sudah berjalan tetap berjalan; admin meninjaunya di halaman Klien API.
        DB::table('api_clients')->where('is_aktif', true)->update(['disetujui_at' => now()]);
    }

    public function down(): void
    {
        Schema::table('api_clients', function (Blueprint $table) {
            $table->dropColumn('disetujui_at');
        });
    }
};
