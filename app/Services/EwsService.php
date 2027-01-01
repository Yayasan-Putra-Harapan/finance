<?php

namespace App\Services;

use App\Models\Anggaran;
use App\Models\EwsSetting;
use App\Models\User;
use App\Notifications\AnggaranStatusMelebihi;
use Illuminate\Support\Carbon;

class EwsService
{
    public const STATUS_AMAN = 'aman';

    public const STATUS_WASPADA = 'waspada';

    public const STATUS_KRITIS = 'kritis';

    public const STATUS_MELEBIHI = 'melebihi_anggaran';

    /**
     * Urutan level status dari paling aman ke paling parah, untuk mendeteksi kenaikan level.
     */
    private const LEVELS = [
        self::STATUS_AMAN => 0,
        self::STATUS_WASPADA => 1,
        self::STATUS_KRITIS => 2,
        self::STATUS_MELEBIHI => 3,
    ];

    public function __construct(private readonly SesService $sesService) {}

    /**
     * Rasio proyeksi (laporan TA 3.3.2): (realisasi sampai akhir bulan lengkap terakhir + proyeksi SES
     * bulan berikutnya) / pagu. Null bila riwayat pengeluaran unit+kategori kurang dari 6 bulan.
     *
     * Bulan yang diproyeksikan adalah bulan berjalan, jadi realisasi bulan berjalan tidak dijumlahkan
     * lagi dengan proyeksinya. Bila realisasi itu sudah melewati proyeksi, realisasinya yang dipakai.
     * Setelah periode RAB berakhir tidak ada bulan yang diproyeksikan: rasio = realisasi / pagu.
     */
    public function hitungRasioProyeksi(Anggaran $anggaran): ?float
    {
        $hasil = $this->sesService->proyeksikan($anggaran->unit_id, $anggaran->kategori);

        if ($hasil === null || (float) $anggaran->pagu <= 0) {
            return null;
        }

        $bulanIni = now()->startOfMonth();

        if (! $anggaran->mencakupBulan($bulanIni)) {
            return self::rasio($anggaran->realisasi(), (float) $anggaran->pagu);
        }

        $bulanLengkap = $anggaran->realisasiAntara(null, $bulanIni);
        $bulanBerjalan = $anggaran->realisasiAntara($bulanIni, $bulanIni->copy()->addMonth());

        return self::rasio($bulanLengkap + max($hasil['proyeksi'], $bulanBerjalan), (float) $anggaran->pagu);
    }

    /**
     * Dibulatkan supaya sisa pecahan float tidak menggeser rasio yang tepat di batas status, dan dibatasi
     * sesuai kolom rasio_proyeksi supaya pagu yang terlalu kecil tidak menggagalkan pencatatan transaksi.
     */
    public static function rasio(float $nilai, float $pagu): float
    {
        return min(round($nilai / $pagu, 6), 9999.0);
    }

    /**
     * Aman < 80%, Waspada 80% s.d. < 90%, Kritis 90% s.d. 100%, Melebihi > 100% (nilai awal, bisa diubah admin).
     */
    public function klasifikasikanProyeksi(float $rasio, bool $melebihiPagu, ?EwsSetting $setting = null): string
    {
        $setting ??= EwsSetting::current();

        return match (true) {
            $melebihiPagu || $rasio > $setting->proyeksi_melebihi => self::STATUS_MELEBIHI,
            $rasio >= $setting->proyeksi_kritis => self::STATUS_KRITIS,
            $rasio >= $setting->proyeksi_waspada => self::STATUS_WASPADA,
            default => self::STATUS_AMAN,
        };
    }

