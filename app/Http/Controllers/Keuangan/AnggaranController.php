<?php

namespace App\Http\Controllers\Keuangan;

use App\Http\Controllers\Concerns\FlashesToast;
use App\Http\Controllers\Concerns\ScopesToUnit;
use App\Http\Controllers\Controller;
use App\Models\Anggaran;
use App\Models\Transaksi;
use App\Models\Unit;
use App\Models\User;
use App\Notifications\RabMenungguPersetujuan;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AnggaranController extends Controller
{
    use FlashesToast, ScopesToUnit;

    public function index(Request $request): Response
    {
        $unitId = $this->resolveUnitId($request);

        $cari = $request->string('cari')->trim()->toString();
        $status = $request->string('status')->toString();

        $terfilter = Anggaran::query()
            ->when($unitId, fn ($q) => $q->where('unit_id', $unitId))
            ->when($cari, fn ($q) => $q->where('kategori', 'like', "%{$cari}%"))
            ->when(in_array($status, ['draft', 'diajukan', 'disetujui', 'ditolak'], true), fn ($q) => $q->where('status', $status))
            ->when($request->string('jenis')->toString(), fn ($q, $jenis) => $q->where('jenis', $jenis));
        $berjalan = (clone $terfilter)->where('jenis', 'pengeluaran')->where('status', 'disetujui');

        return Inertia::render('keuangan/anggaran/index', [
            'anggarans' => (clone $terfilter)
                ->with('unit:id,nama')
                ->withSum('transaksis as realisasi', 'nominal')
                ->orderByDesc('periode_mulai')->orderByDesc('id')
                ->paginate(25)->withQueryString()
                ->through(fn (Anggaran $a) => [...$a->toArray(), 'realisasi' => (float) $a->getAttribute('realisasi')]),
            'ringkasan' => [
                'pagu' => (float) $berjalan->sum('pagu'),
                'realisasi' => (float) Transaksi::query()->whereIn('anggaran_id', (clone $berjalan)->select('id'))->sum('nominal'),
                'menunggu' => (clone $terfilter)->where('status', 'diajukan')->count(),
            ],
            'filter' => ['cari' => $cari, 'status' => $status],
            'units' => Unit::query()->orderBy('nama')->get(['id', 'nama']),
            'filterUnitId' => $unitId,
            'filterJenis' => $request->string('jenis')->toString(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->authorize('create', Anggaran::class);

        $data = $request->validate([
            'unit_id' => ['required', 'exists:units,id'],
            'jenis' => ['required', 'in:pemasukan,pengeluaran'],
            'kategori' => ['required', 'string', 'max:255'],
            'pagu' => ['required', 'numeric', 'min:1'],
            'periode_mulai' => ['required', 'date'],
            'periode_selesai' => ['required', 'date', 'after:periode_mulai'],
            'catatan' => ['nullable', 'string'],
        ]);

        $this->authorizeUnit($request, (int) $data['unit_id']);

        Anggaran::query()->create([...$data, 'status' => 'draft']);
        $this->toastSuccess('RAB berhasil ditambahkan sebagai draft.');

        return back(fallback: route('keuangan.anggaran.index'));
    }

    public function update(Request $request, Anggaran $anggaran): RedirectResponse
    {
        $this->authorize('update', $anggaran);

        $data = $request->validate([
            'kategori' => ['required', 'string', 'max:255'],
            'pagu' => ['required', 'numeric', 'min:1'],
            'periode_mulai' => ['required', 'date'],
            'periode_selesai' => ['required', 'date', 'after:periode_mulai'],
            'catatan' => ['nullable', 'string'],
        ]);

        $anggaran->update([...$data, 'status' => 'draft']);
        $this->toastSuccess('RAB berhasil diperbarui.');

        return back(fallback: route('keuangan.anggaran.index'));
    }

    /**
     * Ajukan RAB draft ke Pimpinan Yayasan untuk disetujui.
     */
    public function ajukan(Request $request, Anggaran $anggaran): RedirectResponse
    {
        $this->authorize('ajukan', $anggaran);

        $anggaran->update(['status' => 'diajukan', 'alasan_penolakan' => null]);

        User::query()->where('role', User::ROLE_PIMPINAN_YAYASAN)->get()
            ->each(fn (User $pimpinan) => $pimpinan->notify(new RabMenungguPersetujuan($anggaran)));
        $this->toastSuccess('RAB berhasil diajukan untuk persetujuan.');

        return back(fallback: route('keuangan.anggaran.index'));
    }

    public function approve(Request $request, Anggaran $anggaran): RedirectResponse
    {
        $this->authorize('approve', $anggaran);

        $anggaran->update([
            'status' => 'disetujui',
            'approved_by' => $request->user()->id,
            'approved_at' => now(),
        ]);
        $this->toastSuccess('RAB berhasil disetujui.');

        return back(fallback: route('keuangan.anggaran.index'));
    }

    public function reject(Request $request, Anggaran $anggaran): RedirectResponse
    {
        $this->authorize('approve', $anggaran);

        $data = $request->validate(['alasan_penolakan' => ['required', 'string', 'max:1000']]);

        $anggaran->update([
            ...$data,
            'status' => 'ditolak',
            'approved_by' => $request->user()->id,
            'approved_at' => now(),
        ]);
        $this->toastSuccess('RAB ditolak.');

        return back(fallback: route('keuangan.anggaran.index'));
    }

    public function destroy(Anggaran $anggaran): RedirectResponse
    {
        $this->authorize('delete', $anggaran);

        $anggaran->delete();
        $this->toastSuccess('RAB berhasil dihapus.');

        return back(fallback: route('keuangan.anggaran.index'));
    }
}
