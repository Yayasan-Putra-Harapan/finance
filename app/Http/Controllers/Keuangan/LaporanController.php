<?php

namespace App\Http\Controllers\Keuangan;

use App\Http\Controllers\Concerns\FlashesToast;
use App\Http\Controllers\Concerns\ScopesToUnit;
use App\Http\Controllers\Controller;
use App\Models\Anggaran;
use App\Models\BukuBesar;
use App\Models\KasBankAccount;
use App\Models\Transaksi;
use App\Models\Unit;
use App\Services\EwsService;
use App\Services\FilterTahun;
use App\Services\LaporanRingkasanService;
use App\Services\SesService;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class LaporanController extends Controller
{
    use FlashesToast, ScopesToUnit;

    public function __construct(
        private readonly EwsService $ewsService,
        private readonly SesService $sesService,
        private readonly LaporanRingkasanService $ringkasanService,
    ) {}

    /**
     * F-RPT-03: Dashboard status EWS seluruh unit dan kategori.
     */
    public function dashboardEws(Request $request): Response
    {
        $unitId = $this->resolveUnitId($request);
        $tahun = FilterTahun::tahun($request);

        $anggarans = Anggaran::query()
            ->with('unit:id,nama')
            ->where('jenis', 'pengeluaran')
            ->where('status', 'disetujui')
            ->whereDate('periode_mulai', '<=', "$tahun-12-31")
            ->whereDate('periode_selesai', '>=', "$tahun-01-01")
            ->when($unitId, fn ($q) => $q->where('unit_id', $unitId))
            ->get()
            ->map(fn (Anggaran $a) => [
                'id' => $a->id,
                'unit' => $a->unit->nama,
                'unit_id' => $a->unit_id,
                'kategori' => $a->kategori,
                'pagu' => (float) $a->pagu,
                'realisasi' => $a->realisasi(),
                'rasio_serapan' => round($this->ewsService->hitungRasioSerapan($a), 2),
                'rasio_proyeksi' => $a->rasio_proyeksi,
                'status_ews' => $a->status_ews,
                'status_label' => EwsService::label($a->status_ews),
            ]);

        // Pengeluaran yang tidak terhubung ke RAB tidak ikut status di atas, jadi ditampilkan terpisah.
        $tanpaRab = Transaksi::query()
            ->where('jenis', 'keluar')
            ->whereNull('anggaran_id')
            ->whereYear('tanggal', $tahun)
            ->when($unitId, fn ($q) => $q->where('unit_id', $unitId));

        return Inertia::render('keuangan/laporan/dashboard-ews', [
            'anggarans' => $anggarans->values(),
            'ringkasan' => $anggarans->countBy('status_ews'),
            'tanpaRab' => ['jumlah' => $tanpaRab->count(), 'total' => (float) $tanpaRab->sum('nominal')],
            'units' => $this->unitTerlihat($request),
            'filterUnitId' => $unitId,
            'tahun' => $tahun,
            'daftarTahun' => FilterTahun::daftar(),
        ]);
    }

    /**
     * Menu "Laporan per Unit": buka laporan unit sendiri, atau unit pertama bagi peran yang melihat semua unit.
     */
    public function pilihUnit(Request $request): RedirectResponse
    {
        return $this->bukaUnitAwal($request, 'keuangan.laporan.per-unit');
    }

    public function pilihProyeksi(Request $request): RedirectResponse
    {
        return $this->bukaUnitAwal($request, 'keuangan.laporan.proyeksi-ses');
    }

    private function bukaUnitAwal(Request $request, string $rute): RedirectResponse
    {
        $unitId = $this->resolveUnitId($request) ?? Unit::query()->orderBy('nama')->value('id');

        if ($unitId === null) {
            $this->toastError('Belum ada unit sekolah. Tambahkan unit dulu.');

            return to_route('keuangan.units.index');
        }

        return to_route($rute, $unitId);
    }

    /**
     * @return Collection<int, Unit> Kosong untuk Bendahara Unit karena unitnya terkunci.
     */
    private function pilihanUnit(Request $request): Collection
    {
        return $request->user()->canViewAllUnits()
            ? Unit::query()->orderBy('nama')->get(['id', 'nama'])
            : new Collection;
    }

    /**
     * F-RPT-01: Laporan keuangan per unit (pemasukan, pengeluaran, buku besar).
     */
    public function perUnit(Request $request, Unit $unit): Response
    {
        $this->authorizeUnit($request, $unit->id);

        $tahun = FilterTahun::tahun($request);
        [$periodeMulai, $periodeSelesai] = FilterTahun::rentang($request);

        $transaksiQuery = Transaksi::query()
            ->where('unit_id', $unit->id)
            ->whereBetween('tanggal', [$periodeMulai->toDateString(), $periodeSelesai]);

        $totalPemasukan = (clone $transaksiQuery)->where('jenis', 'masuk')->sum('nominal');
        $totalPengeluaran = (clone $transaksiQuery)->where('jenis', 'keluar')->sum('nominal');

        $perKategori = (clone $transaksiQuery)
            ->selectRaw('jenis, kategori, SUM(nominal) as total')
            ->groupBy('jenis', 'kategori')
            ->orderByDesc('total')
            ->get();

        $bukuBesar = BukuBesar::query()
            ->where('unit_id', $unit->id)
            ->whereBetween('tanggal', [$periodeMulai->toDateString(), $periodeSelesai])
            ->orderBy('tanggal')
            ->orderBy('id')
            ->get();

        return Inertia::render('keuangan/laporan/per-unit', [
            'unit' => $unit,
            'units' => $this->pilihanUnit($request),
            'totalPemasukan' => (float) $totalPemasukan,
            'totalPengeluaran' => (float) $totalPengeluaran,
            'saldoBersih' => (float) $totalPemasukan - (float) $totalPengeluaran,
            'perKategori' => $perKategori,
            'bukuBesar' => $bukuBesar,
            'saldoKasBank' => KasBankAccount::query()->where('unit_id', $unit->id)->get(['id', 'nama', 'jenis', 'saldo']),
            'periode' => ['dari' => $periodeMulai->format('Y-m-d'), 'sampai' => $periodeSelesai->format('Y-m-d')],
            'tahun' => $tahun,
            'daftarTahun' => FilterTahun::daftar(),
        ]);
    }

    /**
     * F-RPT-02: Laporan konsolidasi lintas unit untuk pimpinan yayasan.
     */
    public function konsolidasi(Request $request): Response
    {
        $tahun = FilterTahun::tahun($request);
        [$periodeMulai, $periodeSelesai] = FilterTahun::rentang($request);

        $perUnit = $this->ringkasanService->perUnit($periodeMulai, $periodeSelesai);

        return Inertia::render('keuangan/laporan/konsolidasi', [
            'perUnit' => $perUnit,
            'totalPemasukan' => $perUnit->sum('pemasukan'),
            'totalPengeluaran' => $perUnit->sum('pengeluaran'),
            'totalSaldoKasBank' => $perUnit->sum('saldo_kas_bank'),
            'periode' => ['dari' => $periodeMulai->format('Y-m-d'), 'sampai' => $periodeSelesai->format('Y-m-d')],
            'tahun' => $tahun,
            'daftarTahun' => FilterTahun::daftar(),
        ]);
    }

    /**
     * Proyeksi Anggaran (SES): tampilkan deret historis & hasil proyeksi untuk unit + kategori.
     */
    public function proyeksiSes(Request $request, Unit $unit): Response
    {
        $this->authorizeUnit($request, $unit->id);

        $kategori = $request->string('kategori')->toString();

        $kategoriTersedia = Transaksi::query()
            ->where('unit_id', $unit->id)
            ->where('jenis', 'keluar')
            ->distinct()
            ->orderBy('kategori')
            ->pluck('kategori');

        $kategori = $kategori ?: $kategoriTersedia->first();

        $deretHistoris = $kategori ? $this->sesService->deretHistoris($unit->id, $kategori) : [];
        $hasil = $kategori ? $this->sesService->proyeksikan($unit->id, $kategori) : null;

        return Inertia::render('keuangan/laporan/proyeksi-ses', [
            'unit' => $unit,
            'units' => $this->pilihanUnit($request),
            'kategoriTersedia' => $kategoriTersedia,
            'kategori' => $kategori,
            'deretHistoris' => $deretHistoris,
            'hasil' => $hasil,
            'cukupData' => $this->sesService->riwayatCukup($deretHistoris),
            'minBulan' => SesService::MIN_BULAN_HISTORIS,
        ]);
    }

    public function simpanProyeksiSes(Request $request, Unit $unit): RedirectResponse
    {
        $this->authorizeUnit($request, $unit->id);

        $data = $request->validate(['kategori' => ['required', 'string']]);

        $this->sesService->proyeksikanDanSimpan($unit->id, $data['kategori']);
        $this->toastSuccess('Proyeksi SES berhasil disimpan.');

        return back();
    }

    public function exportPerUnit(Request $request, Unit $unit): StreamedResponse
    {
        $this->authorizeUnit($request, $unit->id);

        $tahun = FilterTahun::tahun($request);
        [$periodeMulai, $periodeSelesai] = FilterTahun::rentang($request);

        $bukuBesar = BukuBesar::query()
            ->where('unit_id', $unit->id)
            ->whereBetween('tanggal', [$periodeMulai->toDateString(), $periodeSelesai])
            ->orderBy('tanggal')
            ->orderBy('id')
            ->get();

        $rows = $bukuBesar->map(fn (BukuBesar $b): array => [
            $b->tanggal->format('Y-m-d'),
            $b->akun,
            (float) $b->debit,
            (float) $b->kredit,
        ])->all();

        return $this->csvResponse(
            "laporan-{$unit->kode_unit}-{$tahun}.csv",
            ['Tanggal', 'Akun', 'Debit', 'Kredit'],
            $rows,
        );
    }

    public function exportKonsolidasi(Request $request): StreamedResponse
    {
        $tahun = FilterTahun::tahun($request);
        [$periodeMulai, $periodeSelesai] = FilterTahun::rentang($request);

        $perUnit = $this->ringkasanService->perUnit($periodeMulai, $periodeSelesai);

        $rows = $perUnit->map(fn (array $u): array => [
            $u['kode_unit'],
            $u['unit'],
            $u['pemasukan'],
            $u['pengeluaran'],
            $u['pemasukan'] - $u['pengeluaran'],
            $u['saldo_kas_bank'],
        ])->all();

        return $this->csvResponse(
            "rekap-antar-unit-{$tahun}.csv",
            ['Kode Unit', 'Unit', 'Pemasukan', 'Pengeluaran', 'Surplus/Defisit', 'Saldo Kas & Bank'],
            $rows,
        );
    }

    public function exportDashboardEws(Request $request): StreamedResponse
    {
        $unitId = $this->resolveUnitId($request);
        $tahun = FilterTahun::tahun($request);

        $rows = Anggaran::query()
            ->with('unit:id,nama')
            ->where('jenis', 'pengeluaran')
            ->where('status', 'disetujui')
            ->whereDate('periode_mulai', '<=', "$tahun-12-31")
            ->whereDate('periode_selesai', '>=', "$tahun-01-01")
            ->when($unitId, fn ($q) => $q->where('unit_id', $unitId))
            ->get()
            ->map(fn (Anggaran $a) => [
                $a->unit->nama,
                $a->kategori,
                (float) $a->pagu,
                $a->realisasi(),
                round($this->ewsService->hitungRasioSerapan($a), 2),
                $a->rasio_proyeksi !== null ? round((float) $a->rasio_proyeksi * 100, 1) : '',
                EwsService::label($a->status_ews),
            ]);

        return $this->csvResponse(
            "dashboard-ews-{$tahun}.csv",
            ['Unit', 'Kategori', 'Pagu', 'Realisasi', 'Rasio Serapan', 'Rasio Proyeksi (%)', 'Status EWS'],
            $rows,
        );
    }

    /**
     * @param  list<string>  $headers
     * @param  iterable<int, list<scalar|null>>  $rows
     */
    private function csvResponse(string $filename, array $headers, iterable $rows): StreamedResponse
    {
        return response()->streamDownload(function () use ($headers, $rows): void {
            $handle = fopen('php://output', 'w');
            if ($handle === false) {
                return;
            }

            fwrite($handle, "\xEF\xBB\xBF");
            fputcsv($handle, $headers);
            foreach ($rows as $row) {
                fputcsv($handle, $row);
            }
            fclose($handle);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }
}
