<?php

namespace Tests\Feature;

use App\Models\Anggaran;
use App\Models\KasBankAccount;
use App\Models\TagihanSiswa;
use App\Models\Transaksi;
use App\Models\Unit;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_to_the_login_page()
    {
        $response = $this->get(route('dashboard'));
        $response->assertRedirect(route('login'));
    }

    public function test_authenticated_users_can_visit_the_dashboard()
    {
        $user = User::factory()->role(User::ROLE_ADMIN)->create();
        $this->actingAs($user);

        $response = $this->get(route('dashboard'));
        $response->assertOk();
    }

    public function test_rincian_dashboard_bendahara_unit_hanya_berisi_unitnya()
    {
        [$milik, $lain] = [Unit::query()->create(['kode_unit' => 'A', 'nama' => 'Unit A', 'jenjang' => 'SD']), Unit::query()->create(['kode_unit' => 'B', 'nama' => 'Unit B', 'jenjang' => 'SD'])];

        foreach ([$milik, $lain] as $unit) {
            TagihanSiswa::query()->create([
                'unit_id' => $unit->id, 'kode_siswa' => 'S-1', 'nama_siswa' => 'Siswa', 'jenis_tagihan' => 'spp', 'periode' => '2026-01',
                'nominal' => 500000, 'sisa_tagihan' => 500000, 'status' => 'belum_bayar', 'jatuh_tempo' => today()->subDay(),
            ]);
        }

        $this->actingAs(User::factory()->role(User::ROLE_BENDAHARA_UNIT)->create(['unit_id' => $milik->id]));

        $this->get(route('dashboard'))->assertInertia(
            fn ($page) => $page->has('arusKas', now()->month)->where('kewajiban.tagihanLewat.jumlah', 1)->where('kewajiban.tagihanLewat.total', 500000),
        );
    }

    public function test_kondisi_anggaran_mengurutkan_yang_paling_gawat_dan_membatasi_unit_serta_tahun()
    {
        $this->travelTo('2026-06-15');
        [$a, $b] = [Unit::query()->create(['kode_unit' => 'A', 'nama' => 'Unit A', 'jenjang' => 'SD']), Unit::query()->create(['kode_unit' => 'B', 'nama' => 'Unit B', 'jenjang' => 'SD'])];
        $admin = User::factory()->role(User::ROLE_ADMIN)->create();
        $rab = fn (Unit $unit, string $kategori, string $status, int $tahun = 2026) => Anggaran::query()->create([
            'unit_id' => $unit->id, 'jenis' => 'pengeluaran', 'kategori' => $kategori, 'pagu' => 1000, 'status' => 'disetujui',
            'status_ews' => $status, 'periode_mulai' => "{$tahun}-01-01", 'periode_selesai' => "{$tahun}-12-31",
        ]);
        $rab($a, 'Gaji', 'aman');
        $kritis = $rab($a, 'Operasional', 'kritis');
        $rab($a, 'Gaji', 'melebihi_anggaran', 2025);
        $rab($b, 'Gaji', 'melebihi_anggaran');
        Transaksi::withoutEvents(fn () => Transaksi::query()->create([
            'unit_id' => $a->id, 'anggaran_id' => $kritis->id, 'created_by' => $admin->id,
            'jenis' => 'keluar', 'kategori' => 'Operasional', 'nominal' => 950, 'tanggal' => '2026-06-01',
        ]));

        $this->actingAs($admin)->get(route('dashboard'))->assertInertia(fn ($page) => $page
            ->has('anggaranBerjalan', 3)
            ->where('anggaranBerjalan.0.unit', 'Unit B')
            ->where('anggaranBerjalan.1.status', 'kritis')
            ->where('anggaranBerjalan.1.realisasi', 950)
            ->where('anggaranBerjalan.2.status', 'aman'));

        $this->actingAs(User::factory()->role(User::ROLE_BENDAHARA_UNIT, $a->id)->create())
            ->get(route('dashboard'))->assertInertia(fn ($page) => $page->has('anggaranBerjalan', 2)->where('anggaranBerjalan.0.kategori', 'Operasional'));
    }

    public function test_filter_tahun_memisahkan_arus_kas_dan_kategori()
    {
        $unit = Unit::query()->create(['kode_unit' => 'A', 'nama' => 'Unit A', 'jenjang' => 'SD']);
        $bank = KasBankAccount::query()->create(['unit_id' => $unit->id, 'nama' => 'Bank', 'jenis' => 'bank', 'saldo' => 0]);
        $admin = User::factory()->role(User::ROLE_ADMIN)->create();

        foreach (['2025-03-10', now()->toDateString()] as $tanggal) {
            Transaksi::query()->create([
                'unit_id' => $unit->id, 'kas_bank_account_id' => $bank->id, 'created_by' => $admin->id,
                'jenis' => 'keluar', 'kategori' => 'Gaji', 'nominal' => 1000, 'tanggal' => $tanggal,
            ]);
        }

        $this->actingAs($admin)->get(route('dashboard', ['tahun' => 2025]))->assertInertia(
            fn ($page) => $page->where('tahun', 2025)->has('arusKas', 12)->where('arusKas.2.keluar', 1000)->where('pengeluaranKategori.0.total', 1000)->where('summary.totalPengeluaranBulanIni', 1000),
        );

        $this->get(route('dashboard', ['tahun' => 1900]))->assertInertia(fn ($page) => $page->where('tahun', now()->year));
    }
}
