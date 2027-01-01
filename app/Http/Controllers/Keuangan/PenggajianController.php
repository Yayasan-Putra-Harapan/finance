<?php

namespace App\Http\Controllers\Keuangan;

use App\Http\Controllers\Concerns\FlashesToast;
use App\Http\Controllers\Concerns\MencatatUang;
use App\Http\Controllers\Concerns\ResolvesMasterData;
use App\Http\Controllers\Concerns\ScopesToUnit;
use App\Http\Controllers\Controller;
use App\Models\Anggaran;
use App\Models\Karyawan;
use App\Models\KasBankAccount;
use App\Models\Penggajian;
use App\Models\Transaksi;
use App\Models\Unit;
use App\Services\PayrollCalculatorService;
use App\Services\PresensiClient;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class PenggajianController extends Controller
{
    use FlashesToast, MencatatUang, ResolvesMasterData, ScopesToUnit;

    public function index(Request $request, PresensiClient $presensiClient): Response
    {
        $unitId = $this->resolveUnitId($request);
        $cari = $request->string('cari')->trim()->toString();
        $status = $request->string('status')->toString();

        $terfilter = Penggajian::query()
            ->when($unitId, fn ($q) => $q->where('unit_id', $unitId))
            ->when($cari, fn ($q) => $q->whereAny(['nama_pegawai', 'kode_pegawai', 'periode'], 'like', "%{$cari}%"))
            ->when(in_array($status, ['draft', 'dibayar'], true), fn ($q) => $q->where('status', $status));
        $ringkas = fn (string $status): array => [
            'total' => (float) (clone $terfilter)->where('status', $status)->sum('total_gaji'),
            'jumlah' => (clone $terfilter)->where('status', $status)->count(),
        ];

        return Inertia::render('keuangan/penggajian/index', [
            'penggajians' => (clone $terfilter)
                ->with('unit:id,nama')
                ->orderByDesc('periode')->orderByDesc('id')
                ->paginate(25)->withQueryString(),
            'ringkasan' => ['draft' => $ringkas('draft'), 'dibayar' => $ringkas('dibayar')],
            'filter' => ['cari' => $cari, 'status' => $status],
            'units' => $this->unitTerlihat($request),
            'kasBankAccounts' => KasBankAccount::query()->when($unitId, fn ($q) => $q->where('unit_id', $unitId))->get(['id', 'nama', 'unit_id']),
            'filterUnitId' => $unitId,
            'karyawans' => Karyawan::query()->where('status_aktif', true)
                ->when($unitId, fn ($q) => $q->where('kode_unit', Unit::query()->find($unitId)?->kode_unit))
                ->orderBy('kode_pegawai')->get(['kode_pegawai', 'nama_pegawai']),
            'presensiConfigured' => $presensiClient->isConfigured(),
            'tarifDefault' => [
                'tarif_hadir' => PayrollCalculatorService::DEFAULT_TARIF_HADIR,
                'tarif_lembur' => PayrollCalculatorService::DEFAULT_TARIF_LEMBUR,
                'potongan_terlambat' => PayrollCalculatorService::DEFAULT_POTONGAN_TERLAMBAT,
                'potongan_alpha' => PayrollCalculatorService::DEFAULT_POTONGAN_ALPHA,
            ],
        ]);
    }

    public function store(Request $request, PayrollCalculatorService $calculator): RedirectResponse
    {
        $data = $request->validate([
            'unit_id' => ['required', 'exists:units,id'],
            'kode_pegawai' => ['nullable', 'string', 'max:50'],
            'nama_pegawai' => ['nullable', 'string', 'max:255'],
            'periode' => ['required', 'string', 'max:20'],
            'gaji_pokok' => ['required', 'numeric', 'min:0', 'max:9999999999999'],
            'tunjangan' => ['required', 'numeric', 'min:0', 'max:9999999999999'],
            'potongan' => ['required', 'numeric', 'min:0', 'max:9999999999999'],
            'hitung_otomatis' => ['nullable', 'boolean'],
            'hari_hadir' => ['nullable', 'integer', 'min:0', 'max:31'],
            'jumlah_terlambat' => ['nullable', 'integer', 'min:0', 'max:31'],
            'jumlah_alpha' => ['nullable', 'integer', 'min:0', 'max:31'],
            'jam_lembur' => ['nullable', 'numeric', 'min:0', 'max:200'],
            'tarif_hadir' => ['nullable', 'numeric', 'min:0', 'max:9999999999999'],
            'tarif_lembur' => ['nullable', 'numeric', 'min:0', 'max:9999999999999'],
            'potongan_terlambat' => ['nullable', 'numeric', 'min:0', 'max:9999999999999'],
            'potongan_alpha' => ['nullable', 'numeric', 'min:0', 'max:9999999999999'],
        ]);

        $this->authorizeUnit($request, (int) $data['unit_id']);
        $data['nama_pegawai'] = $this->namaDariMaster(Karyawan::class, (int) $data['unit_id'], $data['kode_pegawai'] ?? null, $data['nama_pegawai'] ?? null, 'kode_pegawai');

        $tunjangan = (float) $data['tunjangan'];
        $potongan = (float) $data['potongan'];
        $totalGaji = (float) $data['gaji_pokok'] + $tunjangan - $potongan;
        $sumberPresensi = null;

        if ($request->boolean('hitung_otomatis')) {
            $hasil = $calculator->hitungDariPresensi((float) $data['gaji_pokok'], [
                'hari_hadir' => (int) ($data['hari_hadir'] ?? 0),
                'jumlah_terlambat' => (int) ($data['jumlah_terlambat'] ?? 0),
                'jumlah_alpha' => (int) ($data['jumlah_alpha'] ?? 0),
                'jam_lembur' => (float) ($data['jam_lembur'] ?? 0),
                'tunjangan_tetap' => $tunjangan,
                'potongan_lain' => $potongan,
            ], [
                'tarif_hadir' => (float) ($data['tarif_hadir'] ?? PayrollCalculatorService::DEFAULT_TARIF_HADIR),
                'tarif_lembur' => (float) ($data['tarif_lembur'] ?? PayrollCalculatorService::DEFAULT_TARIF_LEMBUR),
                'potongan_terlambat' => (float) ($data['potongan_terlambat'] ?? PayrollCalculatorService::DEFAULT_POTONGAN_TERLAMBAT),
                'potongan_alpha' => (float) ($data['potongan_alpha'] ?? PayrollCalculatorService::DEFAULT_POTONGAN_ALPHA),
            ]);

            $tunjangan = $hasil['tunjangan'];
            $potongan = $hasil['potongan'];
            $totalGaji = $hasil['total_gaji'];
            $sumberPresensi = 'manual';
        }

        $this->tolakGajiMinus($totalGaji);

        $gaji = new Penggajian([
            'unit_id' => $data['unit_id'],
            'kode_pegawai' => $data['kode_pegawai'] ?? null,
            'nama_pegawai' => $data['nama_pegawai'],
            'periode' => $data['periode'],
            'gaji_pokok' => $data['gaji_pokok'],
            'tunjangan' => $tunjangan,
            'potongan' => $potongan,
            'hari_hadir' => $data['hari_hadir'] ?? null,
            'jumlah_terlambat' => $data['jumlah_terlambat'] ?? null,
            'jumlah_alpha' => $data['jumlah_alpha'] ?? null,
            'jam_lembur' => $data['jam_lembur'] ?? null,
            'sumber_presensi' => $sumberPresensi,
            'total_gaji' => $totalGaji,
            'status' => 'draft',
        ]);

        $this->antrePerUnit((int) $data['unit_id'], function () use ($data, $gaji): void {
            $this->tolakGajiGanda((int) $data['unit_id'], $data);
            $gaji->save();
        });
        $this->toastSuccess('Data penggajian berhasil ditambahkan.');

        return back(fallback: route('keuangan.penggajian.index'));
    }

    public function hitungPresensi(
        Request $request,
        PresensiClient $client,
        PayrollCalculatorService $calculator,
    ): RedirectResponse {
        $data = $request->validate([
            'unit_id' => ['required', 'exists:units,id'],
            'periode' => ['required', 'regex:/^\d{4}-\d{2}$/'],
            'gaji_pokok_default' => ['required', 'numeric', 'min:0', 'max:9999999999999'],
            'tarif_hadir' => ['nullable', 'numeric', 'min:0', 'max:9999999999999'],
            'tarif_lembur' => ['nullable', 'numeric', 'min:0', 'max:9999999999999'],
            'potongan_terlambat' => ['nullable', 'numeric', 'min:0', 'max:9999999999999'],
            'potongan_alpha' => ['nullable', 'numeric', 'min:0', 'max:9999999999999'],
        ]);

        $this->authorizeUnit($request, (int) $data['unit_id']);

        if (! $client->isConfigured()) {
            $this->toastError('API Sistem Presensi belum dikonfigurasi. Gunakan hitung otomatis per pegawai di form tambah gaji.');

            return back(fallback: route('keuangan.penggajian.index'));
        }

        $unit = Unit::query()->findOrFail((int) $data['unit_id']);

        try {
            $hasil = $calculator->generateDariApi(
                $client,
                $unit,
                $data['periode'],
                (float) $data['gaji_pokok_default'],
                [
                    'tarif_hadir' => (float) ($data['tarif_hadir'] ?? PayrollCalculatorService::DEFAULT_TARIF_HADIR),
                    'tarif_lembur' => (float) ($data['tarif_lembur'] ?? PayrollCalculatorService::DEFAULT_TARIF_LEMBUR),
                    'potongan_terlambat' => (float) ($data['potongan_terlambat'] ?? PayrollCalculatorService::DEFAULT_POTONGAN_TERLAMBAT),
                    'potongan_alpha' => (float) ($data['potongan_alpha'] ?? PayrollCalculatorService::DEFAULT_POTONGAN_ALPHA),
                ],
            );
        } catch (Throwable) {
            $this->toastError('Gagal menarik data dari API Sistem Presensi. Periksa koneksi atau token.');

            return back(fallback: route('keuangan.penggajian.index'));
        }

        $this->toastSuccess("{$hasil['diproses']} draf gaji berhasil dihitung dari presensi ({$hasil['dilewati_dibayar']} sudah dibayar dilewati).");

        return back(fallback: route('keuangan.penggajian.index'));
    }

    /**
     * Hanya bisa diubah selama berstatus draft (belum dibayar).
     */
    public function update(Request $request, Penggajian $penggajian): RedirectResponse
    {
        $this->authorizeUnit($request, $penggajian->unit_id);
        abort_if($penggajian->status !== 'draft', 403, 'Data gaji yang sudah dibayar tidak bisa diubah.');

        $data = $request->validate([
            'kode_pegawai' => ['nullable', 'string', 'max:50'],
            'nama_pegawai' => ['required', 'string', 'max:255'],
            'periode' => ['required', 'string', 'max:20'],
            'gaji_pokok' => ['required', 'numeric', 'min:0', 'max:9999999999999'],
            'tunjangan' => ['required', 'numeric', 'min:0', 'max:9999999999999'],
            'potongan' => ['required', 'numeric', 'min:0', 'max:9999999999999'],
        ]);

        if (($data['kode_pegawai'] ?? null) !== $penggajian->kode_pegawai) {
            $data['nama_pegawai'] = $this->namaDariMaster(Karyawan::class, $penggajian->unit_id, $data['kode_pegawai'] ?? null, $data['nama_pegawai'], 'kode_pegawai');
        }

        $this->tolakGajiGanda($penggajian->unit_id, $data, $penggajian->id);
        $totalGaji = $data['gaji_pokok'] + $data['tunjangan'] - $data['potongan'];
        $this->tolakGajiMinus($totalGaji);

        $penggajian->update([...$data, 'total_gaji' => $totalGaji]);
        $this->toastSuccess('Data penggajian berhasil diperbarui.');

        return back(fallback: route('keuangan.penggajian.index'));
    }

    /**
     * Bayar gaji: membuat transaksi pengeluaran dan menandai penggajian sebagai dibayar.
     */
    public function bayar(Request $request, Penggajian $penggajian): RedirectResponse
    {
        $this->authorizeUnit($request, $penggajian->unit_id);

        $data = $request->validate([
            'kas_bank_account_id' => ['required', $this->kasMilikUnit($penggajian->unit_id)],
            'tanggal_bayar' => self::ATURAN_TANGGAL,
        ]);

        if ((float) $penggajian->total_gaji <= 0) {
            $this->toastError('Total gaji ini Rp 0 atau kurang. Perbaiki dulu lewat tombol Ubah.');

            return back(fallback: route('keuangan.penggajian.index'));
        }

        // Hubungkan ke RAB gaji yang berlaku agar pembayaran gaji ikut realisasi & EWS.
        $anggaran = Anggaran::query()
            ->where('unit_id', $penggajian->unit_id)
            ->where('jenis', 'pengeluaran')
            ->where('status', 'disetujui')
            ->whereIn('kategori', ['Gaji', 'Penggajian'])
            ->whereDate('periode_mulai', '<=', $data['tanggal_bayar'])
            ->whereDate('periode_selesai', '>=', $data['tanggal_bayar'])
            ->first();

        $dibayar = $this->catatUang((int) $data['kas_bank_account_id'], function () use ($request, $penggajian, $anggaran, $data): bool {
            // Dikunci dan dibaca ulang supaya klik ganda atau dua tab tidak membayar dua kali.
            $penggajian = Penggajian::query()->lockForUpdate()->findOrFail($penggajian->id);

            if ($penggajian->status === 'dibayar') {
                return false;
            }

            $transaksi = Transaksi::query()->create([
                'unit_id' => $penggajian->unit_id,
                'anggaran_id' => $anggaran?->id,
                'kas_bank_account_id' => $data['kas_bank_account_id'],
                'created_by' => $request->user()->id,
                'jenis' => 'keluar',
                'kategori' => $anggaran->kategori ?? 'Penggajian',
                'nominal' => $penggajian->total_gaji,
                'tanggal' => $data['tanggal_bayar'],
                'keterangan' => "Gaji {$penggajian->nama_pegawai} periode {$penggajian->periode}",
            ]);

            $penggajian->update([
                'transaksi_id' => $transaksi->id,
                'status' => 'dibayar',
                'tanggal_bayar' => $data['tanggal_bayar'],
            ]);

            return true;
        });

        $dibayar ? $this->toastPengeluaran('Gaji berhasil dibayarkan.', $anggaran?->id) : $this->toastError('Gaji ini sudah dibayar sebelumnya.');

        return back(fallback: route('keuangan.penggajian.index'));
    }

    private function tolakGajiMinus(float $totalGaji): void
    {
        if ($totalGaji < 0) {
            throw ValidationException::withMessages(['potongan' => 'Potongan lebih besar dari gaji dan tunjangan.']);
        }
    }

    /**
     * Satu pegawai hanya punya satu gaji per periode. Tanpa kode pegawai, namanya yang dibandingkan.
     *
     * @param  array<string, mixed>  $data
     */
    private function tolakGajiGanda(int $unitId, array $data, ?int $kecuali = null): void
    {
        $kode = $data['kode_pegawai'] ?? null;

        $ada = Penggajian::query()
            ->where('unit_id', $unitId)
            ->where('periode', $data['periode'])
            ->where('kode_pegawai', $kode)
            ->when($kode === null, fn ($q) => $q->where('nama_pegawai', $data['nama_pegawai']))
            ->when($kecuali, fn ($q) => $q->whereKeyNot($kecuali))
            ->exists();

        if ($ada) {
            throw ValidationException::withMessages(['periode' => "Gaji {$data['nama_pegawai']} untuk bulan ini sudah ada."]);
        }
    }

    public function destroy(Request $request, Penggajian $penggajian): RedirectResponse
    {
        $this->authorizeUnit($request, $penggajian->unit_id);

        if ($penggajian->status === 'dibayar') {
            $this->toastError('Gaji yang sudah dibayar tidak bisa dihapus. Hapus dulu transaksi pembayarannya.');

            return back(fallback: route('keuangan.penggajian.index'));
        }

        $penggajian->delete();
        $this->toastSuccess('Data penggajian berhasil dihapus.');

        return back(fallback: route('keuangan.penggajian.index'));
    }
}
