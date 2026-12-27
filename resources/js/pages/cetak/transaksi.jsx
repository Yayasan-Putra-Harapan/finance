import { LembarCetak } from '@/components/lembar-cetak';
import {
    formatPeriode,
    formatRupiah,
    formatTanggal,
    terbilang,
} from '@/lib/utils';

export default function CetakTransaksi({ transaksi: t }) {
    const masuk = t.jenis === 'masuk';
    const tagihan = t.tagihan_siswa;

    return (
        <LembarCetak
            judul={masuk ? 'Kuitansi' : 'Bukti Kas Keluar'}
            unit={t.unit.nama}
            nomor={`TRX-${String(t.id).padStart(6, '0')}`}
            baris={[
                ['Tanggal', formatTanggal(t.tanggal)],
                [
                    masuk ? 'Diterima dari' : 'Dibayarkan kepada',
                    tagihan
                        ? `${tagihan.nama_siswa} (${tagihan.kode_siswa})`
                        : t.vendor?.nama,
                ],
                ['Untuk', t.kategori],
                ['Periode', tagihan && formatPeriode(tagihan.periode)],
                ['Keterangan', t.keterangan],
                ['Akun', t.kas_bank_account?.nama],
                ['Metode', t.metode_pembayaran?.nama],
                [
                    'Sisa tagihan saat dicetak',
                    tagihan && formatRupiah(tagihan.sisa_tagihan),
                ],
            ]}
            total={formatRupiah(t.nominal)}
            terbilang={`${terbilang(t.nominal)} rupiah`}
            tandaTangan={[
                [masuk ? 'Penyetor' : 'Penerima', ''],
                ['Bendahara', t.creator?.name],
            ]}
        />
    );
}
