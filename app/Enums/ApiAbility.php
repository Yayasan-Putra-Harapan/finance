<?php

namespace App\Enums;

/**
 * Daftar data yang boleh ditarik sistem eksternal lewat /api/v1/*. Setiap klien API
 * (App\Models\ApiClient) diberi subset dari ability ini oleh admin saat dibuat —
 * token Sanctum-nya hanya bisa mengakses endpoint yang sesuai abilitynya.
 */
enum ApiAbility: string
{
    case PembayaranSpp = 'read:pembayaran-spp';
    case TagihanSiswa = 'read:tagihan-siswa';
    case HutangVendor = 'read:hutang-vendor';
    case Penggajian = 'read:penggajian';
    case LaporanRingkasan = 'read:laporan-ringkasan';
    case Anggaran = 'read:anggaran';
    case Transaksi = 'read:transaksi';
    case KasBank = 'read:kas-bank';
    case Ews = 'read:ews';
    case Units = 'read:units';
    case Vendors = 'read:vendors';
    case MetodePembayaran = 'read:metode-pembayaran';
    case WriteTagihanSiswa = 'write:tagihan-siswa';
    case WriteHutangVendor = 'write:hutang-vendor';
    case WritePenggajian = 'write:penggajian';

    public function label(): string
    {
        return match ($this) {
            self::PembayaranSpp => 'Riwayat Pembayaran SPP',
            self::TagihanSiswa => 'Status Tagihan Siswa (SPP, Uang Pangkal, Boarding Fee, Kegiatan)',
            self::HutangVendor => 'Status Hutang Vendor',
            self::Penggajian => 'Status Penggajian',
            self::LaporanRingkasan => 'Ringkasan Laporan Keuangan per Unit',
            self::Anggaran => 'RAB / Anggaran beserta Realisasi',
            self::Transaksi => 'Transaksi Pemasukan dan Pengeluaran',
            self::KasBank => 'Saldo Kas dan Bank',
            self::Ews => 'Status Early Warning System (EWS)',
            self::Units => 'Daftar Unit Sekolah',
            self::Vendors => 'Daftar Vendor / Rekanan',
            self::MetodePembayaran => 'Daftar Metode Pembayaran',
            self::WriteTagihanSiswa => 'Buat Tagihan Siswa (PPDB, Boarding, Beasiswa)',
            self::WriteHutangVendor => 'Buat Tagihan Hutang Vendor (Katering, Sarpras)',
            self::WritePenggajian => 'Kirim Rekap Presensi untuk Draf Penggajian (Presensi, SDM)',
        };
    }

    /** @return list<string> */
    public static function values(): array
    {
        return array_map(fn (self $ability) => $ability->value, self::cases());
    }

    /**
     * Izin baca saja; dipakai klien yang dibuat sendiri lewat Portal API. Izin tulis hanya diberikan admin.
     *
     * @return list<string>
     */
    public static function baca(): array
    {
        return array_values(array_filter(self::values(), fn (string $v) => str_starts_with($v, 'read:')));
    }

    /** @return list<array{value: string, label: string}> */
    public static function options(): array
    {
        return array_map(
            fn (self $ability) => ['value' => $ability->value, 'label' => $ability->label()],
            self::cases(),
        );
    }
}
