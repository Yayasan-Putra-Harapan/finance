<?php

namespace App\Http\Controllers;

use App\Models\Anggaran;
use App\Models\HutangVendor;
use App\Models\KasBankAccount;
use App\Models\Penggajian;
use App\Models\TagihanSiswa;
use App\Models\Transaksi;
use App\Models\Unit;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();

        return Inertia::render('dashboard', [
            'summary' => $user->canViewAllUnits() ? $this->summaryYayasan($user) : $this->summaryUnit($user),
            ...$this->rincian($user),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function summaryYayasan(User $user): array
    {
        $bulanIni = now()->startOfMonth();

        return [
            'scope' => 'yayasan',
            'totalUnit' => Unit::query()->count(),
            'totalPemasukanBulanIni' => (float) Transaksi::query()->where('jenis', 'masuk')->where('tanggal', '>=', $bulanIni)->sum('nominal'),
            'totalPengeluaranBulanIni' => (float) Transaksi::query()->where('jenis', 'keluar')->where('tanggal', '>=', $bulanIni)->sum('nominal'),
            'totalSaldoKasBank' => (float) KasBankAccount::query()->sum('saldo'),
            'rabMenungguPersetujuan' => Anggaran::query()->where('status', 'diajukan')->count(),
            'unitKritisAtauMelebihi' => Anggaran::query()
                ->where('jenis', 'pengeluaran')
                ->where('status', 'disetujui')
                ->whereIn('status_ews', ['kritis', 'melebihi_anggaran'])
                ->count(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function summaryUnit(User $user): array
    {
        $bulanIni = now()->startOfMonth();
        $unitId = $user->unit_id;

        return [
            'scope' => 'unit',
            'unit' => $unitId ? Unit::query()->find($unitId)?->nama : null,
            'totalPemasukanBulanIni' => (float) Transaksi::query()->where('unit_id', $unitId)->where('jenis', 'masuk')->where('tanggal', '>=', $bulanIni)->sum('nominal'),
            'totalPengeluaranBulanIni' => (float) Transaksi::query()->where('unit_id', $unitId)->where('jenis', 'keluar')->where('tanggal', '>=', $bulanIni)->sum('nominal'),
            'totalSaldoKasBank' => (float) KasBankAccount::query()->where('unit_id', $unitId)->sum('saldo'),
            'tagihanBelumLunas' => TagihanSiswa::query()->where('unit_id', $unitId)->where('status', '!=', 'lunas')->count(),
            'rabDraft' => Anggaran::query()->where('unit_id', $unitId)->where('status', 'draft')->count(),
            'unitKritisAtauMelebihi' => Anggaran::query()
                ->where('unit_id', $unitId)
                ->where('jenis', 'pengeluaran')
                ->where('status', 'disetujui')
                ->whereIn('status_ews', ['kritis', 'melebihi_anggaran'])
                ->count(),
        ];
    }

    /**
     * Rincian di bawah angka utama: serapan RAB yang sedang berjalan, kewajiban yang perlu ditindak,
     * dan transaksi terakhir. Peran tanpa akses lintas unit selalu dibatasi ke unitnya.
     *
     * @return array<string, mixed>
     */
    private function rincian(User $user): array
    {
        $yayasan = $user->canViewAllUnits();
        $batas = fn (Builder $q) => $q->when(! $yayasan, fn (Builder $q) => $q->where('unit_id', $user->unit_id));
        $hari = today();

        $mulai = now()->startOfMonth()->subMonths(5);
        $harian = Transaksi::query()
            ->tap($batas)
            ->whereDate('tanggal', '>=', $mulai)
            ->whereDate('tanggal', '<=', now()->endOfMonth())
            ->get(['tanggal', 'jenis', 'nominal'])
            ->groupBy(fn (Transaksi $t) => Carbon::parse($t->tanggal)->format('Y-m'));

        // Bulan tanpa transaksi tetap muncul sebagai nol supaya sumbu waktunya utuh.
        $arusKas = collect(range(0, 5))->map(function (int $i) use ($mulai, $harian) {
            $bulan = $mulai->copy()->addMonths($i)->format('Y-m');
            $rows = $harian->get($bulan, collect());

            return [
                'bulan' => $bulan,
                'masuk' => (float) $rows->where('jenis', 'masuk')->sum('nominal'),
                'keluar' => (float) $rows->where('jenis', 'keluar')->sum('nominal'),
            ];
        });

        $kategori = Transaksi::query()
            ->tap($batas)
            ->where('jenis', 'keluar')
            ->whereYear('tanggal', $hari->year)
            ->get(['kategori', 'nominal'])
            ->groupBy('kategori')
            ->map(fn ($rows, $nama) => ['kategori' => $nama, 'total' => (float) $rows->sum('nominal')])
            ->sortByDesc('total')
            ->values();

        if ($kategori->count() > 6) {
            $kategori = $kategori->take(5)->push(['kategori' => 'Lainnya', 'total' => $kategori->skip(5)->sum('total')]);
        }

        $statusEws = Anggaran::query()
            ->tap($batas)
            ->where('jenis', 'pengeluaran')
            ->where('status', 'disetujui')
            ->get(['status_ews'])
            ->countBy(fn (Anggaran $a) => $a->status_ews ?? 'aman');

        $serapan = Anggaran::query()
            ->tap($batas)
            ->with('unit:id,nama')
            ->withSum('transaksis as terpakai', 'nominal')
            ->where('jenis', 'pengeluaran')
            ->where('status', 'disetujui')
            ->whereDate('periode_mulai', '<=', $hari)
            ->whereDate('periode_selesai', '>=', $hari)
            ->get()
            ->groupBy(fn (Anggaran $a) => $yayasan ? $a->unit->nama : $a->kategori)
            ->map(fn ($rows, $label) => [
                'label' => $label,
                'pagu' => (float) $rows->sum('pagu'),
                'realisasi' => (float) $rows->sum('terpakai'),
            ])
            ->values();

        $tagihan = TagihanSiswa::query()->tap($batas)->where('status', '!=', 'lunas')->whereDate('jatuh_tempo', '<', $hari);
        $hutang = HutangVendor::query()->tap($batas)->where('status', '!=', 'lunas')->whereDate('jatuh_tempo', '<', $hari);
        $gaji = Penggajian::query()->tap($batas)->where('status', 'draft');

        return [
            'arusKas' => $arusKas,
            'pengeluaranKategori' => $kategori,
            'statusEws' => $statusEws,
            'serapan' => $serapan,
            'kewajiban' => [
                'tagihanLewat' => ['jumlah' => (clone $tagihan)->count(), 'total' => (float) $tagihan->sum('sisa_tagihan')],
                'hutangLewat' => ['jumlah' => (clone $hutang)->count(), 'total' => (float) $hutang->sum('nominal')],
                'gajiBelumDibayar' => ['jumlah' => (clone $gaji)->count(), 'total' => (float) $gaji->sum('total_gaji')],
            ],
            'transaksiTerbaru' => Transaksi::query()
                ->tap($batas)
                ->with('unit:id,nama')
                ->orderByDesc('tanggal')
                ->orderByDesc('id')
                ->limit(5)
                ->get(['id', 'unit_id', 'jenis', 'kategori', 'nominal', 'tanggal']),
        ];
    }
}
