# Pertanyaan untuk tim Master Data / SSO

API Master Data (`docs/document.json`) belum punya endpoint user, login, atau SSO.

1. Sebelum SSO jadi, apakah akun keuangan dibuat dari data karyawan (email) seperti sekarang, atau akan ada endpoint login dari master data?
2. Role karyawan di master data apa saja, dan mana yang dipetakan ke admin, pimpinan yayasan, bendahara yayasan, bendahara unit?
3. SSO memakai protokol apa (OAuth2/OIDC), dan kapan siap?
4. Sistem mana yang perlu mengirim data ke keuangan, dan data apa (contoh: PPDB untuk tagihan, HR/presensi untuk gaji)?
5. Mohon token API Master Data untuk sistem keuangan (`YAYASAN_MASTER_API_TOKEN`).

## Perilaku saat ini

- Pendaftaran publik ditutup. Bendahara unit tanpa unit tidak bisa masuk.
- Begitu data karyawan tersinkron (butuh `YAYASAN_MASTER_ANONYMIZE=false` agar email tersimpan), akun hanya bisa dibuat untuk email karyawan.
- Begitu data siswa/karyawan tersinkron untuk suatu unit, tagihan dan gaji harus memakai kode dari master data.
- Begitu token terpasang, unit dan vendor tidak bisa diubah dari aplikasi ini, dan sinkron berjalan tiap malam.
