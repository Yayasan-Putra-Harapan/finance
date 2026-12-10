<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\ApiAbility;
use App\Http\Controllers\Controller;
use App\Models\BukuBesar;
use App\Models\SesProjection;
use App\Models\TagihanSiswa;
use App\Models\Transaksi;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LaporanAnalitikController extends Controller
{
    public function piutangAging(Request $request): JsonResponse
    {
        $tokenUser = $request->user('sanctum');
        abort_unless(
            $tokenUser && ($tokenUser->tokenCan(ApiAbility::TagihanSiswa->value) || $tokenUser->tokenCan(ApiAbility::LaporanRingkasan->value)),
            403,
            'Token tidak memiliki akses ke data ini.'
        );

        $request->validate([
            'kode_unit' => ['nullable', 'string'],
            'jenis_tagihan' => ['nullable', 'string'],
            'tanggal_acuan' => ['nullable', 'date'],
        ]);

        $acuan = ($request->date('tanggal_acuan') ?? today())->startOfDay();
        $kodeUnit = $request->string('kode_unit')->toString();
        $jenisTagihan = $request->string('jenis_tagihan')->toString();

        $tagihans = TagihanSiswa::query()
            ->with('unit:id,kode_unit,nama')
            ->whereIn('status', ['belum_bayar', 'sebagian'])
            ->when($kodeUnit !== '', fn ($q) => $q->whereHas('unit', fn ($q) => $q->where('kode_unit', $kodeUnit)))
            ->when($jenisTagihan !== '', fn ($q) => $q->where('jenis_tagihan', $jenisTagihan))
            ->get();

        $buckets = [
            'belum_jatuh_tempo' => ['jumlah' => 0, 'total' => 0.0],
            '1_30_hari' => ['jumlah' => 0, 'total' => 0.0],
            '31_60_hari' => ['jumlah' => 0, 'total' => 0.0],
            '61_90_hari' => ['jumlah' => 0, 'total' => 0.0],
            'lebih_90_hari' => ['jumlah' => 0, 'total' => 0.0],
        ];

        $perUnit = [];
        $totalTunggakan = 0.0;

        foreach ($tagihans as $t) {
            $sisa = (float) $t->sisa_tagihan;
            $totalTunggakan += $sisa;

            $jatuhTempo = $t->jatuh_tempo->copy()->startOfDay();
            $hariTelat = $jatuhTempo->lt($acuan) ? (int) $jatuhTempo->diffInDays($acuan) : 0;

            $bucket = match (true) {
                $hariTelat === 0 => 'belum_jatuh_tempo',
                $hariTelat <= 30 => '1_30_hari',
                $hariTelat <= 60 => '31_60_hari',
                $hariTelat <= 90 => '61_90_hari',
                default => 'lebih_90_hari',
            };

            $buckets[$bucket]['jumlah']++;
            $buckets[$bucket]['total'] += $sisa;

            $kode = $t->unit->kode_unit;
            if (! isset($perUnit[$kode])) {
                $perUnit[$kode] = [
                    'kode_unit' => $kode,
                    'nama' => $t->unit->nama,
                    'jumlah_tagihan' => 0,
                    'total_tunggakan' => 0.0,
                ];
            }
            $perUnit[$kode]['jumlah_tagihan']++;
            $perUnit[$kode]['total_tunggakan'] += $sisa;
        }

        return response()->json([
            'data' => [
                'tanggal_acuan' => $acuan->format('Y-m-d'),
                'jumlah_tagihan' => $tagihans->count(),
                'total_tunggakan' => round($totalTunggakan, 2),
                'aging' => $buckets,
                'per_unit' => array_values($perUnit),
            ],
        ]);
    }

    public function arusKas(Request $request): JsonResponse
    {
        abort_unless($request->user('sanctum')?->tokenCan(ApiAbility::LaporanRingkasan->value), 403, 'Token tidak memiliki akses ke data ini.');

        $request->validate([
            'tahun' => ['nullable', 'integer', 'min:2000', 'max:2100'],
            'kode_unit' => ['nullable', 'string'],
        ]);

        $tahun = $request->integer('tahun') ?: (int) now()->format('Y');
        $kodeUnit = $request->string('kode_unit')->toString();

        $transaksis = Transaksi::query()
            ->when($kodeUnit !== '', fn ($q) => $q->whereHas('unit', fn ($q) => $q->where('kode_unit', $kodeUnit)))
            ->whereBetween('tanggal', ["{$tahun}-01-01", "{$tahun}-12-31"])
            ->get(['jenis', 'kategori', 'nominal', 'tanggal']);

        $bulanan = [];
        for ($m = 1; $m <= 12; $m++) {
            $key = sprintf('%04d-%02d', $tahun, $m);
            $bulanan[$key] = [
                'bulan' => $key,
                'pemasukan' => 0.0,
                'pengeluaran' => 0.0,
                'surplus_defisit' => 0.0,
            ];
        }

        $kategoriPengeluaran = [];
        $totalPemasukan = 0.0;
        $totalPengeluaran = 0.0;

        foreach ($transaksis as $tr) {
            $bulan = $tr->tanggal->format('Y-m');
            $nominal = (float) $tr->nominal;

            if (! isset($bulanan[$bulan])) {
                continue;
            }

            if ($tr->jenis === 'masuk') {
                $bulanan[$bulan]['pemasukan'] += $nominal;
                $totalPemasukan += $nominal;
            } else {
                $bulanan[$bulan]['pengeluaran'] += $nominal;
                $totalPengeluaran += $nominal;
                $kategoriPengeluaran[$tr->kategori] = ($kategoriPengeluaran[$tr->kategori] ?? 0.0) + $nominal;
            }
        }

        foreach ($bulanan as $k => $row) {
            $bulanan[$k]['surplus_defisit'] = round($row['pemasukan'] - $row['pengeluaran'], 2);
        }

        arsort($kategoriPengeluaran);

        return response()->json([
            'data' => array_values($bulanan),
            'kategori_pengeluaran' => collect($kategoriPengeluaran)
                ->map(fn (float $total, string $kategori) => ['kategori' => $kategori, 'total' => round($total, 2)])
                ->values(),
            'meta' => [
                'tahun' => $tahun,
                'kode_unit' => $kodeUnit !== '' ? $kodeUnit : null,
                'total_pemasukan' => round($totalPemasukan, 2),
                'total_pengeluaran' => round($totalPengeluaran, 2),
                'surplus_defisit' => round($totalPemasukan - $totalPengeluaran, 2),
            ],
        ]);
    }

    public function proyeksiSes(Request $request): JsonResponse
    {
        abort_unless($request->user('sanctum')?->tokenCan(ApiAbility::Ews->value), 403, 'Token tidak memiliki akses ke data ini.');

        $request->validate([
            'kode_unit' => ['nullable', 'string'],
            'kategori' => ['nullable', 'string'],
            'periode' => ['nullable', 'string'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $kodeUnit = $request->string('kode_unit')->toString();
        $kategori = $request->string('kategori')->toString();
        $periode = $request->string('periode')->toString();

        $paginator = SesProjection::query()
            ->with('unit:id,kode_unit,nama')
            ->when($kodeUnit !== '', fn ($q) => $q->whereHas('unit', fn ($q) => $q->where('kode_unit', $kodeUnit)))
            ->when($kategori !== '', fn ($q) => $q->where('kategori', $kategori))
            ->when($periode !== '', fn ($q) => $q->where('periode_proyeksi', $periode))
            ->orderByDesc('periode_proyeksi')
            ->orderByDesc('id')
            ->paginate($request->integer('per_page') ?: 25);

        $paginator->through(fn (SesProjection $p) => [
            'id' => $p->id,
            'unit' => [
                'kode_unit' => $p->unit->kode_unit,
                'nama' => $p->unit->nama,
            ],
            'kategori' => $p->kategori,
            'periode_proyeksi' => $p->periode_proyeksi,
            'alpha' => (float) $p->alpha,
            'proyeksi' => (float) $p->proyeksi,
            'mape' => $p->mape !== null ? (float) $p->mape : null,
            'computed_at' => $p->computed_at->toIso8601String(),
        ]);

        return response()->json($paginator);
    }

    public function bukuBesar(Request $request): JsonResponse
    {
        abort_unless($request->user('sanctum')?->tokenCan(ApiAbility::Transaksi->value), 403, 'Token tidak memiliki akses ke data ini.');

        $request->validate([
            'kode_unit' => ['nullable', 'string'],
            'akun' => ['nullable', 'string'],
            'dari' => ['nullable', 'date'],
            'sampai' => ['nullable', 'date'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $kodeUnit = $request->string('kode_unit')->toString();
        $akun = $request->string('akun')->toString();

        $paginator = BukuBesar::query()
            ->with('unit:id,kode_unit,nama')
            ->when($kodeUnit !== '', fn ($q) => $q->whereHas('unit', fn ($q) => $q->where('kode_unit', $kodeUnit)))
            ->when($akun !== '', fn ($q) => $q->where('akun', $akun))
            ->when($request->date('dari'), fn ($q, $d) => $q->whereDate('tanggal', '>=', $d))
            ->when($request->date('sampai'), fn ($q, $s) => $q->whereDate('tanggal', '<=', $s))
            ->orderByDesc('tanggal')
            ->orderByDesc('id')
            ->paginate($request->integer('per_page') ?: 25);

        $paginator->through(fn (BukuBesar $b) => [
            'id' => $b->id,
            'unit' => [
                'kode_unit' => $b->unit->kode_unit,
                'nama' => $b->unit->nama,
            ],
            'transaksi_id' => $b->transaksi_id,
            'tanggal' => $b->tanggal->format('Y-m-d'),
            'akun' => $b->akun,
            'debit' => (float) $b->debit,
            'kredit' => (float) $b->kredit,
        ]);

        return response()->json($paginator);
    }
}
