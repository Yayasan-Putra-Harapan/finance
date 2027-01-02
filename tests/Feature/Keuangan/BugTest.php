<?php

namespace Tests\Feature\Keuangan;

use App\Models\Anggaran;
use App\Models\KasBankAccount;
use App\Models\Penggajian;
use App\Models\Transaksi;
use App\Models\Unit;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** Kasus yang dulu merusak data atau menampilkan halaman error. */
class BugTest extends TestCase
{
    use RefreshDatabase;

    private Unit $unit;

    private User $bendahara;

    private KasBankAccount $kas;

    private KasBankAccount $bank;

    protected function setUp(): void
    {
        parent::setUp();

        $this->unit = Unit::query()->create(['kode_unit' => 'U1', 'nama' => 'Unit Satu', 'jenjang' => 'SD']);
        $this->bendahara = User::factory()->role(User::ROLE_BENDAHARA_UNIT, $this->unit->id)->create();
        $this->kas = KasBankAccount::query()->create(['unit_id' => $this->unit->id, 'nama' => 'Kas', 'jenis' => 'kas', 'saldo' => 0]);
        $this->bank = KasBankAccount::query()->create(['unit_id' => $this->unit->id, 'nama' => 'Bank', 'jenis' => 'bank', 'saldo' => 0]);
    }

    private function catat(string $jenis, int $nominal): Transaksi
    {
        return Transaksi::query()->create([
            'unit_id' => $this->unit->id, 'created_by' => $this->bendahara->id, 'kas_bank_account_id' => $this->kas->id, 'jenis' => $jenis,
            'kategori' => 'Operasional', 'nominal' => $nominal, 'tanggal' => today()->toDateString(),
        ]);
    }

    private function rab(string $status = 'diajukan', int $pagu = 1_000_000): Anggaran
    {
        return Anggaran::query()->create([
            'unit_id' => $this->unit->id, 'jenis' => 'pengeluaran', 'kategori' => 'Operasional', 'pagu' => $pagu,
            'periode_mulai' => now()->startOfYear(), 'periode_selesai' => now()->endOfYear(), 'status' => $status,
        ]);
    }

    /** @return array<string, mixed> */
    private function gaji(array $ubah = []): array
    {
        return [
            'unit_id' => $this->unit->id, 'kode_pegawai' => 'G-1', 'nama_pegawai' => 'Budi', 'periode' => '2026-10',
            'gaji_pokok' => 1_000_000, 'tunjangan' => 0, 'potongan' => 0, ...$ubah,
        ];
    }

    public function test_menghapus_pemasukan_yang_uangnya_sudah_dipakai_ditolak(): void
    {
        $masuk = $this->catat('masuk', 1000);
        $this->catat('keluar', 800);

        $this->actingAs($this->bendahara)->delete(route('keuangan.transaksi.destroy', $masuk));

        $this->assertEquals(200, $this->kas->fresh()->saldo);
        $this->assertModelExists($masuk);
    }

    public function test_memindahkan_pemasukan_ke_akun_lain_tidak_membuat_akun_lama_minus(): void
    {
        $masuk = $this->catat('masuk', 1000);
        $this->catat('keluar', 800);

        $this->actingAs($this->bendahara)->put(route('keuangan.transaksi.update', $masuk), [
            'kas_bank_account_id' => $this->bank->id, 'kategori' => 'Operasional', 'nominal' => 1000, 'tanggal' => today()->toDateString(),
        ])->assertSessionHasErrors('kas_bank_account_id');

        $this->assertEquals(200, $this->kas->fresh()->saldo);
        $this->assertEquals(0, $this->bank->fresh()->saldo);
    }

    public function test_memindahkan_pengeluaran_ke_akun_lain_tetap_bisa(): void
    {
        $this->bank->update(['saldo' => 500]);
        $this->catat('masuk', 1000);
        $keluar = $this->catat('keluar', 300);

        $this->actingAs($this->bendahara)->put(route('keuangan.transaksi.update', $keluar), [
            'kas_bank_account_id' => $this->bank->id, 'kategori' => 'Operasional', 'nominal' => 400, 'tanggal' => today()->toDateString(),
        ])->assertSessionHasNoErrors();

        $this->assertEquals(1000, $this->kas->fresh()->saldo);
        $this->assertEquals(100, $this->bank->fresh()->saldo);
    }

    public function test_potongan_melebihi_gaji_ditolak(): void
    {
        $this->actingAs($this->bendahara)->post(route('keuangan.penggajian.store'), $this->gaji(['potongan' => 2_000_000]))
            ->assertSessionHasErrors('potongan');

        $gaji = Penggajian::query()->create([...$this->gaji(), 'total_gaji' => 1_000_000, 'status' => 'draft']);
        $this->put(route('keuangan.penggajian.update', $gaji), $this->gaji(['potongan' => 2_000_000]))->assertSessionHasErrors('potongan');

        $this->assertEquals(1_000_000, $gaji->fresh()->total_gaji);
    }

