# API RAB, Transaksi, Kas & Bank, dan Status EWS

Empat endpoint baca-saja untuk sistem lain (Executive Dashboard, Data Integration &
Analytics, audit). Lihat [`api-integrasi.md`](./api-integrasi.md) untuk cara kerja
klien dan ability.

Autentikasi sama dengan endpoint lain: `Authorization: Bearer <token>`, dan token
wajib punya ability yang sesuai. Admin mencentangnya di **Keuangan > Klien API**.

| Endpoint                | Ability          | Isi                                            |
| ----------------------- | ---------------- | ---------------------------------------------- |
| `GET /api/v1/anggaran`  | `read:anggaran`  | RAB beserta pagu dan realisasi                 |
| `GET /api/v1/transaksi` | `read:transaksi` | Transaksi pemasukan dan pengeluaran            |
| `GET /api/v1/kas-bank`  | `read:kas-bank`  | Saldo akun kas dan bank per unit               |
| `GET /api/v1/ews`       | `read:ews`       | Status EWS tiap RAB pengeluaran yang disetujui |

Data transaksi dan saldo bersifat sensitif. Berikan ability hanya ke sistem yang
membutuhkannya. Nomor rekening bank **tidak** pernah dikirim.

## Parameter query (semua opsional)

| Endpoint    | Parameter                                                                                                                      |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `anggaran`  | `kode_unit`, `jenis` (`pemasukan`/`pengeluaran`), `status`, `tahun` (RAB yang masa berlakunya menyentuh tahun itu), `per_page` |
| `transaksi` | `kode_unit`, `jenis` (`masuk`/`keluar`), `kategori`, `dari`, `sampai` (tanggal), `per_page`                                    |
| `kas-bank`  | `kode_unit`, `jenis` (`kas`/`bank`)                                                                                            |
| `ews`       | `kode_unit`, `status_ews` (`aman`/`waspada`/`kritis`/`melebihi_anggaran`), `tahun`, `per_page`                                 |

`per_page` bernilai 1 sampai 100 (default 25). `kas-bank` tidak dipaginasi.

## Contoh

```bash
curl -H "Authorization: Bearer <token>" \
  "https://finance.kalanalabs.com/api/v1/ews?status_ews=kritis&tahun=2026"
```

```json
{
    "data": [
        {
            "id": 7,
            "unit": { "kode_unit": "U1", "nama": "SD Harapan Bangsa" },
            "kategori": "Operasional",
            "pagu": 240000000,
            "realisasi": 303700000,
            "rasio_serapan": 1.36,
            "rasio_proyeksi": 1.407,
            "status_ews": "melebihi_anggaran",
            "status_label": "Melebihi Anggaran"
        }
    ],
    "meta": { "current_page": 1, "last_page": 1, "per_page": 25, "total": 1 }
}
```

`anggaran` mengembalikan `id`, `unit`, `jenis`, `kategori`, `pagu`, `realisasi`,
`periode_mulai`, `periode_selesai`, `status`, `status_ews`. `transaksi` mengembalikan
`id`, `unit`, `jenis`, `kategori`, `nominal`, `tanggal`, `keterangan`. `kas-bank`
mengembalikan `id`, `unit`, `nama`, `jenis`, `saldo`, ditambah `meta.total_saldo`.

## Error

| Kode | Arti                                                                            |
| ---- | ------------------------------------------------------------------------------- |
| 401  | Token tidak ada atau tidak valid                                                |
| 403  | Token tidak punya ability endpoint ini, klien nonaktif, atau IP tidak diizinkan |
| 422  | Parameter query tidak valid                                                     |
