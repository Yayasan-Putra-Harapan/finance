<?php

namespace App\Http\Controllers\Keuangan;

use App\Http\Controllers\Concerns\FlashesToast;
use App\Http\Controllers\Concerns\ScopesToUnit;
use App\Http\Controllers\Controller;
use App\Models\Anggaran;
use App\Models\Transaksi;
use App\Models\User;
use App\Notifications\RabDiputuskan;
use App\Notifications\RabMenungguPersetujuan;
use App\Services\EwsService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Validation\ValidationException;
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
        $daftarTahun = $this->daftarTahun();
        $tahun = in_array($request->integer('tahun'), $daftarTahun, true) ? $request->integer('tahun') : null;

        $terfilter = Anggaran::query()
            ->when($unitId, fn ($q) => $q->where('unit_id', $unitId))
            ->when($cari, fn ($q) => $q->where('kategori', 'like', "%{$cari}%"))
            ->when($tahun, fn ($q) => $q->whereDate('periode_mulai', '<=', "{$tahun}-12-31")->whereDate('periode_selesai', '>=', "{$tahun}-01-01"))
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
            'filter' => ['cari' => $cari, 'status' => $status, 'tahun' => $tahun],
            'daftarTahun' => $daftarTahun,
            'units' => $this->unitTerlihat($request),
            'filterUnitId' => $unitId,
            'filterJenis' => $request->string('jenis')->toString(),
        ]);
    }

    /**
     * Tahun yang dicakup periode RAB, terbaru lebih dulu. RAB tahun depan ikut karena disusun lebih awal.
     *
     * @return list<int>
     */
    private function daftarTahun(): array
    {
        $awal = Anggaran::query()->min('periode_mulai');
        $akhir = Anggaran::query()->max('periode_selesai');

        return $awal && $akhir ? range(Carbon::parse($akhir)->year, Carbon::parse($awal)->year) : [];
    }

    public function store(Request $request): RedirectResponse
    {
        $this->authorize('create', Anggaran::class);

        $data = $request->validate([
            'unit_id' => ['required', 'exists:units,id'],
            'jenis' => ['required', 'in:pemasukan,pengeluaran'],
            'kategori' => ['required', 'string', 'max:255'],
            'pagu' => ['required', 'numeric', 'min:1', 'max:9999999999999'],
            'periode_mulai' => ['required', 'date'],
            'periode_selesai' => ['required', 'date', 'after:periode_mulai'],
            'catatan' => ['nullable', 'string'],
        ]);

        $this->authorizeUnit($request, (int) $data['unit_id']);

        $anggaran = new Anggaran([...$data, 'status' => 'draft']);
        $this->antrePerUnit($anggaran->unit_id, function () use ($anggaran): void {
            $this->tolakBilaGanda($anggaran);
            $anggaran->save();
        });
        $this->toastSuccess('RAB berhasil ditambahkan sebagai draft.');

        return back(fallback: route('keuangan.anggaran.index'));
    }

    public function update(Request $request, Anggaran $anggaran): RedirectResponse
    {
        $this->authorize('update', $anggaran);

        $data = $request->validate([
            'kategori' => ['required', 'string', 'max:255'],
            'pagu' => ['required', 'numeric', 'min:1', 'max:9999999999999'],
            'periode_mulai' => ['required', 'date'],
            'periode_selesai' => ['required', 'date', 'after:periode_mulai'],
            'catatan' => ['nullable', 'string'],
        ]);

        $anggaran->fill([...$data, 'status' => 'draft']);
        $this->tolakBilaGanda($anggaran);
        $anggaran->save();
        $this->toastSuccess('RAB berhasil diperbarui.');

        return back(fallback: route('keuangan.anggaran.index'));
    }

    /**
     * Ajukan RAB draft ke Pimpinan Yayasan untuk disetujui.
     */
    public function ajukan(Request $request, Anggaran $anggaran): RedirectResponse
    {
        $this->authorize('ajukan', $anggaran);

        if ($anggaran->rabBentrok()) {
            $this->toastError('RAB tidak bisa diajukan: sudah ada RAB lain untuk unit, kategori, dan periode yang sama.');

            return back(fallback: route('keuangan.anggaran.index'));
        }

        $anggaran->update(['status' => 'diajukan', 'alasan_penolakan' => null]);

        User::query()->where('role', User::ROLE_PIMPINAN_YAYASAN)->get()
            // Gagal kirim email hanya dicatat di log; pemberitahuan di dalam aplikasi sudah tersimpan lebih dulu.
            ->each(fn (User $pimpinan) => rescue(fn () => $pimpinan->notify(new RabMenungguPersetujuan($anggaran))));
        $this->toastSuccess('RAB berhasil diajukan untuk persetujuan.');

        return back(fallback: route('keuangan.anggaran.index'));
    }

    public function approve(Request $request, Anggaran $anggaran, EwsService $ews): RedirectResponse
    {
        $this->authorize('approve', $anggaran);

        if ($anggaran->rabBentrok(['disetujui'])) {
            $this->toastError('RAB tidak bisa disetujui: sudah ada RAB disetujui untuk unit, kategori, dan periode yang sama.');

            return back(fallback: route('keuangan.anggaran.index'));
        }

        $anggaran->update([
            'status' => 'disetujui',
            'approved_by' => $request->user()->id,
            'approved_at' => now(),
        ]);

        // Dihitung sekarang, tidak menunggu evaluasi harian.
        if ($anggaran->jenis === 'pengeluaran') {
            $ews->evaluasi($anggaran);
        }

        $this->beriTahuBendahara($anggaran);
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
        $this->beriTahuBendahara($anggaran);
        $this->toastSuccess('RAB ditolak.');

        return back(fallback: route('keuangan.anggaran.index'));
    }

    private function tolakBilaGanda(Anggaran $anggaran): void
    {
        if ($lain = $anggaran->rabBentrok()) {
            throw ValidationException::withMessages([
                'kategori' => "Sudah ada RAB {$lain->kategori} untuk unit ini pada periode {$lain->periode_mulai->format('d/m/Y')} - {$lain->periode_selesai->format('d/m/Y')} (status {$lain->status}).",
            ]);
        }
    }

    private function beriTahuBendahara(Anggaran $anggaran): void
    {
        User::query()
            ->where('role', User::ROLE_BENDAHARA_UNIT)
            ->where('unit_id', $anggaran->unit_id)
            ->get()
            ->each(fn (User $bendahara) => rescue(fn () => $bendahara->notify(new RabDiputuskan($anggaran))));
    }

    public function destroy(Anggaran $anggaran): RedirectResponse
    {
        $this->authorize('delete', $anggaran);

        $anggaran->delete();
        $this->toastSuccess('RAB berhasil dihapus.');

        return back(fallback: route('keuangan.anggaran.index'));
    }
}
