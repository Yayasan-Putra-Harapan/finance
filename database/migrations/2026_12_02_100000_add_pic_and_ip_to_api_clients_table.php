<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('api_clients', function (Blueprint $table) {
            $table->string('pic_nama')->nullable();
            $table->string('pic_kontak')->nullable();
            $table->text('ip_diizinkan')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('api_clients', function (Blueprint $table) {
            $table->dropColumn(['pic_nama', 'pic_kontak', 'ip_diizinkan']);
        });
    }
};
