<?php

namespace App\Http\Controllers\Keuangan;

use App\Http\Controllers\Concerns\FlashesToast;
use App\Http\Controllers\Concerns\MencatatUang;
use App\Http\Controllers\Concerns\ScopesToUnit;
use App\Http\Controllers\Controller;
use App\Models\Anggaran;
use App\Models\HutangVendor;
use App\Models\KasBankAccount;
use App\Models\Transaksi;
use App\Models\Vendor;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class HutangVendorController extends Controller
{
    use FlashesToast, MencatatUang, ScopesToUnit;

    public function index(Request $request): Response
    {
        $unitId = $this->resolveUnitId($request);
        $cari = $request->string('cari')->trim()->toString();
        $status = $request->string('status')->toString();
        $hariIni = now('Asia/Jakarta')->toDateString();

        $terfilter = HutangVendor::query()
            ->when($unitId, fn ($q) => $q->where('unit_id', $unitId))
            ->when($cari, fn ($q) => $q->where(fn ($q) => $q
                ->whereAny(['nomor_invoice', 'deskripsi'], 'like', "%{$cari}%")
                ->orWhereHas('vendor', fn ($v) => $v->where('nama', 'like', "%{$cari}%"))))
            ->when($status === 'lunas', fn ($q) => $q->where('status', 'lunas'))
            ->when(in_array($status, ['belum', 'lewat'], true), fn ($q) => $q->where('status', '!=', 'lunas'))
            ->when($status === 'lewat', fn ($q) => $q->whereDate('jatuh_tempo', '<', $hariIni));
        $ringkas = fn ($query): array => ['total' => (float) $query->sum('nominal'), 'jumlah' => $query->count()];
        $belum = (clone $terfilter)->where('status', '!=', 'lunas');

        return Inertia::render('keuangan/hutang-vendor/index', [
            'hutangs' => (clone $terfilter)
                ->with(['unit:id,nama', 'vendor:id,nama'])
                ->orderByDesc('jatuh_tempo')->orderByDesc('id')
                ->paginate(25)->withQueryString(),
            'ringkasan' => [
                'belum' => $ringkas($belum),
                'lewat' => $ringkas((clone $belum)->whereDate('jatuh_tempo', '<', $hariIni)),
                'lunas' => $ringkas((clone $terfilter)->where('status', 'lunas')),
            ],
            'filter' => ['cari' => $cari, 'status' => $status],
            'units' => $this->unitTerlihat($request),
            'vendors' => Vendor::query()->orderBy('nama')->get(['id', 'nama']),
            'kasBankAccounts' => KasBankAccount::query()->when($unitId, fn ($q) => $q->where('unit_id', $unitId))->get(['id', 'nama', 'unit_id']),
            'anggarans' => Anggaran::query()
                ->where('jenis', 'pengeluaran')
                ->where('status', 'disetujui')
                ->when($unitId, fn ($q) => $q->where('unit_id', $unitId))
                ->orderBy('kategori')
                ->get(['id', 'unit_id', 'kategori', 'periode_mulai', 'periode_selesai']),
            'filterUnitId' => $unitId,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'unit_id' => ['required', 'exists:units,id'],
            'vendor_id' => ['required', 'exists:vendors,id'],
            'nomor_invoice' => ['nullable', 'string', 'max:100'],
            'deskripsi' => ['required', 'string'],
            'nominal' => ['required', 'numeric', 'min:0.01', 'max:9999999999999'],
            'jatuh_tempo' => ['required', 'date'],
        ]);

        $this->authorizeUnit($request, (int) $data['unit_id']);

        HutangVendor::query()->create([...$data, 'status' => 'belum_lunas']);
        $this->toastSuccess('Hutang vendor berhasil ditambahkan.');

        return back(fallback: route('keuangan.hutang-vendor.index'));
    }

    /**
     * Hanya bisa diubah selama belum lunas.
     */
    public function update(Request $request, HutangVendor $hutangVendor): RedirectResponse
    {
        $this->authorizeUnit($request, $hutangVendor->unit_id);
        abort_if($hutangVendor->status !== 'belum_lunas', 403, 'Hutang yang sudah lunas tidak bisa diubah.');

        $data = $request->validate([
            'vendor_id' => ['required', 'exists:vendors,id'],
            'nomor_invoice' => ['nullable', 'string', 'max:100'],
            'deskripsi' => ['required', 'string'],
            'nominal' => ['required', 'numeric', 'min:0.01', 'max:9999999999999'],
            'jatuh_tempo' => ['required', 'date'],
        ]);

        $hutangVendor->update($data);
        $this->toastSuccess('Hutang vendor berhasil diperbarui.');

        return back(fallback: route('keuangan.hutang-vendor.index'));
    }

    public function lunas(Request $request, HutangVendor $hutangVendor): RedirectResponse
    {
        $this->authorizeUnit($request, $hutangVendor->unit_id);

        $data = $request->validate([
            'kas_bank_account_id' => ['required', $this->kasMilikUnit($hutangVendor->unit_id)],
            'tanggal_lunas' => self::ATURAN_TANGGAL,
            'anggaran_id' => ['nullable', $this->rabMilikUnit($hutangVendor->unit_id, 'keluar', $request->string('tanggal_lunas')->toString())],
        ], ['anggaran_id.exists' => 'RAB harus milik unit ini, sudah disetujui, dan periodenya mencakup tanggal pelunasan.']);

        // Hubungkan ke RAB yang dipilih atau RAB hutang vendor yang berlaku agar ikut realisasi & EWS.
        $anggaran = filled($data['anggaran_id'] ?? null)
            ? Anggaran::query()
                ->where('id', $data['anggaran_id'])
                ->where('unit_id', $hutangVendor->unit_id)
                ->where('jenis', 'pengeluaran')
                ->where('status', 'disetujui')
                ->first()
            : Anggaran::query()
                ->where('unit_id', $hutangVendor->unit_id)
                ->where('jenis', 'pengeluaran')
                ->where('status', 'disetujui')
                ->whereIn('kategori', ['Pembayaran Hutang Vendor', 'Hutang Vendor'])
                ->whereDate('periode_mulai', '<=', $data['tanggal_lunas'])
                ->whereDate('periode_selesai', '>=', $data['tanggal_lunas'])
                ->first();

        $dilunasi = $this->catatUang((int) $data['kas_bank_account_id'], function () use ($request, $hutangVendor, $anggaran, $data): bool {
            // Dikunci dan dibaca ulang supaya klik ganda atau dua tab tidak melunasi dua kali.
            $hutangVendor = HutangVendor::query()->with('vendor')->lockForUpdate()->findOrFail($hutangVendor->id);

            if ($hutangVendor->status === 'lunas') {
                return false;
            }

            $transaksi = Transaksi::query()->create([
                'unit_id' => $hutangVendor->unit_id,
                'anggaran_id' => $anggaran?->id,
                'vendor_id' => $hutangVendor->vendor_id,
                'kas_bank_account_id' => $data['kas_bank_account_id'],
                'created_by' => $request->user()->id,
                'jenis' => 'keluar',
                // Mengikuti kategori RAB supaya ikut deret proyeksi SES kategori itu.
                'kategori' => $anggaran->kategori ?? 'Pembayaran Hutang Vendor',
                'nominal' => $hutangVendor->nominal,
                'tanggal' => $data['tanggal_lunas'],
                'keterangan' => "Pelunasan hutang {$hutangVendor->vendor->nama}: {$hutangVendor->deskripsi}",
            ]);

            $hutangVendor->update([
                'transaksi_id' => $transaksi->id,
                'status' => 'lunas',
                'tanggal_lunas' => $data['tanggal_lunas'],
            ]);

            return true;
        });

        $dilunasi ? $this->toastPengeluaran('Hutang vendor berhasil dilunasi.', $anggaran?->id) : $this->toastError('Hutang ini sudah dilunasi sebelumnya.');

        return back(fallback: route('keuangan.hutang-vendor.index'));
    }

    public function destroy(Request $request, HutangVendor $hutangVendor): RedirectResponse
    {
        $this->authorizeUnit($request, $hutangVendor->unit_id);

        if ($hutangVendor->status === 'lunas') {
            $this->toastError('Hutang yang sudah lunas tidak bisa dihapus. Hapus dulu transaksi pelunasannya.');

            return back(fallback: route('keuangan.hutang-vendor.index'));
        }

        $hutangVendor->delete();
        $this->toastSuccess('Hutang vendor berhasil dihapus.');

        return back(fallback: route('keuangan.hutang-vendor.index'));
    }
}
