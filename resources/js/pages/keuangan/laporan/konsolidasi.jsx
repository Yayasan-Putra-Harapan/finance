import { TombolCetak } from '@/components/lembar-cetak';
import { Head } from '@inertiajs/react';
import { ArrowDownRight, ArrowUpRight, Download, Landmark } from 'lucide-react';
import { PemasukanPengeluaranChart } from '@/components/dashboard-charts';
import Heading from '@/components/heading';
import { KartuAngka } from '@/components/kartu-angka';
import { PilihTahun } from '@/components/pilih-tahun';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableFooter,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { cn, formatRupiah, formatTanggal } from '@/lib/utils';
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
        <div className="flex flex-1 flex-col gap-6 p-4">
            <Head title="Rekap Antar Unit" />

            <div className="flex flex-wrap items-end justify-between gap-3">
                <Heading
                    title="Rekap Keuangan Antar Unit"
                    description={`Rekap pemasukan, pengeluaran, dan saldo seluruh unit periode ${formatTanggal(periode.dari)} sampai ${formatTanggal(periode.sampai)}.`}
                />
                <div className="flex flex-wrap items-center gap-2">
                    <PilihTahun tahun={tahun} daftar={daftarTahun} />
                    <TombolCetak />
                    <Button asChild variant="outline" size="sm">
                        <a
                            href={`/keuangan/laporan/konsolidasi/export?tahun=${tahun}&dari=${periode.dari}&sampai=${periode.sampai}`}
                        >
                            <Download className="mr-1.5 size-4" />
                            Ekspor CSV
                        </a>
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <KartuAngka
                    label="Total pemasukan yayasan"
                    value={formatRupiah(totalPemasukan)}
                    icon={ArrowUpRight}
                    nada="masuk"
                />
                <KartuAngka
                    label="Total pengeluaran yayasan"
                    value={formatRupiah(totalPengeluaran)}
                    keterangan={`Selisih periode ${selisih >= 0 ? '+' : '-'}${formatRupiah(Math.abs(selisih))}`}
                    icon={ArrowDownRight}
                    nada="keluar"
                />
                <KartuAngka
                    label="Total saldo kas & bank"
                    value={formatRupiah(totalSaldoKasBank)}
                    keterangan="Posisi saat ini, tidak ikut filter tahun"
                    icon={Landmark}
                />
            </div>

            {grafik.length > 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle>Perbandingan antar unit</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <PemasukanPengeluaranChart
                            data={grafik}
                            kunci="unit"
                            labelX={(v) => v}
                            format={(v) => v}
                            tabel={false}
                        />
                    </CardContent>
                </Card>
            )}

            <div className="overflow-x-auto rounded-lg border bg-card">
                <Table className="tabel-kartu w-full text-sm">
                    <TableHeader className="bg-muted/50 text-left">
                        <TableRow>
                            {[
                                'Unit',
                                'Pemasukan',
                                'Pengeluaran',
                                'Saldo bersih',
                                'Saldo kas & bank',
                                'Porsi saldo',
                            ].map((h) => (
                                <TableHead key={h} className="p-3 font-medium">
                                    {h}
                                </TableHead>
                            ))}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {perUnit.map((row) => {
                            const porsi =
                                totalSaldoKasBank > 0
                                    ? (row.saldo_kas_bank / totalSaldoKasBank) *
                                      100
                                    : 0;

                            return (
                                <TableRow
                                    key={row.unit_id}
                                    className="border-t hover:bg-muted/40"
                                >
                                    <TableCell
                                        data-label="Unit"
                                        className="p-3 font-medium"
                                    >
                                        {row.unit}
                                    </TableCell>
                                    <TableCell
                                        data-label="Pemasukan"
                                        className="tabular p-3"
                                    >
                                        {formatRupiah(row.pemasukan)}
                                    </TableCell>
                                    <TableCell
                                        data-label="Pengeluaran"
                                        className="tabular p-3"
                                    >
                                        {formatRupiah(row.pengeluaran)}
                                    </TableCell>
                                    <TableCell
                                        data-label="Saldo bersih"
                                        className={cn(
                                            'tabular p-3 font-medium',
                                            row.saldo_bersih < 0 &&
                                                'text-destructive',
                                        )}
                                    >
                                        {formatRupiah(row.saldo_bersih)}
                                    </TableCell>
                                    <TableCell
                                        data-label="Saldo kas & bank"
                                        className="tabular p-3"
                                    >
                                        {formatRupiah(row.saldo_kas_bank)}
                                    </TableCell>
                                    <TableCell
                                        data-label="Porsi saldo"
                                        className="min-w-32 p-3"
                                    >
                                        <div
                                            aria-hidden="true"
                                            className="h-1.5 overflow-hidden rounded-full bg-muted"
                                        >
                                            <div
                                                className="h-full bg-primary"
                                                style={{ width: `${porsi}%` }}
                                            />
                                        </div>
                                        <span className="tabular text-xs text-muted-foreground">
                                            {Math.round(porsi)}%
                                        </span>
                                    </TableCell>
                                </TableRow>
                            );
                        })}
                        {perUnit.length === 0 && (
                            <TableRow>
                                <TableCell
                                    className="p-3 text-muted-foreground"
                                    colSpan={6}
                                >
                                    Belum ada data unit.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                    {perUnit.length > 0 && (
                        <TableFooter>
                            <TableRow className="font-semibold">
                                <TableCell className="p-3">Total</TableCell>
                                <TableCell className="tabular p-3">
                                    {formatRupiah(totalPemasukan)}
                                </TableCell>
                                <TableCell className="tabular p-3">
                                    {formatRupiah(totalPengeluaran)}
                                </TableCell>
                                <TableCell className="tabular p-3">
                                    {formatRupiah(selisih)}
                                </TableCell>
                                <TableCell className="tabular p-3">
                                    {formatRupiah(totalSaldoKasBank)}
                                </TableCell>
                                <TableCell className="p-3" />
                            </TableRow>
                        </TableFooter>
                    )}
                </Table>
            </div>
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
