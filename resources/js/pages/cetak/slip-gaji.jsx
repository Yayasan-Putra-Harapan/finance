import { LembarCetak } from '@/components/lembar-cetak';
import {
    formatPeriode,
    formatRupiah,
    formatTanggal,
    terbilang,
} from '@/lib/utils';

export default function CetakSlipGaji({ gaji: g }) {
    return (
        <LembarCetak
            judul="Slip Gaji"
            unit={g.unit.nama}
            nomor={`GAJI-${String(g.id).padStart(6, '0')}`}
            baris={[
                ['Nama', g.nama_pegawai],
                ['Kode pegawai', g.kode_pegawai],
                ['Periode', formatPeriode(g.periode)],
                [
                    'Status',
                    g.status === 'dibayar'
                        ? `Dibayar ${formatTanggal(g.tanggal_bayar)}`
                        : 'Belum dibayar',
                ],
                ['Gaji pokok', formatRupiah(g.gaji_pokok)],
                ['Tunjangan', formatRupiah(g.tunjangan)],
                ['Potongan', `- ${formatRupiah(g.potongan)}`],
                [
                    'Presensi',
                    g.hari_hadir !== null &&
                        `Hadir ${g.hari_hadir} hari, terlambat ${g.jumlah_terlambat ?? 0} kali, alpha ${g.jumlah_alpha ?? 0} hari, lembur ${g.jam_lembur ?? 0} jam`,
                ],
            ]}
            total={`Diterima: ${formatRupiah(g.total_gaji)}`}
            terbilang={`${terbilang(g.total_gaji)} rupiah`}
            tandaTangan={[
                ['Penerima', g.nama_pegawai],
                ['Bendahara', ''],
            ]}
        />
    );
}