    public function test_gaji_bernilai_nol_atau_minus_tidak_bisa_dibayar(): void
    {
        $gaji = Penggajian::query()->create([...$this->gaji(), 'total_gaji' => -500, 'status' => 'draft']);

        $this->actingAs($this->bendahara)->post(route('keuangan.penggajian.bayar', $gaji), [
            'kas_bank_account_id' => $this->kas->id, 'tanggal_bayar' => today()->toDateString(),
        ]);

        $this->assertEquals(0, $this->kas->fresh()->saldo);
        $this->assertSame('draft', $gaji->fresh()->status);
    }

    public function test_gaji_ganda_untuk_pegawai_dan_bulan_yang_sama_ditolak(): void
    {
        $this->actingAs($this->bendahara)->post(route('keuangan.penggajian.store'), $this->gaji())->assertSessionHasNoErrors();
        $this->post(route('keuangan.penggajian.store'), $this->gaji())->assertSessionHasErrors('periode');
        $this->post(route('keuangan.penggajian.store'), $this->gaji(['periode' => '2026-11']))->assertSessionHasNoErrors();

        $this->assertSame(2, Penggajian::query()->count());

        $kedua = Penggajian::query()->where('periode', '2026-11')->firstOrFail();
        $this->put(route('keuangan.penggajian.update', $kedua), $this->gaji(['periode' => '2026-11', 'tunjangan' => 5]))->assertSessionHasNoErrors();
        $this->put(route('keuangan.penggajian.update', $kedua), $this->gaji())->assertSessionHasErrors('periode');
    }

    public function test_halaman_peringatan_terbuka_setelah_rab_baru_disetujui(): void
    {
        $pimpinan = User::factory()->role(User::ROLE_PIMPINAN_YAYASAN)->create();
        $rab = $this->rab();

        $this->actingAs($pimpinan)->post(route('keuangan.anggaran.approve', $rab));
        $this->assertSame('aman', $rab->fresh()->status_ews);

        $this->get(route('keuangan.laporan.dashboard-ews'))->assertOk();
        $this->get(route('keuangan.laporan.dashboard-ews.export'))->assertOk()->streamedContent();
    }

    public function test_status_ikut_berubah_setelah_batas_peringatan_diubah(): void
    {
        $admin = User::factory()->role(User::ROLE_ADMIN)->create();
        $rab = $this->rab('disetujui', 1_000_000);
        Transaksi::query()->create([
            'unit_id' => $this->unit->id, 'created_by' => $this->bendahara->id, 'anggaran_id' => $rab->id, 'jenis' => 'keluar',
            'kategori' => 'Operasional', 'nominal' => 50_000, 'tanggal' => today()->toDateString(),
        ]);
        $this->assertSame('aman', $rab->fresh()->status_ews);

        $this->actingAs($admin)->put(route('keuangan.ews-setting.update'), [
            'batas_waspada' => 0.01, 'batas_kritis' => 50, 'batas_melebihi' => 60,
        ])->assertSessionHasNoErrors();

        $this->assertSame('waspada', $rab->fresh()->status_ews);
    }

    public function test_angka_terlalu_besar_ditolak_dengan_pesan(): void
    {
        $besar = 99_999_999_999_999_999;

        $this->actingAs($this->bendahara)->post(route('keuangan.transaksi.store'), [
            'unit_id' => $this->unit->id, 'jenis' => 'masuk', 'kategori' => 'SPP', 'nominal' => $besar, 'tanggal' => today()->toDateString(),
        ])->assertSessionHasErrors('nominal');
        $this->post(route('keuangan.anggaran.store'), [
            'unit_id' => $this->unit->id, 'jenis' => 'pengeluaran', 'kategori' => 'X', 'pagu' => $besar,
            'periode_mulai' => '2026-01-01', 'periode_selesai' => '2026-12-31',
        ])->assertSessionHasErrors('pagu');
        $this->post(route('keuangan.penggajian.store'), $this->gaji(['gaji_pokok' => $besar]))->assertSessionHasErrors('gaji_pokok');
    }

    public function test_transaksi_tanggal_besok_ditolak(): void
    {
        $this->actingAs($this->bendahara)->post(route('keuangan.transaksi.store'), [
            'unit_id' => $this->unit->id, 'jenis' => 'masuk', 'kategori' => 'SPP', 'nominal' => 1000, 'tanggal' => today()->addDay()->toDateString(),
        ])->assertSessionHasErrors('tanggal');
    }

