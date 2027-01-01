<?php

namespace App\Http\Controllers\Keuangan;

use App\Http\Controllers\Concerns\FlashesToast;
use App\Http\Controllers\Controller;
use App\Models\Anggaran;
use App\Models\EwsSetting;
use App\Services\EwsService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class EwsSettingController extends Controller
{
    use FlashesToast;

    public function edit(): Response
    {
        return Inertia::render('keuangan/ews-setting/edit', [
            'setting' => EwsSetting::current(),
        ]);
    }

    public function update(Request $request, EwsService $ews): RedirectResponse
    {
        $data = $request->validate([
            'batas_waspada' => ['required', 'numeric', 'min:0.01'],
            'batas_kritis' => ['required', 'numeric', 'gt:batas_waspada'],
            'batas_melebihi' => ['required', 'numeric', 'gt:batas_kritis', 'max:99'],
            'proyeksi_waspada' => ['sometimes', 'numeric', 'min:0.01'],
            'proyeksi_kritis' => ['sometimes', 'numeric', 'gt:proyeksi_waspada'],
            'proyeksi_melebihi' => ['sometimes', 'numeric', 'gt:proyeksi_kritis', 'max:99'],
            'alpha_ses' => ['nullable', 'numeric', 'gt:0', 'lt:1'],
        ]);

        EwsSetting::current()->update([...$data, 'updated_by' => $request->user()->id]);

        // Status yang tampil langsung mengikuti batas baru.
        Anggaran::query()->where('jenis', 'pengeluaran')->where('status', 'disetujui')->get()
            ->each(fn (Anggaran $anggaran) => $ews->evaluasi($anggaran));

        $this->toastSuccess('Batas peringatan disimpan dan status anggaran diperbarui.');

        return to_route('keuangan.ews-setting.edit');
    }
}
