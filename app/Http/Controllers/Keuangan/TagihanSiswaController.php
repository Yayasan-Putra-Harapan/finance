<?php

namespace App\Http\Controllers\Keuangan;

use App\Http\Controllers\Concerns\FlashesToast;
use App\Http\Controllers\Concerns\MencatatUang;
use App\Http\Controllers\Concerns\ResolvesMasterData;
use App\Http\Controllers\Concerns\ScopesToUnit;
use App\Http\Controllers\Controller;
use App\Models\Anggaran;
use App\Models\KasBankAccount;
use App\Models\MetodePembayaran;
use App\Models\Siswa;
use App\Models\TagihanSiswa;
use App\Models\Transaksi;
use App\Models\Unit;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class TagihanSiswaController extends Controller
{
    use FlashesToast, MencatatUang, ResolvesMasterData, ScopesToUnit;

    public function index(Request $request): Response
    {
        $unitId = $this->resolveUnitId($request);
        $cari = $request->string('cari')->trim()->toString();
        $status = $request->string('status')->toString();
        $hariIni = now('Asia/Jakarta')->toDateString();

        $terfilter = TagihanSiswa::query()
            ->when($unitId, fn ($q) => $q->where('unit_id', $unitId))
            ->when($cari, fn ($q) => $q->whereAny(['nama_siswa', 'kode_siswa', 'periode'], 'like', "%{$cari}%"))
            ->when($status === 'lunas', fn ($q) => $q->where('status', 'lunas'))
            ->when(in_array($status, ['belum', 'lewat'], true), fn ($q) => $q->where('status', '!=', 'lunas'))
            ->when($status === 'lewat', fn ($q) => $q->whereDate('jatuh_tempo', '<', $hariIni));
        $belum = (clone $terfilter)->where('status', '!=', 'lunas');
        $lewat = (clone $belum)->whereDate('jatuh_tempo', '<', $hariIni);

        return Inertia::render('keuangan/tagihan-siswa/index', [
            'tagihans' => (clone $terfilter)
                ->with('unit:id,nama')
                ->orderByDesc('jatuh_tempo')->orderByDesc('id')
                ->paginate(25)->withQueryString(),
            'ringkasan' => [
                'piutang' => (float) $belum->sum('sisa_tagihan'),
                'jumlah_belum' => $belum->count(),
                'lewat' => (float) $lewat->sum('sisa_tagihan'),
                'jumlah_lewat' => $lewat->count(),
                'ditagihkan' => (float) (clone $terfilter)->sum('nominal'),
                'sisa' => (float) (clone $terfilter)->sum('sisa_tagihan'),
            ],
            'filter' => ['cari' => $cari, 'status' => $status],
            'jumlahSiswa' => Siswa::query()->where('siswa.status_aktif', true)
                ->join('units', 'units.kode_unit', '=', 'siswa.kode_unit')
                ->selectRaw('units.id as unit_id, count(*) as jumlah')->groupBy('units.id')->pluck('jumlah', 'unit_id'),
            'units' => $this->unitTerlihat($request),
            'kasBankAccounts' => KasBankAccount::query()->when($unitId, fn ($q) => $q->where('unit_id', $unitId))->get(['id', 'nama', 'unit_id']),
            'metodePembayarans' => MetodePembayaran::query()->where('aktif', true)->get(['id', 'nama']),
            'filterUnitId' => $unitId,
            'siswas' => Siswa::query()->where('status_aktif', true)
                ->when($unitId, fn ($q) => $q->where('kode_unit', Unit::query()->find($unitId)?->kode_unit))
                ->orderBy('kode_siswa')->get(['kode_siswa', 'nama_siswa']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'unit_id' => ['required', 'exists:units,id'],
            'kode_siswa' => ['required', 'string', 'max:50'],
            'nama_siswa' => ['nullable', 'string', 'max:255'],
            'jenis_tagihan' => ['required', 'in:spp,uang_pangkal,boarding_fee,kegiatan'],
            'periode' => ['required', 'string', 'max:50'],
            'nominal' => ['required', 'numeric', 'min:1', 'max:9999999999999'],
            'jatuh_tempo' => ['required', 'date'],
        ]);

        $this->authorizeUnit($request, (int) $data['unit_id']);
        $data['nama_siswa'] = $this->namaDariMaster(Siswa::class, (int) $data['unit_id'], $data['kode_siswa'], $data['nama_siswa'] ?? null, 'kode_siswa');

        $this->antrePerUnit((int) $data['unit_id'], function () use ($data): void {
            $this->tolakTagihanGanda($data);

            TagihanSiswa::query()->create([
                ...$data,
                'sisa_tagihan' => $data['nominal'],
                'status' => 'belum_bayar',
            ]);
        });
        $this->toastSuccess('Tagihan siswa berhasil ditambahkan.');

        return back(fallback: route('keuangan.tagihan-siswa.index'));
    }

    /**
     * @param  array<string, mixed>  $data
     */
    private function tolakTagihanGanda(array $data, ?int $kecuali = null): void
    {
        if (TagihanSiswa::sudahAda((int) $data['unit_id'], $data['kode_siswa'], $data['jenis_tagihan'], $data['periode'], $kecuali)) {
            throw ValidationException::withMessages(['periode' => 'Tagihan jenis ini untuk siswa dan periode tersebut sudah ada.']);
        }
    }

    /**
     * Field deskriptif selalu bisa diubah. Nominal hanya bisa diubah selama belum ada
     * pembayaran (status masih belum_bayar) agar tidak merusak sisa_tagihan yang sudah berjalan.
     */
    /** Tagihan yang sama untuk semua siswa aktif di satu unit; yang sudah punya dilewati. */
    public function massal(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'unit_id' => ['required', 'exists:units,id'],
            'jenis_tagihan' => ['required', 'in:spp,uang_pangkal,boarding_fee,kegiatan'],
            'periode' => ['required', 'date_format:Y-m'],
            'nominal' => ['required', 'numeric', 'min:1', 'max:9999999999999'],
            'jatuh_tempo' => ['required', 'date'],
        ]);

        $unit = Unit::query()->findOrFail((int) $data['unit_id']);
        $this->authorizeUnit($request, $unit->id);

        $jumlah = DB::transaction(function () use ($unit, $data): int {
            // Unit dikunci supaya klik ganda tidak menagih dua kali.
            Unit::query()->whereKey($unit->id)->lockForUpdate()->first();

            $sudahDitagih = TagihanSiswa::query()
                ->where('unit_id', $unit->id)
                ->where('jenis_tagihan', $data['jenis_tagihan'])
                ->where('periode', $data['periode'])
                ->pluck('kode_siswa');

            $baris = Siswa::query()->where('status_aktif', true)->where('kode_unit', $unit->kode_unit)->get()
                ->whereNotIn('kode_siswa', $sudahDitagih)
                ->map(fn (Siswa $siswa) => [
                    ...$data,
                    'kode_siswa' => $siswa->kode_siswa,
                    'nama_siswa' => $siswa->nama_siswa,
                    'sisa_tagihan' => $data['nominal'],
                    'status' => 'belum_bayar',
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);

            $baris->chunk(500)->each(fn ($potongan) => TagihanSiswa::query()->insert($potongan->values()->all()));

            return $baris->count();
        });

        $jumlah > 0
            ? $this->toastSuccess("{$jumlah} tagihan dibuat untuk {$unit->nama}.")
            : $this->toastError('Tidak ada tagihan dibuat: semua siswa aktif sudah ditagih, atau data siswa unit ini belum tersinkron.');

        return back(fallback: route('keuangan.tagihan-siswa.index'));
    }

    public function update(Request $request, TagihanSiswa $tagihanSiswa): RedirectResponse
    {
        $this->authorizeUnit($request, $tagihanSiswa->unit_id);

        $data = $request->validate([
            'kode_siswa' => ['required', 'string', 'max:50'],
            'nama_siswa' => ['required', 'string', 'max:255'],
            'jenis_tagihan' => ['required', 'in:spp,uang_pangkal,boarding_fee,kegiatan'],
            'periode' => ['required', 'string', 'max:50'],
            'nominal' => ['required', 'numeric', 'min:1', 'max:9999999999999'],
            'jatuh_tempo' => ['required', 'date'],
        ]);

        // Data lama yang kodenya tidak diubah tetap bisa disimpan.
        if ($data['kode_siswa'] !== $tagihanSiswa->kode_siswa) {
            $data['nama_siswa'] = $this->namaDariMaster(Siswa::class, $tagihanSiswa->unit_id, $data['kode_siswa'], $data['nama_siswa'], 'kode_siswa');
        }

        $this->tolakTagihanGanda([...$data, 'unit_id' => $tagihanSiswa->unit_id], $tagihanSiswa->id);

        if ($tagihanSiswa->status === 'belum_bayar') {
            $data['sisa_tagihan'] = $data['nominal'];
        } else {
            unset($data['nominal']);
        }

        $tagihanSiswa->update($data);
        $this->toastSuccess('Tagihan siswa berhasil diperbarui.');

        return back(fallback: route('keuangan.tagihan-siswa.index'));
    }

    /**
     * Catat pembayaran tagihan siswa: membuat transaksi pemasukan dan mengurangi sisa tagihan
     * (ditangani otomatis oleh TransaksiObserver).
     */
    public function bayar(Request $request, TagihanSiswa $tagihanSiswa): RedirectResponse
    {
        $this->authorizeUnit($request, $tagihanSiswa->unit_id);

        $data = $request->validate([
            'nominal' => ['required', 'numeric', 'min:0.01', 'max:'.$tagihanSiswa->sisa_tagihan],
            'kas_bank_account_id' => ['required', $this->kasMilikUnit($tagihanSiswa->unit_id)],
            'metode_pembayaran_id' => ['nullable', 'exists:metode_pembayarans,id'],
            'tanggal' => self::ATURAN_TANGGAL,
        ], [
            'nominal.max' => 'Paling banyak Rp '.number_format((float) $tagihanSiswa->sisa_tagihan, 0, ',', '.').', sesuai sisa tagihan.',
        ]);

        $kategori = TagihanSiswa::KATEGORI[$tagihanSiswa->jenis_tagihan] ?? 'Tagihan Siswa';

        // Hubungkan ke RAB pemasukan yang berlaku agar pembayaran ikut realisasi.
        $anggaran = Anggaran::query()
            ->where('unit_id', $tagihanSiswa->unit_id)
            ->where('jenis', 'pemasukan')
            ->where('status', 'disetujui')
            ->where('kategori', $kategori)
            ->whereDate('periode_mulai', '<=', $data['tanggal'])
            ->whereDate('periode_selesai', '>=', $data['tanggal'])
            ->first();

        $this->catatUang((int) $data['kas_bank_account_id'], function () use ($request, $tagihanSiswa, $anggaran, $kategori, $data): void {
            // Dikunci dan dibaca ulang supaya dua pembayaran bersamaan tidak melebihi sisa tagihan.
            $sisa = (float) TagihanSiswa::query()->lockForUpdate()->findOrFail($tagihanSiswa->id)->sisa_tagihan;

            if ((float) $data['nominal'] > $sisa) {
                throw ValidationException::withMessages(['nominal' => 'Nominal melebihi sisa tagihan. Muat ulang halaman.']);
            }

            Transaksi::query()->create([
                'unit_id' => $tagihanSiswa->unit_id,
                'anggaran_id' => $anggaran?->id,
                'tagihan_siswa_id' => $tagihanSiswa->id,
                'kas_bank_account_id' => $data['kas_bank_account_id'],
                'metode_pembayaran_id' => $data['metode_pembayaran_id'] ?? null,
                'created_by' => $request->user()->id,
                'jenis' => 'masuk',
                'kategori' => $kategori,
                'nominal' => $data['nominal'],
                'tanggal' => $data['tanggal'],
                'keterangan' => "Pembayaran {$tagihanSiswa->jenis_tagihan} - {$tagihanSiswa->nama_siswa} ({$tagihanSiswa->kode_siswa})",
            ]);
        });
        $this->toastSuccess('Pembayaran berhasil dicatat.');

        return back(fallback: route('keuangan.tagihan-siswa.index'));
    }

    public function destroy(Request $request, TagihanSiswa $tagihanSiswa): RedirectResponse
    {
        $this->authorizeUnit($request, $tagihanSiswa->unit_id);

        if ($tagihanSiswa->transaksis()->exists()) {
            $this->toastError('Tagihan yang sudah dibayar tidak bisa dihapus. Hapus dulu transaksi pembayarannya.');

            return back(fallback: route('keuangan.tagihan-siswa.index'));
        }

        $tagihanSiswa->delete();
        $this->toastSuccess('Tagihan siswa berhasil dihapus.');

        return back(fallback: route('keuangan.tagihan-siswa.index'));
    }
}
