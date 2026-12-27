<?php

namespace Tests\Feature\Keuangan;

use App\Models\Anggaran;
use App\Models\HutangVendor;
use App\Models\KasBankAccount;
use App\Models\Penggajian;
use App\Models\Siswa;
use App\Models\TagihanSiswa;
use App\Models\Transaksi;
use App\Models\Unit;
use App\Models\User;
use App\Models\Vendor;
use App\Services\EwsService;
use App\Services\SesService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class IntegritasKeuanganTest extends TestCase
{
    use RefreshDatabase;

    private Unit $a;

    private Unit $b;

    private User $bendahara;

    private KasBankAccount $kasA;

    private KasBankAccount $kasB;

    protected function setUp(): void
    {
        parent::setUp();

        $this->travelTo('2026-06-15 10:00:00');
        $this->a = Unit::query()->create(['kode_unit' => 'A', 'nama' => 'Unit A', 'jenjang' => 'SD']);
        $this->b = Unit::query()->create(['kode_unit' => 'B', 'nama' => 'Unit B', 'jenjang' => 'SMP']);
        $this->bendahara = User::factory()->create(['role' => 'bendahara_unit', 'unit_id' => $this->a->id]);
        $this->kasA = KasBankAccount::query()->create(['unit_id' => $this->a->id, 'nama' => 'Kas A', 'jenis' => 'kas', 'saldo' => 1000]);
        $this->kasB = KasBankAccount::query()->create(['unit_id' => $this->b->id, 'nama' => 'Kas B', 'jenis' => 'kas', 'saldo' => 1000]);
        $this->actingAs($this->bendahara);
    }

    private function saldo(KasBankAccount $kas): float
    {
        return (float) $kas->fresh()->saldo;
    }

    private function gaji(): Penggajian
    {
        return Penggajian::query()->create(['unit_id' => $this->a->id, 'nama_pegawai' => 'X', 'periode' => '2026-06', 'gaji_pokok' => 100, 'tunjangan' => 0, 'potongan' => 0, 'total_gaji' => 100, 'status' => 'draft']);
    }

    private function rab(array $isi = []): Anggaran
    {
        return Anggaran::query()->create([
            'unit_id' => $this->a->id, 'jenis' => 'pengeluaran', 'kategori' => 'Operasional', 'pagu' => 12000,
            'periode_mulai' => '2026-01-01', 'periode_selesai' => '2026-12-31', 'status' => 'disetujui', ...$isi,
        ]);
    }

    private function transaksi(array $isi = []): array
    {
        return ['unit_id' => $this->a->id, 'jenis' => 'keluar', 'kategori' => 'Operasional', 'nominal' => 400, 'tanggal' => '2026-06-10', ...$isi];
    }

    private function tagihan(array $isi = []): TagihanSiswa
    {
        return TagihanSiswa::query()->create([
            'unit_id' => $this->a->id, 'kode_siswa' => 'S1', 'nama_siswa' => 'N', 'jenis_tagihan' => 'spp', 'periode' => '2026-06',
            'nominal' => 500, 'sisa_tagihan' => 500, 'status' => 'belum_bayar', 'jatuh_tempo' => '2026-06-10', ...$isi,
        ]);
    }

    public function test_gaji_dan_hutang_tidak_bisa_dibayar_dua_kali(): void
    {
        $gaji = $this->gaji();
        $vendor = Vendor::query()->create(['nama' => 'V']);
        $hutang = HutangVendor::query()->create(['unit_id' => $this->a->id, 'vendor_id' => $vendor->id, 'deskripsi' => 'd', 'nominal' => 200, 'jatuh_tempo' => '2026-06-01', 'status' => 'belum_lunas']);

        foreach ([1, 2] as $_) {
            $this->post(route('keuangan.penggajian.bayar', $gaji), ['kas_bank_account_id' => $this->kasA->id, 'tanggal_bayar' => '2026-06-15'])->assertRedirect();
            $this->post(route('keuangan.hutang-vendor.lunas', $hutang), ['kas_bank_account_id' => $this->kasA->id, 'tanggal_lunas' => '2026-06-15'])->assertRedirect();
        }

        $this->assertSame(2, Transaksi::query()->count());
        $this->assertSame(700.0, $this->saldo($this->kasA));
    }

    public function test_menghapus_transaksi_pembayaran_membatalkan_status_lunas(): void
    {
        $tagihan = $this->tagihan();
        $gaji = $this->gaji();

        $this->post(route('keuangan.tagihan-siswa.bayar', $tagihan), ['nominal' => 200, 'kas_bank_account_id' => $this->kasA->id, 'tanggal' => '2026-06-15']);
        $this->post(route('keuangan.tagihan-siswa.bayar', $tagihan), ['nominal' => 300, 'kas_bank_account_id' => $this->kasA->id, 'tanggal' => '2026-06-15']);
        $this->post(route('keuangan.penggajian.bayar', $gaji), ['kas_bank_account_id' => $this->kasA->id, 'tanggal_bayar' => '2026-06-15']);
        $this->assertSame('lunas', $tagihan->fresh()->status);

        // Yang sudah dibayar tidak bisa dihapus langsung.
        $this->delete(route('keuangan.tagihan-siswa.destroy', $tagihan));
        $this->delete(route('keuangan.penggajian.destroy', $gaji));
        $this->assertModelExists($tagihan);
        $this->assertModelExists($gaji);

        [$satu, $dua, $bayarGaji] = Transaksi::query()->orderBy('id')->get()->all();

        $this->delete(route('keuangan.transaksi.destroy', $dua));
        $this->assertSame(['sebagian', '300.00'], [$tagihan->fresh()->status, $tagihan->fresh()->sisa_tagihan]);

        $this->delete(route('keuangan.transaksi.destroy', $satu));
        $this->assertSame(['belum_bayar', '500.00'], [$tagihan->fresh()->status, $tagihan->fresh()->sisa_tagihan]);

        $this->delete(route('keuangan.transaksi.destroy', $bayarGaji));
        $this->assertSame(['draft', null], [$gaji->fresh()->status, $gaji->fresh()->tanggal_bayar]);
        $this->assertSame(1000.0, $this->saldo($this->kasA));
    }

    public function test_kas_dan_rab_unit_lain_ditolak(): void
    {
        $rabLain = $this->rab(['unit_id' => $this->b->id]);
        $rabDraft = $this->rab(['status' => 'draft']);

        $this->post(route('keuangan.transaksi.store'), $this->transaksi(['kas_bank_account_id' => $this->kasB->id]))->assertSessionHasErrors('kas_bank_account_id');
        $this->post(route('keuangan.transaksi.store'), $this->transaksi(['anggaran_id' => $rabLain->id]))->assertSessionHasErrors('anggaran_id');
        $this->post(route('keuangan.transaksi.store'), $this->transaksi(['anggaran_id' => $rabDraft->id]))->assertSessionHasErrors('anggaran_id');
        $this->post(route('keuangan.penggajian.bayar', $this->gaji()), ['kas_bank_account_id' => $this->kasB->id, 'tanggal_bayar' => '2026-06-15'])->assertSessionHasErrors('kas_bank_account_id');
        $this->post(route('keuangan.tagihan-siswa.bayar', $this->tagihan()), ['nominal' => 1, 'kas_bank_account_id' => $this->kasB->id, 'tanggal' => '2026-06-15'])->assertSessionHasErrors('kas_bank_account_id');

        $this->assertSame(0, Transaksi::query()->count());
        $this->assertSame(1000.0, $this->saldo($this->kasB));
    }

    public function test_saldo_minus_dan_tanggal_masa_depan_ditolak_tanpa_sisa_catatan(): void
    {
        $this->post(route('keuangan.transaksi.store'), $this->transaksi(['nominal' => 1001, 'kas_bank_account_id' => $this->kasA->id]))->assertSessionHasErrors('kas_bank_account_id');
        $this->post(route('keuangan.transaksi.store'), $this->transaksi(['tanggal' => '2099-12-01']))->assertSessionHasErrors('tanggal');

        $this->assertSame(0, Transaksi::query()->count());
        $this->assertDatabaseCount('buku_besars', 0);
        $this->assertSame(1000.0, $this->saldo($this->kasA));

        $this->post(route('keuangan.transaksi.store'), $this->transaksi(['kas_bank_account_id' => $this->kasA->id]));
        $this->delete(route('keuangan.kas-bank.destroy', $this->kasA));
        $this->assertModelExists($this->kasA);
    }

    public function test_menghapus_akun_tidak_menghapus_transaksinya(): void
    {
        $this->post(route('keuangan.transaksi.store'), $this->transaksi());
        $admin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($admin)->delete(route('keuangan.users.destroy', $this->bendahara))->assertRedirect();
        $this->assertSoftDeleted($this->bendahara);
        $this->assertSame($this->bendahara->name, Transaksi::query()->sole()->creator->name);
        $this->get(route('keuangan.transaksi.riwayat'))->assertOk();

        // Dibuat lagi dengan email yang sama: akun lama dipulihkan.
        $this->post(route('keuangan.users.store'), ['name' => 'Baru', 'email' => $this->bendahara->email, 'password' => 'rahasia-123', 'role' => 'bendahara_unit', 'unit_id' => $this->b->id])->assertSessionHasNoErrors();
        $this->assertSame($this->b->id, $this->bendahara->fresh()->unit_id);

        // Admin terakhir tidak bisa menghapus atau menurunkan dirinya.
        $this->delete(route('profile.destroy'), ['password' => 'password'])->assertSessionHasErrors('password');
        $this->put(route('keuangan.users.update', $admin), ['name' => 'A', 'email' => $admin->email, 'role' => 'pimpinan_yayasan'])->assertSessionHasErrors('role');
    }

    public function test_pembayaran_spp_ikut_realisasi_rab_dan_tagihan_ganda_ditolak(): void
    {
        $rab = $this->rab(['jenis' => 'pemasukan', 'kategori' => 'SPP']);
        $data = ['unit_id' => $this->a->id, 'kode_siswa' => 'S1', 'nama_siswa' => 'N', 'jenis_tagihan' => 'spp', 'periode' => '2026-06', 'nominal' => 500, 'jatuh_tempo' => '2026-06-10'];

        $this->post(route('keuangan.tagihan-siswa.store'), $data)->assertSessionHasNoErrors();
        $this->post(route('keuangan.tagihan-siswa.store'), $data)->assertSessionHasErrors('periode');
        $this->post(route('keuangan.tagihan-siswa.bayar', TagihanSiswa::query()->sole()), ['nominal' => 500, 'kas_bank_account_id' => $this->kasA->id, 'tanggal' => '2026-06-15']);

        $this->assertSame(500.0, $rab->realisasi());
        $this->assertSame('SPP', Transaksi::query()->sole()->kategori);
    }

    public function test_rab_ditolak_bisa_direvisi_dan_rab_disetujui_terkunci(): void
    {
        $rab = $this->rab(['status' => 'diajukan']);
        $isi = ['kategori' => 'Operasional', 'pagu' => 9000, 'periode_mulai' => '2026-01-01', 'periode_selesai' => '2026-12-31'];

        $pimpinan = User::factory()->create(['role' => 'pimpinan_yayasan']);
        $this->actingAs($pimpinan)->post(route('keuangan.anggaran.reject', $rab))->assertSessionHasErrors('alasan_penolakan');
        $this->post(route('keuangan.anggaran.reject', $rab), ['alasan_penolakan' => 'Pagu terlalu besar'])->assertRedirect();
        $this->assertSame('Pagu terlalu besar', $rab->fresh()->alasan_penolakan);

        $this->actingAs($this->bendahara)->put(route('keuangan.anggaran.update', $rab), $isi)->assertRedirect();
        $this->post(route('keuangan.anggaran.ajukan', $rab))->assertRedirect();
        $this->assertSame(['diajukan', '9000.00'], [$rab->fresh()->status, $rab->fresh()->pagu]);

        $this->actingAs($pimpinan)->post(route('keuangan.anggaran.approve', $rab));
        $this->actingAs(User::factory()->create(['role' => 'admin']))
            ->put(route('keuangan.anggaran.update', $rab), [...$isi, 'pagu' => 1])->assertForbidden();
    }

    public function test_ews_tidak_menyala_karena_belanja_kecil_di_hari_pertama(): void
    {
        $rab = $this->rab(['periode_mulai' => '2026-06-15', 'periode_selesai' => '2027-06-14']);
        $this->post(route('keuangan.transaksi.store'), $this->transaksi(['tanggal' => '2026-06-15', 'nominal' => 500, 'anggaran_id' => $rab->id]));
        $this->assertSame(EwsService::STATUS_AMAN, $rab->fresh()->status_ews);

        // Belanja sebulan melebihi jatah sebulan tetap terdeteksi.
        $this->post(route('keuangan.transaksi.store'), $this->transaksi(['tanggal' => '2026-06-15', 'nominal' => 1500, 'anggaran_id' => $rab->id]));
        $this->assertSame(EwsService::STATUS_MELEBIHI, $rab->fresh()->status_ews);
    }

    public function test_ses_mengabaikan_bulan_berjalan(): void
    {
        foreach (['2026-04-10', '2026-05-10', '2026-06-02'] as $tanggal) {
            $this->post(route('keuangan.transaksi.store'), $this->transaksi(['tanggal' => $tanggal]));
        }

        $this->assertSame(['2026-04', '2026-05'], array_keys(app(SesService::class)->deretHistoris($this->a->id, 'Operasional')));
    }

    public function test_tagihan_massal_untuk_siswa_aktif_dan_melewati_yang_sudah_ada(): void
    {
        foreach ([['S1', 'A', true], ['S2', 'A', true], ['S3', 'A', false], ['S4', 'B', true]] as [$kode, $unit, $aktif]) {
            Siswa::query()->create(['kode_siswa' => $kode, 'nama_siswa' => "Nama {$kode}", 'kode_unit' => $unit, 'status_aktif' => $aktif]);
        }
        $this->tagihan();
        $data = ['unit_id' => $this->a->id, 'jenis_tagihan' => 'spp', 'periode' => '2026-06', 'nominal' => 300, 'jatuh_tempo' => '2026-06-20'];

        foreach ([1, 2] as $_) {
            $this->post(route('keuangan.tagihan-siswa.massal'), $data)->assertSessionHasNoErrors();
        }

        $this->assertSame(['S1', 'S2'], TagihanSiswa::query()->orderBy('kode_siswa')->pluck('kode_siswa')->all());
        $this->assertSame(['300.00', 'belum_bayar'], array_values(TagihanSiswa::query()->firstWhere('kode_siswa', 'S2')->only(['sisa_tagihan', 'status'])));
        $this->post(route('keuangan.tagihan-siswa.massal'), [...$data, 'unit_id' => $this->b->id])->assertForbidden();
    }

    public function test_daftar_bisa_dicari_dan_ringkasan_mencakup_semua_halaman(): void
    {
        foreach (range(1, 30) as $i) {
            $this->tagihan(['kode_siswa' => "K{$i}", 'nama_siswa' => $i === 7 ? 'Zahra' : "Siswa {$i}", 'nominal' => 10, 'sisa_tagihan' => 10]);
        }
        $this->tagihan(['unit_id' => $this->b->id, 'nama_siswa' => 'Zahra unit lain']);

        $this->get(route('keuangan.tagihan-siswa.index'))->assertInertia(fn ($page) => $page
            ->has('tagihans.data', 25)->where('tagihans.total', 30)->where('ringkasan.piutang', 300)->where('ringkasan.jumlah_lewat', 30));
        $this->get(route('keuangan.tagihan-siswa.index', ['cari' => 'zahra', 'status' => 'lewat', 'unit_id' => $this->b->id]))
            ->assertInertia(fn ($page) => $page->has('tagihans.data', 1)->where('tagihans.data.0.kode_siswa', 'K7'));

        foreach (['penggajian', 'hutang-vendor', 'anggaran'] as $halaman) {
            $this->get(route("keuangan.{$halaman}.index", ['cari' => 'x', 'status' => 'lunas']))->assertOk();
        }
    }

    public function test_cetak_hanya_untuk_unit_sendiri(): void
    {
        $this->post(route('keuangan.transaksi.store'), $this->transaksi());
        $transaksi = Transaksi::query()->sole();
        $gaji = $this->gaji();

        $this->get(route('keuangan.transaksi.cetak', $transaksi))->assertInertia(fn ($page) => $page->component('cetak/transaksi'));
        $this->get(route('keuangan.penggajian.cetak', $gaji))->assertInertia(fn ($page) => $page->component('cetak/slip-gaji'));

        $this->actingAs(User::factory()->create(['role' => 'bendahara_unit', 'unit_id' => $this->b->id]));
        $this->get(route('keuangan.transaksi.cetak', $transaksi))->assertForbidden()->assertSee('Anda tidak punya akses');
        $this->get(route('keuangan.penggajian.cetak', $gaji))->assertForbidden();
    }

    public function test_pesan_validasi_berbahasa_indonesia(): void
    {
        $this->post(route('keuangan.transaksi.store'), $this->transaksi(['nominal' => '']))
            ->assertSessionHasErrors(['nominal' => 'Nominal wajib diisi.']);
    }
}
