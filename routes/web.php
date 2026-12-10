<?php

use App\Http\Controllers\Auth\SsoController;
use App\Http\Controllers\DashboardController;
use App\Models\EwsSetting;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    $setting = EwsSetting::current();

    return Inertia::render('welcome', [
        'ambang' => [
            'waspada' => $setting->proyeksi_waspada,
            'kritis' => $setting->proyeksi_kritis,
            'melebihi' => $setting->proyeksi_melebihi,
        ],
    ]);
})->name('home');

Route::get('/docs/api', fn () => response()->file(public_path('docs/api.html')))->name('docs.api');

Route::middleware('guest')->group(function () {
    Route::get('/auth/redirect', [SsoController::class, 'redirect'])->name('sso.redirect');
    Route::get('/auth/callback', [SsoController::class, 'callback'])->name('sso.callback');
});

Route::post('/logout', [SsoController::class, 'logout'])
    ->middleware('auth')
    ->name('logout');

Route::middleware(['auth', 'verified', 'unit.assigned'])->group(function () {
    Route::get('dashboard', [DashboardController::class, 'index'])->name('dashboard');
});

require __DIR__.'/settings.php';
require __DIR__.'/keuangan.php';
