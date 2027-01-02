# Arah desain Sistem Keuangan Yayasan

Catatan untuk siapa pun yang mengubah tampilan. Nilai warnanya ada di `resources/css/app.css`.

Dial: ENERGY 1 / RHYTHM 1 / MOTION 1

## Untuk siapa

Bendahara dan pimpinan yayasan pendidikan, banyak yang sudah tidak muda. Mereka membuka sistem untuk mencatat uang, memeriksa anggaran, dan membaca laporan. Jelas dan mudah ditekan lebih penting daripada menarik.

## Fondasi

- Komponen memakai **shadcn**. Ini kesepakatan antar developer supaya semua sistem yayasan terasa sama. Ubah lewat token dan `className`, jangan mengganti pustakanya.
- Ikon memakai **Lucide**, bawaan shadcn. Ikon hanya dipakai bila membantu mengenali status, menu, atau aksi.
- Huruf memakai **Plus Jakarta Sans**: bentuk angkanya jelas dan tetap terbaca di ukuran besar. Angka uang memakai `tabular` supaya sejajar.

## Arti warna

Warna menandai arti, bukan hiasan. Selalu ditemani ikon atau tulisan.

| Warna  | Arti                           |
| ------ | ------------------------------ |
| Biru   | Saldo, dan tombol utama        |
| Hijau  | Uang masuk, atau sudah beres   |
| Ungu   | Uang keluar                    |
| Kuning | Perlu diperhatikan             |
| Oranye | Kritis                         |
| Merah  | Melewati batas, atau menghapus |

Navy dipakai untuk menu samping, warna kuningan hanya untuk tanda merek. Warna grafik kategori (`--viz-kategori-*`) tidak punya arti khusus.

## Istilah

- **Surplus / Defisit**: pemasukan dibanding pengeluaran.
- **Sisa / Melewati pagu**: pemakaian dibanding anggaran.
- Hindari "lebih" sendirian, karena bisa berarti baik atau buruk.
- Ringkasan angka selalu menyebut periodenya, misalnya "Ringkasan tahun 2026".
- Di bawah satu miliar boleh disingkat ("Rp 58,6 juta"). Miliaran ditulis lengkap bila dibandingkan dengan angka lain.

## Aturan tampilan

- Tulisan kecil hanya bila membantu. Jangan menambah subjudul yang mengulang judul.
- Satu angka cukup tampil sekali di satu halaman. Grafik harus menjawab pertanyaan yang belum dijawab kartu angka.
- Ukuran memakai rem karena pengguna bisa memperbesar tulisan. Tombol di HP setinggi 44px atau lebih.
- Di tempat sempit, tabel berubah menjadi kartu (`.tabel-kartu`). Halaman tidak boleh bergeser ke samping.
- Kontras tulisan minimal 4,5:1, garis kolom isian minimal 3:1, di mode terang dan gelap.
- Gerakan hanya untuk membuka dan menutup, dan berhenti bila perangkat meminta gerakan dikurangi.
- Setiap daftar punya pesan saat kosong, dan setiap gangguan jaringan punya pesan.

## Masih sementara

Inisial "SK" di menu dan ikon tab adalah pengganti sampai ada logo resmi yayasan (`app-logo-icon.jsx` dan `public/favicon.*`).