    /**
     * Rasio serapan = persentase serapan aktual terhadap pace waktu periode anggaran.
     * Expected Pace = waktu berjalan / total durasi periode, minimal 1/12.
     */
    public function hitungRasioSerapan(Anggaran $anggaran): float
    {
        $mulai = Carbon::parse($anggaran->periode_mulai)->startOfDay();
        $selesai = Carbon::parse($anggaran->periode_selesai)->startOfDay();
        $today = Carbon::today();

        $totalDurasi = max(1, $mulai->diffInDays($selesai));
        $waktuBerjalan = min($totalDurasi, max(0, $mulai->diffInDays($today->greaterThan($selesai) ? $selesai : $today)));

        // Pace minimal seperduabelas periode (sebulan untuk RAB tahunan), supaya belanja wajar di hari-hari
        // pertama tidak langsung berstatus Melebihi Anggaran.
        $expectedPace = max(1 / 12, $waktuBerjalan / $totalDurasi);
        $persentaseSerapan = $anggaran->pagu > 0 ? $anggaran->realisasi() / (float) $anggaran->pagu : 0;

        return $persentaseSerapan / $expectedPace;
    }

    public function klasifikasikan(float $rasio, bool $melebihiPagu, ?EwsSetting $setting = null): string
    {
        $setting ??= EwsSetting::current();

        if ($melebihiPagu || $rasio > $setting->batas_melebihi) {
            return self::STATUS_MELEBIHI;
        }

        if ($rasio > $setting->batas_kritis) {
            return self::STATUS_KRITIS;
        }

        if ($rasio > $setting->batas_waspada) {
            return self::STATUS_WASPADA;
        }

        return self::STATUS_AMAN;
    }

    /**
     * Evaluasi ulang status EWS sebuah RAB, simpan jika berubah, dan kirim notifikasi
     * hanya saat status naik level (mis. Waspada ke Kritis) untuk menghindari spam.
     */
    public function evaluasi(Anggaran $anggaran): string
    {
        $setting = EwsSetting::current();
        $realisasi = $anggaran->realisasi();
        $melebihiPagu = $realisasi > (float) $anggaran->pagu;
        $rasioProyeksi = $this->hitungRasioProyeksi($anggaran);

        // Utama: rasio proyeksi SES. Cadangan (riwayat < 6 bulan): rasio serapan terhadap pace waktu.
        $statusBaru = $rasioProyeksi !== null
            ? $this->klasifikasikanProyeksi($rasioProyeksi, $melebihiPagu, $setting)
            : $this->klasifikasikan($this->hitungRasioSerapan($anggaran), $melebihiPagu, $setting);

        $statusLama = $anggaran->status_ews;

        if ($rasioProyeksi !== $anggaran->rasio_proyeksi) {
            $anggaran->forceFill(['rasio_proyeksi' => $rasioProyeksi])->save();
        }

        if ($statusBaru !== $statusLama) {
            $anggaran->forceFill([
                'status_ews' => $statusBaru,
                'status_ews_updated_at' => now(),
            ])->save();

            if ((self::LEVELS[$statusBaru] ?? 0) > (self::LEVELS[$statusLama] ?? 0)) {
                $this->notifikasiKenaikanLevel($anggaran, $statusBaru);
            }
        }

        return $statusBaru;
    }

    private function notifikasiKenaikanLevel(Anggaran $anggaran, string $statusBaru): void
    {
        if (! in_array($statusBaru, [self::STATUS_KRITIS, self::STATUS_MELEBIHI], true)) {
            return;
        }

        User::query()
            ->where('role', User::ROLE_PIMPINAN_YAYASAN)
            ->get()
            // Gagal kirim email hanya dicatat di log; pemberitahuan di dalam aplikasi sudah tersimpan lebih dulu.
            ->each(fn (User $pimpinan) => rescue(fn () => $pimpinan->notify(new AnggaranStatusMelebihi($anggaran, $statusBaru))));
    }

    public static function label(string $status): string
    {
        return match ($status) {
            self::STATUS_AMAN => 'Aman',
            self::STATUS_WASPADA => 'Waspada',
            self::STATUS_KRITIS => 'Kritis',
            self::STATUS_MELEBIHI => 'Melebihi Anggaran',
            default => $status,
        };
    }
}
