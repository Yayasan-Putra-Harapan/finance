<?php

namespace Tests\Feature;

use App\Models\TagihanSiswa;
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
            fn ($page) => $page->has('arusKas', 6)->where('kewajiban.tagihanLewat.jumlah', 1)->where('kewajiban.tagihanLewat.total', 500000),
        );
    }
}
