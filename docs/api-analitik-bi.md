# API Analitik, BI & Laporan Lanjutan

Dokumentasi endpoint baca-saja `/api/v1/*` untuk kebutuhan **Business Intelligence / Executive Dashboard (Paket A)**, audit, dan pemantauan piutang.

Semua endpoint menggunakan header:

- `Accept: application/json`
- `Authorization: Bearer <token>`

---

## 1. `GET /api/v1/laporan/piutang-aging`

Ringkasan total tunggakan tagihan siswa (`belum_bayar` dan `sebagian`) beserta pengelompokan umur piutang (_aging buckets_) per `tanggal_acuan` dan per unit.

- **Ability:** `read:tagihan-siswa` atau `read:laporan-ringkasan`
- **Query Parameter:**
    - `kode_unit` (opsional, contoh: `SD`)
    - `jenis_tagihan` (opsional, contoh: `spp`, `uang_pangkal`, `boarding_fee`, `kegiatan`)
    - `tanggal_acuan` (opsional, `YYYY-MM-DD`, default hari ini)

```json
{
    "data": {
        "tanggal_acuan": "2026-12-10",
        "jumlah_tagihan": 14,
        "total_tunggakan": 7250000,
        "aging": {
            "belum_jatuh_tempo": { "jumlah": 5, "total": 2500000 },
            "1_30_hari": { "jumlah": 4, "total": 2000000 },
            "31_60_hari": { "jumlah": 3, "total": 1750000 },
            "61_90_hari": { "jumlah": 1, "total": 500000 },
            "lebih_90_hari": { "jumlah": 1, "total": 500000 }
        },
        "per_unit": [
            {
                "kode_unit": "SD",
                "nama": "SD Putra Harapan",
                "jumlah_tagihan": 8,
                "total_tunggakan": 4000000
            }
        ]
    }
}
```

---

## 2. `GET /api/v1/laporan/arus-kas`

Deret waktu arus kas bulanan (12 bulan, `01`–`12`) dan rincian pengeluaran per kategori dalam satu tahun.

- **Ability:** `read:laporan-ringkasan`
- **Query Parameter:**
    - `tahun` (opsional, integer, default tahun berjalan)
    - `kode_unit` (opsional, contoh: `SMP`)

```json
{
    "data": [
        {
            "bulan": "2026-01",
            "pemasukan": 45000000,
            "pengeluaran": 32000000,
            "surplus_defisit": 13000000
        }
    ],
    "kategori_pengeluaran": [
        { "kategori": "Penggajian", "total": 24000000 },
        { "kategori": "Operasional", "total": 8000000 }
    ],
    "meta": {
        "tahun": 2026,
        "kode_unit": null,
        "total_pemasukan": 45000000,
        "total_pengeluaran": 32000000,
        "surplus_defisit": 13000000
    }
}
```

---

## 3. `GET /api/v1/proyeksi-ses`

Hasil proyeksi _Single Exponential Smoothing (SES)_ yang tersimpan beserta nilai `alpha` dan `mape`.

- **Ability:** `read:ews`
- **Query Parameter:** `kode_unit`, `kategori`, `periode` (`YYYY-MM`), `per_page` (1–100, default 25)

---

## 4. `GET /api/v1/buku-besar`

Entri jurnal buku besar (debit/kredit) per unit dan tanggal, terpaginasi.

- **Ability:** `read:transaksi`
- **Query Parameter:** `kode_unit`, `akun`, `dari` (`YYYY-MM-DD`), `sampai` (`YYYY-MM-DD`), `per_page` (1–100, default 25)
