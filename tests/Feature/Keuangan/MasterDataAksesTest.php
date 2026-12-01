<?php

namespace Tests\Feature\Keuangan;

use App\Models\Karyawan;
use App\Models\Siswa;
use App\Models\Unit;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MasterDataAksesTest extends TestCase
{
    use RefreshDatabase;

    private function unit(): Unit
    {
        return Unit::query()->create(['kode_unit' => 'SD-01', 'nama' => 'SD', 'jenjang' => 'SD', 'jumlah_siswa' => 0]);
    }

    public function test_pendaftaran_publik_ditutup(): void
    {
        $this->get('/register')->assertNotFound();
        $this->post('/register', ['name' => 'x', 'email' => 'x@y.test', 'password' => 'rahasia-123'])->assertNotFound();
        $this->assertSame(0, User::query()->count());
    }

    public function test_bendahara_tanpa_unit_ditolak(): void
    {
        $user = User::factory()->role(User::ROLE_BENDAHARA_UNIT)->create();

        $this->actingAs($user)->get(route('dashboard'))->assertForbidden();
        $this->actingAs($user)->get(route('keuangan.transaksi.index'))->assertForbidden();
    }

    public function test_daftar_pengguna_hanya_untuk_admin(): void
    {
        $user = User::factory()->role(User::ROLE_BENDAHARA_UNIT, $this->unit()->id)->create();

        $this->actingAs($user)->get(route('keuangan.users.index'))->assertForbidden();
    }

    public function test_nama_siswa_tagihan_diambil_dari_master_data(): void
    {
        $unit = $this->unit();
        $admin = User::factory()->role(User::ROLE_ADMIN)->create();
        Siswa::query()->create(['kode_siswa' => 'S-1', 'nama_siswa' => 'Dari Master', 'kode_unit' => 'SD-01', 'status_aktif' => true]);
        $tagihan = ['unit_id' => $unit->id, 'nama_siswa' => 'Ketikan', 'jenis_tagihan' => 'spp', 'periode' => '2026-12', 'nominal' => 100, 'jatuh_tempo' => '2026-12-10'];

        $this->actingAs($admin)->post(route('keuangan.tagihan-siswa.store'), [...$tagihan, 'kode_siswa' => 'S-9'])
            ->assertSessionHasErrors('kode_siswa');
        $this->actingAs($admin)->post(route('keuangan.tagihan-siswa.store'), [...$tagihan, 'kode_siswa' => 'S-1'])
            ->assertSessionHasNoErrors();

        $this->assertDatabaseHas('tagihan_siswas', ['kode_siswa' => 'S-1', 'nama_siswa' => 'Dari Master']);
    }

    public function test_akun_hanya_untuk_karyawan_master_data(): void
    {
        $admin = User::factory()->role(User::ROLE_ADMIN)->create();
        Karyawan::query()->create(['kode_pegawai' => 'P-1', 'nama_pegawai' => 'Pegawai Resmi', 'email' => 'resmi@y.test', 'status_aktif' => true]);
        $akun = ['password' => 'rahasia-123', 'role' => User::ROLE_BENDAHARA_YAYASAN];

        $this->actingAs($admin)->post(route('keuangan.users.store'), [...$akun, 'email' => 'asing@y.test'])
            ->assertSessionHasErrors('email');
        $this->actingAs($admin)->post(route('keuangan.users.store'), [...$akun, 'email' => 'resmi@y.test'])
            ->assertSessionHasNoErrors();

        $this->assertDatabaseHas('users', ['email' => 'resmi@y.test', 'name' => 'Pegawai Resmi']);
    }

    public function test_data_statis_terkunci_saat_master_data_terhubung(): void
    {
        config(['services.yayasan_master.base_url' => 'https://master.test', 'services.yayasan_master.token' => 'x']);
        $admin = User::factory()->role(User::ROLE_ADMIN)->create();

        $this->actingAs($admin)->post(route('keuangan.units.store'), ['kode_unit' => 'U', 'nama' => 'U', 'jenjang' => 'SD'])
            ->assertForbidden();
        $this->actingAs($admin)->post(route('keuangan.vendors.store'), ['nama' => 'V'])->assertForbidden();
    }
}
