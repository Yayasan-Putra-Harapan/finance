import { Head } from '@inertiajs/react';
import { Sel, Tabel } from '@/components/data-page';
import Heading from '@/components/heading';
import { Pagination } from '@/components/pagination';
import { TableCell, TableRow } from '@/components/ui/table';
import { UnitFilter } from '@/components/unit-filter';
import { formatRupiah, formatTanggal } from '@/lib/utils';
import { dashboard } from '@/routes';
import { index as transaksiIndex, riwayat } from '@/routes/keuangan/transaksi';

const KOLOM = {
    kategori: 'Kategori',
    nominal: 'Jumlah',
    tanggal: 'Tanggal',
    keterangan: 'Keterangan',
    kas_bank_account_id: 'Kas atau bank',
    anggaran_id: 'RAB',
    vendor_id: 'Vendor',
    metode_pembayaran_id: 'Cara pembayaran',
    jenis: 'Jenis',
};

// Riwayat menyimpan tanggal sebagai waktu UTC ("2026-12-17T17:00:00Z" berarti 18 Desember di WIB).
const hari = (v) =>
    formatTanggal(
        String(v).includes('T')
            ? new Date(v).toLocaleDateString('sv-SE')
            : String(v),
    );

function nilai(kolom, v) {
    if (v === null || v === undefined || v === '') {
        return 'kosong';
    }

    if (kolom === 'nominal') {
        return formatRupiah(v);
    }

    if (kolom === 'tanggal') {
        return hari(v);
    }

    return kolom.endsWith('_id') ? `nomor ${v}` : String(v);
}

function kalimat(r) {
    const p = r.perubahan ?? {};

    if (r.aksi === 'diubah') {
        return Object.entries(p).map(
            ([k, v]) =>
                `${KOLOM[k] ?? k}: dari ${nilai(k, v.dari)} menjadi ${nilai(k, v.menjadi)}`,
        );
    }

    return [
        [
            p.jenis && (p.jenis === 'masuk' ? 'Pemasukan' : 'Pengeluaran'),
            p.kategori,
            p.nominal && formatRupiah(p.nominal),
            p.tanggal && hari(p.tanggal),
        ]
            .filter(Boolean)
            .join(', '),
    ];
}

export default function TransaksiRiwayat({ riwayats, units, filterUnitId }) {
    return (
        <div className="flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6">
            <Head title="Riwayat Transaksi" />

            <Heading
                title="Riwayat Perubahan Transaksi"
                actions={<UnitFilter units={units} value={filterUnitId} />}
            />

            <Tabel
                kolom={['Waktu', 'Yang terjadi', 'Oleh']}
                kosong="Belum ada riwayat."
            >
                {riwayats.data.map((r) => (
                    <TableRow key={r.id} className="align-top">
                        <TableCell data-label="Waktu">
                            {new Date(r.created_at).toLocaleString('id-ID', {
                                dateStyle: 'medium',
                                timeStyle: 'short',
                            })}
                        </TableCell>
                        <Sel
                            label="Yang terjadi"
                            utama
                            rincian={[...kalimat(r), r.unit?.nama]}
                        >
                            Transaksi nomor {r.transaksi_id} {r.aksi}
                        </Sel>
                        <TableCell data-label="Oleh">
                            {r.user?.name ?? '-'}
                        </TableCell>
                    </TableRow>
                ))}
            </Tabel>
            <Pagination links={riwayats.links} />
        </div>
    );
}

TransaksiRiwayat.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Transaksi', href: transaksiIndex() },
        { title: 'Riwayat', href: riwayat() },
    ],
};
