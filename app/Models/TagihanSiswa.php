<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class TagihanSiswa extends Model
{
    /** Jenis tagihan => kategori transaksi, sama dengan kategori RAB pemasukan. */
    public const KATEGORI = [
        'spp' => 'SPP',
        'uang_pangkal' => 'Uang Pangkal',
        'boarding_fee' => 'Boarding Fee',
        'kegiatan' => 'Kegiatan',
    ];

    protected $fillable = [
        'unit_id', 'kode_siswa', 'nama_siswa', 'jenis_tagihan', 'periode',
        'nominal', 'sisa_tagihan', 'status', 'jatuh_tempo', 'diingatkan_at',
    ];

    protected function casts(): array
    {
        return [
            'jatuh_tempo' => 'date:Y-m-d',
            'diingatkan_at' => 'datetime',
            'nominal' => 'decimal:2',
            'sisa_tagihan' => 'decimal:2',
        ];
    }

    /** Satu siswa hanya punya satu tagihan per jenis dan periode; kegiatan boleh lebih dari satu. */
    public static function sudahAda(int $unitId, string $kodeSiswa, string $jenis, string $periode, ?int $kecuali = null): bool
    {
        return $jenis !== 'kegiatan' && self::query()
            ->where('unit_id', $unitId)
            ->where('kode_siswa', $kodeSiswa)
            ->where('jenis_tagihan', $jenis)
            ->where('periode', $periode)
            ->when($kecuali, fn ($q) => $q->whereKeyNot($kecuali))
            ->exists();
    }

    /** @return BelongsTo<Unit, $this> */
    public function unit(): BelongsTo
    {
        return $this->belongsTo(Unit::class);
    }

    /** @return HasMany<Transaksi, $this> */
    public function transaksis(): HasMany
    {
        return $this->hasMany(Transaksi::class);
    }
}
