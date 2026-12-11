<?php

use App\Http\Controllers\Api\V1\AnggaranController;
use App\Http\Controllers\Api\V1\EwsController;
use App\Http\Controllers\Api\V1\HutangVendorController;
use App\Http\Controllers\Api\V1\KasBankController;
use App\Http\Controllers\Api\V1\LaporanAnalitikController;
use App\Http\Controllers\Api\V1\LaporanRingkasanController;
use App\Http\Controllers\Api\V1\MasterController;
use App\Http\Controllers\Api\V1\PembayaranSppController;
use App\Http\Controllers\Api\V1\PenggajianController;
use App\Http\Controllers\Api\V1\TagihanSiswaController;
use App\Http\Controllers\Api\V1\TransaksiController;
use App\Http\Controllers\Api\V1\WriteController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')
    ->name('api.v1.')
    ->middleware(['auth:sanctum', 'api_client.active', 'throttle:api'])
    ->group(function () {
        Route::get('pembayaran-spp', [PembayaranSppController::class, 'index'])->name('pembayaran-spp.index');
        Route::get('tagihan-siswa', [TagihanSiswaController::class, 'index'])->name('tagihan-siswa.index');
        Route::get('hutang-vendor', [HutangVendorController::class, 'index'])->name('hutang-vendor.index');
        Route::get('penggajian', [PenggajianController::class, 'index'])->name('penggajian.index');
        Route::get('laporan/ringkasan', [LaporanRingkasanController::class, 'index'])->name('laporan.ringkasan');
        Route::get('laporan/piutang-aging', [LaporanAnalitikController::class, 'piutangAging'])->name('laporan.piutang-aging');
        Route::get('laporan/arus-kas', [LaporanAnalitikController::class, 'arusKas'])->name('laporan.arus-kas');
        Route::get('proyeksi-ses', [LaporanAnalitikController::class, 'proyeksiSes'])->name('proyeksi-ses.index');
        Route::get('buku-besar', [LaporanAnalitikController::class, 'bukuBesar'])->name('buku-besar.index');
        Route::get('anggaran', [AnggaranController::class, 'index'])->name('anggaran.index');
        Route::get('transaksi', [TransaksiController::class, 'index'])->name('transaksi.index');
        Route::get('kas-bank', [KasBankController::class, 'index'])->name('kas-bank.index');
        Route::get('ews', [EwsController::class, 'index'])->name('ews.index');
        Route::get('units', [MasterController::class, 'units'])->name('units.index');
        Route::get('vendors', [MasterController::class, 'vendors'])->name('vendors.index');
        Route::get('metode-pembayaran', [MasterController::class, 'metodePembayaran'])->name('metode-pembayaran.index');

        Route::post('tagihan-siswa', [WriteController::class, 'storeTagihanSiswa'])->name('tagihan-siswa.store');
        Route::post('hutang-vendor', [WriteController::class, 'storeHutangVendor'])->name('hutang-vendor.store');
        Route::post('penggajian/hitung-presensi', [WriteController::class, 'pushPenggajianPresensi'])->name('penggajian.hitung-presensi');
    });
