<?php

namespace App\Http\Controllers\Keuangan;

use App\Http\Controllers\Concerns\ScopesToUnit;
use App\Http\Controllers\Controller;
use App\Models\Penggajian;
use App\Models\Transaksi;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/** Halaman siap cetak; penyimpanan ke PDF memakai dialog cetak browser. */
class CetakController extends Controller
{
    use ScopesToUnit;

    public function transaksi(Request $request, Transaksi $transaksi): Response
    {
        $this->authorizeUnit($request, $transaksi->unit_id);

        return Inertia::render('cetak/transaksi', [
            'transaksi' => $transaksi->load(['unit:id,nama', 'kasBankAccount:id,nama', 'metodePembayaran:id,nama', 'vendor:id,nama', 'tagihanSiswa', 'creator:id,name']),
        ]);
    }

    public function slipGaji(Request $request, Penggajian $penggajian): Response
    {
        $this->authorizeUnit($request, $penggajian->unit_id);

        return Inertia::render('cetak/slip-gaji', ['gaji' => $penggajian->load('unit:id,nama')]);
    }
}
