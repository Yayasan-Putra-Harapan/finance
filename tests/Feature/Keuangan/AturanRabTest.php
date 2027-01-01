<?php

namespace Tests\Feature\Keuangan;

use App\Models\Anggaran;
use App\Models\HutangVendor;
use App\Models\KasBankAccount;
use App\Models\Transaksi;
use App\Models\Unit;
use App\Models\User;
use App\Models\Vendor;
use App\Notifications\RabDiputuskan;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class AturanRabTest extends TestCase
{
    use RefreshDatabase;

    private Unit $unit;

    private User $bendahara;

    private User $pimpinan;

    protected function setUp(): void
    {
        parent::setUp();

        $this->travelTo('2026-12-15 10:00:00');
        $this->unit = Unit::query()->create(['kode_unit' => 'U1', 'nama' => 'Unit Satu', 'jenjang' => 'SD']);
        $this->bendahara = User::factory()->role(User::ROLE_BENDAHARA_UNIT, $this->unit->id)->create();
        $this->pimpinan = User::factory()->role(User::ROLE_PIMPINAN_YAYASAN)->create();
    }

    /** @param array<string, mixed> $ubah
     * @return array<string, mixed> */
    private function dataRab(array $ubah = []): array
    {
        return [
            'unit_id' => $this->unit->id,
            'jenis' => 'pengeluaran',
            'kategori' => 'Operasional',
            'pagu' => 1_000_000,
            'periode_mulai' => '2026-01-01',
            'periode_selesai' => '2026-12-31',
            ...$ubah,
        ];
    }

    /** @param array<string, mixed> $ubah */
    private function rab(array $ubah = []): Anggaran
    {
        return Anggaran::query()->create([...$this->dataRab(), 'status' => 'disetujui', ...$ubah]);
    }

    /** @param array<string, mixed> $ubah
     * @return array<string, mixed> */
    private function dataTransaksi(array $ubah = []): array
    {
        return [
            'unit_id' => $this->unit->id,
            'jenis' => 'keluar',
            'kategori' => 'Operasional',
            'nominal' => 100_000,
            'tanggal' => '2026-06-10',
            ...$ubah,
        ];
    }

    public function test_rab_dengan_kategori_dan_periode_bertumpuk_ditolak(): void
    {
        $this->rab(['status' => 'draft']);

        $this->actingAs($this->bendahara)
            ->post(route('keuangan.anggaran.store'), $this->dataRab(['kategori' => ' operasional ', 'periode_mulai' => '2026-07-01', 'periode_selesai' => '2027-06-30']))
            ->assertSessionHasErrors('kategori');

        $this->assertSame(1, Anggaran::query()->count());
    }

    public function test_rab_yang_berbeda_kategori_jenis_periode_atau_pengganti_yang_ditolak_diterima(): void
    {
        $this->rab();
        $this->rab(['kategori' => 'Gaji', 'status' => 'ditolak']);

        $this->actingAs($this->bendahara);
        foreach ([['kategori' => 'Gaji'], ['jenis' => 'pemasukan'], ['periode_mulai' => '2027-01-01', 'periode_selesai' => '2027-12-31']] as $ubah) {
            $this->post(route('keuangan.anggaran.store'), $this->dataRab($ubah))->assertSessionHasNoErrors();
        }

        $this->assertSame(5, Anggaran::query()->count());
    }

    public function test_ubah_rab_menolak_bentrok_tetapi_tidak_dengan_dirinya_sendiri(): void
    {
        $this->rab();
        $draft = $this->rab(['kategori' => 'Gaji', 'status' => 'draft']);

        $this->actingAs($this->bendahara)
            ->put(route('keuangan.anggaran.update', $draft), $this->dataRab(['kategori' => 'Operasional']))
            ->assertSessionHasErrors('kategori');
        $this->put(route('keuangan.anggaran.update', $draft), $this->dataRab(['kategori' => 'Gaji', 'pagu' => 5]))
            ->assertSessionHasNoErrors();

        $this->assertSame('5.00', $draft->fresh()->pagu);
    }

    public function test_rab_ganda_lama_tidak_bisa_diajukan_atau_disetujui(): void
    {
        $this->rab();
        $ditolak = $this->rab(['status' => 'ditolak']);
        $diajukan = $this->rab(['status' => 'diajukan']);

        $this->actingAs($this->bendahara)->post(route('keuangan.anggaran.ajukan', $ditolak));
        $this->actingAs($this->pimpinan)->post(route('keuangan.anggaran.approve', $diajukan));

        $this->assertSame('ditolak', $ditolak->fresh()->status);
        $this->assertSame('diajukan', $diajukan->fresh()->status);
    }

    public function test_transaksi_ditolak_bila_kategori_atau_tanggal_tidak_sesuai_rab(): void
    {
        $rab = $this->rab();

        $this->actingAs($this->bendahara);
        $this->post(route('keuangan.transaksi.store'), $this->dataTransaksi(['anggaran_id' => $rab->id, 'kategori' => 'Gaji']))
            ->assertSessionHasErrors('anggaran_id');
        $this->post(route('keuangan.transaksi.store'), $this->dataTransaksi(['anggaran_id' => $rab->id, 'tanggal' => '2025-12-31']))
            ->assertSessionHasErrors('anggaran_id');
        $this->assertSame(0, Transaksi::query()->count());

        foreach (['2026-01-01', '2026-12-15'] as $tanggal) {
            $this->post(route('keuangan.transaksi.store'), $this->dataTransaksi(['anggaran_id' => $rab->id, 'tanggal' => $tanggal]))
                ->assertSessionHasNoErrors();
        }
        $this->assertSame(200_000.0, $rab->realisasi());
    }

    public function test_ubah_transaksi_tidak_boleh_keluar_dari_rab_yang_terpasang(): void
    {
        $rab = $this->rab();
        $transaksi = Transaksi::query()->create($this->dataTransaksi(['created_by' => $this->bendahara->id, 'anggaran_id' => $rab->id]));

        $this->actingAs($this->bendahara)
            ->put(route('keuangan.transaksi.update', $transaksi), $this->dataTransaksi(['anggaran_id' => $rab->id, 'tanggal' => '2025-06-10']))
            ->assertSessionHasErrors('anggaran_id');
        $this->put(route('keuangan.transaksi.update', $transaksi), $this->dataTransaksi(['anggaran_id' => $rab->id, 'nominal' => 7]))
            ->assertSessionHasNoErrors();
    }

    public function test_pengeluaran_tanpa_rab_tersimpan_dengan_peringatan_dan_tampil_di_dashboard_ews(): void
    {
        $this->actingAs($this->bendahara)
            ->post(route('keuangan.transaksi.store'), $this->dataTransaksi())
            ->assertInertiaFlash('toast.type', 'warning');
        $this->post(route('keuangan.transaksi.store'), $this->dataTransaksi(['jenis' => 'masuk', 'kategori' => 'SPP']))
            ->assertInertiaFlash('toast.type', 'success');
        $rab = $this->rab();
        $this->post(route('keuangan.transaksi.store'), $this->dataTransaksi(['anggaran_id' => $rab->id]))
            ->assertInertiaFlash('toast.type', 'success');

        $this->get(route('keuangan.laporan.dashboard-ews', ['tahun' => 2026]))
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('tanpaRab.jumlah', 1)
                ->where('tanpaRab.total', 100_000));
        $this->get(route('keuangan.transaksi.index', ['rab' => 'tanpa', 'jenis' => 'keluar']))
            ->assertInertia(fn (AssertableInertia $page) => $page->where('transaksis.total', 1));
    }

    public function test_hutang_vendor_memakai_kategori_rab_dan_menolak_tanggal_di_luar_periode(): void
    {
        $rab = $this->rab();
        $bank = KasBankAccount::query()->create(['unit_id' => $this->unit->id, 'nama' => 'Bank', 'jenis' => 'bank', 'saldo' => 10_000_000]);
        $vendor = Vendor::query()->create(['nama' => 'CV Satu']);
        $hutang = HutangVendor::query()->create([
            'unit_id' => $this->unit->id, 'vendor_id' => $vendor->id, 'deskripsi' => 'ATK', 'nominal' => 50_000, 'jatuh_tempo' => '2026-12-31',
        ]);
        $data = ['kas_bank_account_id' => $bank->id, 'anggaran_id' => $rab->id];

        $this->actingAs($this->bendahara)
            ->post(route('keuangan.hutang-vendor.lunas', $hutang), [...$data, 'tanggal_lunas' => '2025-12-01'])
            ->assertSessionHasErrors('anggaran_id');
        $this->post(route('keuangan.hutang-vendor.lunas', $hutang), [...$data, 'tanggal_lunas' => '2026-12-01'])
            ->assertSessionHasNoErrors();

        $this->assertSame('Operasional', $hutang->fresh()->transaksi->kategori);
    }

    public function test_bendahara_unit_diberi_tahu_saat_rab_disetujui_atau_ditolak(): void
    {
        Notification::fake();
        $unitLain = Unit::query()->create(['kode_unit' => 'U2', 'nama' => 'Unit Dua', 'jenjang' => 'SMP']);
        $bendaharaLain = User::factory()->role(User::ROLE_BENDAHARA_UNIT, $unitLain->id)->create();

        $this->actingAs($this->pimpinan);
        $this->post(route('keuangan.anggaran.approve', $this->rab(['status' => 'diajukan'])));
        $this->post(route('keuangan.anggaran.reject', $this->rab(['kategori' => 'Gaji', 'status' => 'diajukan'])), ['alasan_penolakan' => 'Pagu terlalu besar']);

        Notification::assertSentToTimes($this->bendahara, RabDiputuskan::class, 2);
        Notification::assertSentTo($this->bendahara, RabDiputuskan::class, fn (RabDiputuskan $n) => str_contains($n->toArray($this->bendahara)['message'], 'ditolak: Pagu terlalu besar'));
        Notification::assertNotSentTo($bendaharaLain, RabDiputuskan::class);
    }

    public function test_nominal_nol_negatif_dan_tanggal_kosong_ditolak(): void
    {
        $this->actingAs($this->bendahara);
        foreach ([0, -5] as $nominal) {
            $this->post(route('keuangan.transaksi.store'), $this->dataTransaksi(['nominal' => $nominal]))->assertSessionHasErrors('nominal');
        }
        $this->post(route('keuangan.transaksi.store'), $this->dataTransaksi(['tanggal' => null]))->assertSessionHasErrors('tanggal');

        $this->assertSame(0, Transaksi::query()->count());
    }

    public function test_metode_pembayaran_hanya_dikonfigurasi_admin(): void
    {
        foreach ([$this->bendahara, $this->pimpinan] as $user) {
            $this->actingAs($user)
                ->post(route('keuangan.metode-pembayaran.store'), ['nama' => 'QRIS', 'tipe' => 'manual'])
                ->assertForbidden();
        }
    }

    public function test_menu_laporan_dan_proyeksi_membuka_unit_sendiri(): void
    {
        $unitLain = Unit::query()->create(['kode_unit' => 'U0', 'nama' => 'A Unit', 'jenjang' => 'TK']);

        $this->actingAs($this->bendahara)->get(route('keuangan.laporan.pilih-unit'))->assertRedirect(route('keuangan.laporan.per-unit', $this->unit));
        $this->get(route('keuangan.laporan.pilih-proyeksi'))->assertRedirect(route('keuangan.laporan.proyeksi-ses', $this->unit));
        $this->get(route('keuangan.laporan.per-unit', $this->unit))
            ->assertInertia(fn (AssertableInertia $page) => $page->has('units', 0));

        $admin = User::factory()->role(User::ROLE_ADMIN)->create();
        $this->actingAs($admin)->get(route('keuangan.laporan.pilih-unit'))->assertRedirect(route('keuangan.laporan.per-unit', $unitLain));
        $this->get(route('keuangan.laporan.per-unit', $this->unit))
            ->assertInertia(fn (AssertableInertia $page) => $page->has('units', 2));
        $this->actingAs($this->pimpinan)->get(route('keuangan.laporan.pilih-unit'))->assertForbidden();
    }

    public function test_bendahara_unit_hanya_melihat_unitnya_di_pilihan_unit(): void
    {
        Unit::query()->create(['kode_unit' => 'U2', 'nama' => 'Unit Dua', 'jenjang' => 'SMP']);
        $admin = User::factory()->role(User::ROLE_ADMIN)->create();
        $rute = ['anggaran.index', 'transaksi.index', 'tagihan-siswa.index', 'penggajian.index', 'hutang-vendor.index', 'kas-bank.index', 'laporan.dashboard-ews'];

        foreach ($rute as $nama) {
            $this->actingAs($this->bendahara)->get(route("keuangan.{$nama}"))
                ->assertInertia(fn (AssertableInertia $page) => $page->has('units', 1)->where('units.0.id', $this->unit->id));
            $this->actingAs($admin)->get(route("keuangan.{$nama}"))
                ->assertInertia(fn (AssertableInertia $page) => $page->has('units', 2));
        }
    }

    public function test_laporan_bisa_disaring_per_periode(): void
    {
        foreach (['2026-05-31' => 1, '2026-06-01' => 10, '2026-06-30' => 100, '2026-07-01' => 1000] as $tanggal => $nominal) {
            Transaksi::query()->create($this->dataTransaksi(['created_by' => $this->bendahara->id, 'tanggal' => $tanggal, 'nominal' => $nominal]));
        }
        $periode = ['dari' => '2026-06-01', 'sampai' => '2026-06-30'];
        $admin = User::factory()->role(User::ROLE_ADMIN)->create();

        $this->actingAs($admin);
        foreach ([route('keuangan.laporan.per-unit', [$this->unit, ...$periode]), route('keuangan.laporan.konsolidasi', $periode)] as $url) {
            $this->get($url)->assertInertia(fn (AssertableInertia $page) => $page
                ->where('totalPengeluaran', 110)
                ->where('periode.dari', '2026-06-01')
                ->where('periode.sampai', '2026-06-30'));
        }

        $this->get(route('keuangan.laporan.konsolidasi', ['dari' => 'bukan-tanggal']))->assertSessionHasErrors('dari');
        $this->get(route('keuangan.laporan.konsolidasi', ['dari' => '2026-07-01', 'sampai' => '2026-06-01']))->assertSessionHasErrors('sampai');
    }
}
