<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ExampleTest extends TestCase
{
    use RefreshDatabase;

    public function test_halaman_utama_menampilkan_landing_dengan_ambang_ews()
    {
        $this->get(route('home'))->assertOk()->assertInertia(
            fn ($page) => $page->component('welcome')->where('ambang.waspada', 0.8),
        );
    }
}