    public function test_alamat_dengan_tanggal_salah_tidak_membuat_halaman_error(): void
    {
        $this->actingAs($this->bendahara)->get('/keuangan/transaksi?dari=abc&sampai=xyz')->assertOk();
    }

    private function matikanEmail(): void
    {
        config(['mail.default' => 'smtp', 'mail.mailers.smtp.host' => '127.0.0.1', 'mail.mailers.smtp.port' => 1]);
    }

    public function test_server_email_mati_tidak_menggagalkan_persetujuan_rab(): void
    {
        $this->matikanEmail();
        $pimpinan = User::factory()->role(User::ROLE_PIMPINAN_YAYASAN)->create();
        $rab = $this->rab('draft');

        $this->actingAs($this->bendahara)->post(route('keuangan.anggaran.ajukan', $rab))->assertRedirect();
        $this->actingAs($pimpinan)->post(route('keuangan.anggaran.approve', $rab))->assertRedirect();

        $this->assertSame('disetujui', $rab->fresh()->status);
        $this->assertSame(1, $pimpinan->notifications()->count());
        $this->assertSame(1, $this->bendahara->notifications()->count());
    }

    public function test_server_email_mati_tidak_menggagalkan_pencatatan_pengeluaran(): void
    {
        $this->matikanEmail();
        $pimpinan = User::factory()->role(User::ROLE_PIMPINAN_YAYASAN)->create();
        $this->kas->update(['saldo' => 5_000_000]);
        $rab = $this->rab('disetujui');

        $this->actingAs($this->bendahara)->post(route('keuangan.transaksi.store'), [
            'unit_id' => $this->unit->id, 'anggaran_id' => $rab->id, 'kas_bank_account_id' => $this->kas->id, 'jenis' => 'keluar',
            'kategori' => 'Operasional', 'nominal' => 2_000_000, 'tanggal' => today()->toDateString(),
        ])->assertRedirect();

        $this->assertEquals(3_000_000, $this->kas->fresh()->saldo);
        $this->assertSame('melebihi_anggaran', $rab->fresh()->status_ews);
        $this->assertSame(1, $pimpinan->notifications()->count());
    }

    public function test_akun_yang_dipulihkan_tidak_terkunci_oleh_2fa_lama(): void
    {
        $admin = User::factory()->role(User::ROLE_ADMIN)->create();
        $this->bendahara->forceFill(['two_factor_secret' => 'x', 'two_factor_recovery_codes' => 'x', 'two_factor_confirmed_at' => now()])->save();
        $this->bendahara->delete();

        $this->actingAs($admin)->post(route('keuangan.users.store'), [
            'name' => 'Baru', 'email' => $this->bendahara->email, 'password' => 'rahasia-123', 'role' => 'bendahara_unit', 'unit_id' => $this->unit->id,
        ])->assertSessionHasNoErrors();

        $this->assertNull($this->bendahara->fresh()->two_factor_secret);
    }

    public function test_menu_laporan_saat_belum_ada_unit_mengarah_ke_halaman_unit(): void
    {
        $admin = User::factory()->role(User::ROLE_ADMIN)->create();
        Unit::query()->delete();

        foreach (['keuangan.laporan.pilih-unit', 'keuangan.laporan.pilih-proyeksi'] as $rute) {
            $this->actingAs($admin)->get(route($rute))->assertRedirect(route('keuangan.units.index'));
        }
    }

    public function test_daftar_rab_dan_ringkasannya_bisa_disaring_per_tahun(): void
    {
        $lama = $this->rab('disetujui', 3_000_000);
        $lama->update(['periode_mulai' => '2025-01-01', 'periode_selesai' => '2025-12-31']);
        $baru = $this->rab('disetujui', 1_000_000);
        $baru->update(['periode_mulai' => '2026-07-01', 'periode_selesai' => '2027-06-30']);

        $this->actingAs($this->bendahara)->get(route('keuangan.anggaran.index'))
            ->assertInertia(fn ($p) => $p->where('ringkasan.pagu', 4_000_000)->where('filter.tahun', null)->where('daftarTahun', [2027, 2026, 2025]));
        $this->get(route('keuangan.anggaran.index', ['tahun' => 2025]))
            ->assertInertia(fn ($p) => $p->where('ringkasan.pagu', 3_000_000)->has('anggarans.data', 1)->where('filter.tahun', 2025));
        $this->get(route('keuangan.anggaran.index', ['tahun' => 2027]))
            ->assertInertia(fn ($p) => $p->where('ringkasan.pagu', 1_000_000));
        $this->get(route('keuangan.anggaran.index', ['tahun' => 'abc']))->assertOk();
    }
}
