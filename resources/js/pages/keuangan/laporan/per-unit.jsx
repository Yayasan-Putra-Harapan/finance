import { Head } from '@inertiajs/react';
import { Download, Scale } from 'lucide-react';
import { Ringkasan, Tabel } from '@/components/data-page';
import { FilterPeriode, PilihUnit } from '@/components/filter-laporan';
import { bagian, Batang, Donat, KartuGrafik } from '@/components/grafik';
import Heading from '@/components/heading';
import { TombolCetak } from '@/components/lembar-cetak';
import { Button } from '@/components/ui/button';
import { TableCell, TableRow } from '@/components/ui/table';
import { formatRupiah, formatTanggal } from '@/lib/utils';
import { dashboard } from '@/routes';
import { perUnit } from '@/routes/keuangan/laporan';

export default function LaporanPerUnit({
    unit,
    units,
    totalPemasukan,
    totalPengeluaran,
    saldoBersih,
    perKategori,
    bukuBesar,
    saldoKasBank,
    periode,
    tahun,
    daftarTahun,
}) {
    const kelompok = (jenis) =>
        perKategori
            .filter((d) => d.jenis === jenis)
            .map((d) => ({ nama: d.kategori, nilai: Number(d.total) }));
    const [masuk, keluar] = [kelompok('masuk'), kelompok('keluar')];

    return (
        <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
            <Head title={`Laporan - ${unit.nama}`} />

            <Heading
                title={`Laporan Keuangan ${unit.nama}`}
                description={`${formatTanggal(periode.dari)} sampai ${formatTanggal(periode.sampai)}`}
                actions={
                    <div className="flex flex-wrap items-center gap-2">
                        <TombolCetak />
                        <Button asChild variant="outline">
                            <a
                                href={`/keuangan/laporan/unit/${unit.id}/export?tahun=${tahun}&dari=${periode.dari}&sampai=${periode.sampai}`}
                            >
                                <Download />
                                Unduh CSV
                            </a>
                        </Button>
                    </div>
                }
            />

            <div className="tanpa-cetak flex flex-wrap items-end gap-4">
                <PilihUnit units={units} unitId={unit.id} alamat={perUnit} />
                <FilterPeriode
                    tahun={tahun}
                    daftarTahun={daftarTahun}
                    periode={periode}
                />
            </div>

            <Ringkasan
                items={[
                    {
                        label: 'Pemasukan',
                        value: formatRupiah(totalPemasukan),
                        nada: 'masuk',
                    },
                    {
                        label: 'Pengeluaran',
                        value: formatRupiah(totalPengeluaran),
                        nada: 'keluar',
                    },
                    {
                        label: saldoBersih >= 0 ? 'Lebih' : 'Kurang',
                        value: formatRupiah(Math.abs(saldoBersih)),
                        nada: saldoBersih >= 0 ? 'beres' : 'bahaya',
                        ikon: Scale,
                    },
                ]}
            />

            <div className="@container">
                <div className="grid items-start gap-6 @4xl:grid-cols-2">
                    <KartuGrafik
                        judul="Pengeluaran per kategori"
                        className="min-w-0"
                    >
                        {keluar.length > 0 ? (
                            <Donat label="Pengeluaran" data={bagian(keluar)} />
                        ) : (
                            <p>Tidak ada pengeluaran pada periode ini.</p>
                        )}
                    </KartuGrafik>
                    <div className="grid min-w-0 grid-cols-1 gap-6">
                        <KartuGrafik judul="Pemasukan per kategori">
                            {masuk.length > 0 ? (
                                <Batang data={masuk} warna="var(--viz-masuk)" />
                            ) : (
                                <p>Tidak ada pemasukan pada periode ini.</p>
                            )}
                        </KartuGrafik>
                        <KartuGrafik judul="Saldo kas dan bank saat ini">
                            {saldoKasBank.length > 0 ? (
                                <Batang
                                    data={saldoKasBank.map((a) => ({
                                        nama: a.nama,
                                        nilai: Number(a.saldo),
                                    }))}
                                    warna="var(--viz-saldo)"
                                />
                            ) : (
                                <p>Belum ada kas atau rekening.</p>
                            )}
                        </KartuGrafik>
                    </div>
                </div>
            </div>

            <section className="grid gap-3">
                <h2 className="text-lg font-semibold">Buku besar</h2>
                <div className="max-h-[32rem] overflow-y-auto rounded-xl">
                    <Tabel
                        kolom={['Tanggal', 'Akun', 'Debit', 'Kredit']}
                        kosong="Belum ada catatan pada periode ini."
                    >
                        {bukuBesar.map((row) => (
                            <TableRow key={row.id}>
                                <TableCell data-label="Tanggal">
                                    {formatTanggal(row.tanggal)}
                                </TableCell>
                                <TableCell data-label="Akun">
                                    {row.akun}
                                </TableCell>
                                {['debit', 'kredit'].map((k) => (
                                    <TableCell
                                        key={k}
                                        data-label={
                                            k === 'debit' ? 'Debit' : 'Kredit'
                                        }
                                        className="tabular"
                                    >
                                        {Number(row[k]) > 0
                                            ? formatRupiah(row[k])
                                            : '-'}
                                    </TableCell>
                                ))}
                            </TableRow>
                        ))}
                    </Tabel>
                </div>
            </section>
        </div>
    );
}

LaporanPerUnit.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Laporan per Unit', href: '#' },
    ],
};
