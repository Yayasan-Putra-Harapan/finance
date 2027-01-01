<?php

namespace App\Models;

use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Anggaran extends Model
{
    protected $fillable = [
        'unit_id', 'jenis', 'kategori', 'pagu', 'periode_mulai', 'periode_selesai',
        'status', 'approved_by', 'approved_at', 'alasan_penolakan', 'catatan', 'status_ews', 'status_ews_updated_at', 'rasio_proyeksi',
    ];

    protected function casts(): array
    {
        return [
            'periode_mulai' => 'date:Y-m-d',
            'periode_selesai' => 'date:Y-m-d',
            'approved_at' => 'datetime',
            'status_ews_updated_at' => 'datetime',
            'pagu' => 'decimal:2',
            'rasio_proyeksi' => 'float',
        ];
    }

    /** @return BelongsTo<Unit, $this> */
    public function unit(): BelongsTo
    {
        return $this->belongsTo(Unit::class);
    }

    /** @return BelongsTo<User, $this> */
    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by')->withTrashed();
    }

    /** @return HasMany<Transaksi, $this> */
    public function transaksis(): HasMany
    {
        return $this->hasMany(Transaksi::class);
    }

    /**
     * RAB lain dengan unit, jenis, dan kategori yang sama serta periode yang bertumpuk. Bila dibiarkan,
     * pagu terhitung dua kali dan realisasi terbagi ke dua RAB.
     *
     * @param  list<string>  $status
     */
    public function rabBentrok(array $status = ['draft', 'diajukan', 'disetujui']): ?self
    {
        return self::query()
            ->whereKeyNot($this->id ?? 0)
            ->where('unit_id', $this->unit_id)
            ->where('jenis', $this->jenis)
            ->whereRaw('LOWER(kategori) = ?', [mb_strtolower(trim($this->kategori))])
            ->whereIn('status', $status)
            ->whereDate('periode_mulai', '<=', $this->periode_selesai)
            ->whereDate('periode_selesai', '>=', $this->periode_mulai)
            ->first();
    }

    /**
     * Total realisasi (serapan aktual) dari transaksi yang terhubung ke RAB ini.
     */
    public function realisasi(): float
    {
        return (float) $this->transaksis()->sum('nominal');
    }

    /**
     * Realisasi pada rentang tanggal [$dari, $sebelum). $dari null = sejak awal periode.
     */
    public function realisasiAntara(?CarbonInterface $dari, CarbonInterface $sebelum): float
    {
        return (float) $this->transaksis()
            ->when($dari, fn ($q) => $q->whereDate('tanggal', '>=', $dari))
            ->whereDate('tanggal', '<', $sebelum)
            ->sum('nominal');
    }

    /**
     * Apakah bulan yang dimulai pada $awalBulan masih berada dalam periode RAB.
     */
    public function mencakupBulan(CarbonInterface $awalBulan): bool
    {
        return $this->periode_mulai->lessThanOrEqualTo($awalBulan->copy()->endOfMonth())
            && $this->periode_selesai->greaterThanOrEqualTo($awalBulan);
    }
}
