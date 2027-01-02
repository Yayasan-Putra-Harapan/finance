import { TombolCetak } from '@/components/lembar-cetak';
import { Head } from '@inertiajs/react';
import { Download, Scale } from 'lucide-react';
import { PemasukanPengeluaranChart } from '@/components/dashboard-charts';
import { bagian, Donat, KartuGrafik } from '@/components/grafik';
import Heading from '@/components/heading';
import { FilterPeriode } from '@/components/filter-laporan';
import { Button } from '@/components/ui/button';
import { Ringkasan, Sel, Tabel } from '@/components/data-page';
import { TableCell, TableRow } from '@/components/ui/table';
import { cn, formatRupiah, formatTanggal, rupiahSingkat } from '@/lib/utils';
import { dashboard } from '@/routes';
import { konsolidasi } from '@/routes/keuangan/laporan';

export default function LaporanKonsolidasi({
    perUnit,
    totalPemasukan,
    totalPengeluaran,
    totalSaldoKasBank,
    periode,
    tahun,
    daftarTahun,
}) {
    const selisih = totalPemasukan - totalPengeluaran;
    const grafik = perUnit.map((u) => ({
        unit: u.unit,
        masuk: Number(u.pemasukan),
        keluar: Number(u.pengeluaran),
    }));

    return (
        <div className="flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6">
            <Head title="Rekap Antar Unit" />

            <Heading
                title="Rekap Keuangan Antar Unit"
                description={`${formatTanggal(periode.dari)} sampai ${formatTanggal(periode.sampai)}`}
                actions={
                    <div className="flex flex-wrap items-center gap-2">
                        <TombolCetak />
                        <Button asChild variant="outline">
                            <a
                                href={`/keuangan/laporan/konsolidasi/export?tahun=${tahun}&dari=${periode.dari}&sampai=${periode.sampai}`}
                            >
                                <Download />
                                Unduh CSV
                            </a>
                        </Button>
                    </div>
                }
            />

            <FilterPeriode
                tahun={tahun}
                daftarTahun={daftarTahun}
                periode={periode}
            />

            <Ringkasan
                items={[
                    {
                        label: 'Saldo kas dan bank saat ini',
                        value: formatRupiah(totalSaldoKasBank),
                        nada: 'saldo',
                        utama: true,
                    },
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
                        label: selisih >= 0 ? 'Surplus' : 'Defisit',
                        value: formatRupiah(Math.abs(selisih)),
                        nada: selisih >= 0 ? 'beres' : 'bahaya',
                        ikon: Scale,
                    },
                ]}
            />

            {grafik.length > 0 && (
                <div className="@container">
                    <div className="grid items-start gap-6 @4xl:grid-cols-5">
                        <KartuGrafik
                            judul="Pemasukan dan pengeluaran tiap unit"
                            className="min-w-0 @4xl:col-span-3"
                        >
                            <PemasukanPengeluaranChart
                                data={grafik}
                                kunci="unit"
                                labelX={(v) => v}
                                format={(v) => v}
                                tabel={false}
                            />
                        </KartuGrafik>
                        <KartuGrafik
                            judul="Saldo tiap unit"
                            className="min-w-0 @4xl:col-span-2"
                        >
                            <Donat
                                label="Total saldo"
                                format={rupiahSingkat}
                                data={bagian(
                                    perUnit.map((u) => ({
                                        nama: u.unit,
                                        nilai: Number(u.saldo_kas_bank),
                                    })),
                                    { saldo: true },
                                )}
                            />
                        </KartuGrafik>
                    </div>
                </div>
            )}

            <Tabel
                kolom={[
                    'Unit',
                    'Pemasukan',
                    'Pengeluaran',
                    'Selisih',
                    'Saldo kas dan bank',
                ]}
                kosong="Belum ada data unit."
            >
                {perUnit.map((row) => (
                    <TableRow key={row.unit_id}>
                        <Sel label="Unit">{row.unit}</Sel>
                        <TableCell data-label="Pemasukan" className="tabular">
                            {formatRupiah(row.pemasukan)}
                        </TableCell>
                        <TableCell data-label="Pengeluaran" className="tabular">
                            {formatRupiah(row.pengeluaran)}
                        </TableCell>
                        <TableCell
                            data-label="Selisih"
                            className={cn(
                                'tabular',
                                row.saldo_bersih < 0 &&
                                    'text-red-700 dark:text-red-300',
                            )}
                        >
                            {formatRupiah(row.saldo_bersih)}
                        </TableCell>
                        <Sel label="Saldo kas dan bank" className="tabular">
                            {formatRupiah(row.saldo_kas_bank)}
                        </Sel>
                    </TableRow>
                ))}
                {perUnit.length > 0 && (
                    <TableRow className="bg-muted font-bold">
                        <TableCell data-label="Unit">Total</TableCell>
                        <TableCell data-label="Pemasukan" className="tabular">
                            {formatRupiah(totalPemasukan)}
                        </TableCell>
                        <TableCell data-label="Pengeluaran" className="tabular">
                            {formatRupiah(totalPengeluaran)}
                        </TableCell>
                        <TableCell data-label="Selisih" className="tabular">
                            {formatRupiah(selisih)}
                        </TableCell>
                        <TableCell
                            data-label="Saldo kas dan bank"
                            className="tabular"
                        >
                            {formatRupiah(totalSaldoKasBank)}
                        </TableCell>
                    </TableRow>
                )}
            </Tabel>
        </div>
    );
}
LaporanKonsolidasi.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
        {
            title: 'Rekap Antar Unit',
            href: konsolidasi(),
        },
    ],
};
