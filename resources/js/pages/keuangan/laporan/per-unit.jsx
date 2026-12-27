import { TombolCetak } from '@/components/lembar-cetak';
import { Head } from '@inertiajs/react';
import { ArrowDownRight, ArrowUpRight, Download, Scale } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import Heading from '@/components/heading';
import { KartuAngka } from '@/components/kartu-angka';
import { PilihTahun } from '@/components/pilih-tahun';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatRupiah, formatTanggal } from '@/lib/utils';
import { dashboard } from '@/routes';
const ringkas = new Intl.NumberFormat('id-ID', { notation: 'compact' });
const JENIS_COLOR = {
    masuk: 'var(--viz-masuk)',
    keluar: 'var(--viz-keluar)',
};
export default function LaporanPerUnit({
    unit,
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
    const [jenis, setJenis] = useState('semua');
    const kategori = perKategori.filter(
        (r) => jenis === 'semua' || r.jenis === jenis,
    );
    return (
        <div className="flex flex-1 flex-col gap-6 p-4">
            <Head title={`Laporan - ${unit.nama}`} />

            <div className="flex flex-wrap items-end justify-between gap-3">
                <Heading
                    title={`Laporan Keuangan - ${unit.nama}`}
                    description={`Periode ${formatTanggal(periode.dari)} sampai ${formatTanggal(periode.sampai)}`}
                />
                <div className="flex flex-wrap items-center gap-2">
                    <PilihTahun tahun={tahun} daftar={daftarTahun} />
                    <TombolCetak />
                    <Button asChild variant="outline" size="sm">
                        <a
                            href={`/keuangan/laporan/unit/${unit.id}/export?tahun=${tahun}&dari=${periode.dari}&sampai=${periode.sampai}`}
                        >
                            <Download className="mr-1.5 size-4" />
                            Ekspor CSV
                        </a>
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <KartuAngka
                    label="Total pemasukan"
                    value={formatRupiah(totalPemasukan)}
                    icon={ArrowUpRight}
                    nada="masuk"
                />
                <KartuAngka
                    label="Total pengeluaran"
                    value={formatRupiah(totalPengeluaran)}
                    icon={ArrowDownRight}
                    nada="keluar"
                />
                <KartuAngka
                    label="Saldo bersih"
                    value={formatRupiah(saldoBersih)}
                    keterangan="Pemasukan dikurangi pengeluaran pada periode ini"
                    icon={Scale}
                />
            </div>

            <ToggleGroup
                type="single"
                variant="outline"
                value={jenis}
                onValueChange={(v) => v && setJenis(v)}
                aria-label="Tampilkan jenis"
                className="w-fit"
            >
                <ToggleGroupItem value="semua" className="min-h-11 px-4">
                    Semua
                </ToggleGroupItem>
                <ToggleGroupItem value="masuk" className="min-h-11 px-4">
                    Pemasukan
                </ToggleGroupItem>
                <ToggleGroupItem value="keluar" className="min-h-11 px-4">
                    Pengeluaran
                </ToggleGroupItem>
            </ToggleGroup>

            <div>
                <Heading variant="small" title="Saldo Kas & Bank" />
                <div className="mt-2 overflow-x-auto rounded-lg border bg-card">
                    <Table className="tabel-kartu w-full text-sm">
                        <TableHeader className="bg-muted/50 text-left">
                            <TableRow>
                                <TableHead className="p-3 font-medium">
                                    Nama Akun
                                </TableHead>
                                <TableHead className="p-3 font-medium">
                                    Jenis
                                </TableHead>
                                <TableHead className="p-3 font-medium">
                                    Saldo
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {saldoKasBank.map((a) => (
                                <TableRow key={a.id} className="border-t">
                                    <TableCell
                                        data-label="Nama Akun"
                                        className="p-3"
                                    >
                                        {a.nama}
                                    </TableCell>
                                    <TableCell
                                        data-label="Jenis"
                                        className="p-3"
                                    >
                                        {a.jenis === 'kas' ? 'Kas' : 'Bank'}
                                    </TableCell>
                                    <TableCell
                                        data-label="Saldo"
                                        className="p-3"
                                    >
                                        {formatRupiah(a.saldo)}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </div>

            {kategori.length > 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle>
                            Pemasukan & Pengeluaran per Kategori
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ResponsiveContainer
                            width="100%"
                            height={Math.max(160, kategori.length * 36)}
                        >
                            <BarChart
                                data={kategori.map((row) => ({
                                    ...row,
                                    total: Number(row.total),
                                }))}
                                layout="vertical"
                                margin={{
                                    left: 12,
                                    right: 24,
                                }}
                            >
                                <CartesianGrid
                                    horizontal={false}
                                    stroke="var(--border)"
                                />
                                <XAxis
                                    type="number"
                                    stroke="var(--muted-foreground)"
                                    fontSize={12}
                                    tickFormatter={(v) => ringkas.format(v)}
                                />
                                <YAxis
                                    type="category"
                                    dataKey="kategori"
                                    width={140}
                                    stroke="var(--muted-foreground)"
                                    fontSize={12}
                                    tickLine={false}
                                />
                                <Tooltip
                                    formatter={(value) =>
                                        formatRupiah(Number(value))
                                    }
                                    contentStyle={{
                                        background: 'var(--popover)',
                                        border: '1px solid var(--border)',
                                        borderRadius: 8,
                                        color: 'var(--popover-foreground)',
                                    }}
                                />
                                <Bar
                                    dataKey="total"
                                    isAnimationActive={false}
                                    radius={[0, 4, 4, 0]}
                                    maxBarSize={18}
                                >
                                    {kategori.map((row, i) => (
                                        <Cell
                                            key={i}
                                            fill={
                                                JENIS_COLOR[row.jenis] ?? '#999'
                                            }
                                        />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                        <div className="mt-3 flex gap-4 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1.5">
                                <span
                                    className="size-2.5 rounded-full"
                                    style={{
                                        backgroundColor: JENIS_COLOR.masuk,
                                    }}
                                />
                                Pemasukan
                            </span>
                            <span className="flex items-center gap-1.5">
                                <span
                                    className="size-2.5 rounded-full"
                                    style={{
                                        backgroundColor: JENIS_COLOR.keluar,
                                    }}
                                />
                                Pengeluaran
                            </span>
                        </div>
                    </CardContent>
                </Card>
            )}

            <div>
                <Heading variant="small" title="Rekap per Kategori" />
                <div className="mt-2 overflow-x-auto rounded-lg border bg-card">
                    <Table className="tabel-kartu w-full text-sm">
                        <TableHeader className="bg-muted/50 text-left">
                            <TableRow>
                                <TableHead className="p-3 font-medium">
                                    Jenis
                                </TableHead>
                                <TableHead className="p-3 font-medium">
                                    Kategori
                                </TableHead>
                                <TableHead className="p-3 font-medium">
                                    Total
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {kategori.map((row, i) => (
                                <TableRow key={i} className="border-t">
                                    <TableCell
                                        data-label="Jenis"
                                        className="p-3 capitalize"
                                    >
                                        {row.jenis}
                                    </TableCell>
                                    <TableCell
                                        data-label="Kategori"
                                        className="p-3"
                                    >
                                        {row.kategori}
                                    </TableCell>
                                    <TableCell
                                        data-label="Total"
                                        className="p-3"
                                    >
                                        {formatRupiah(row.total)}
                                    </TableCell>
                                </TableRow>
                            ))}
                            {kategori.length === 0 && (
                                <TableRow>
                                    <TableCell
                                        className="p-3 text-muted-foreground"
                                        colSpan={3}
                                    >
                                        Belum ada transaksi pada periode ini.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
            </div>

            <div>
                <Heading variant="small" title="Buku Besar" />
                <div className="mt-2 max-h-96 overflow-x-auto overflow-y-auto rounded-lg border bg-card">
                    <Table className="tabel-kartu w-full text-sm">
                        <TableHeader className="bg-muted/50 text-left">
                            <TableRow>
                                <TableHead className="p-3 font-medium">
                                    Tanggal
                                </TableHead>
                                <TableHead className="p-3 font-medium">
                                    Akun
                                </TableHead>
                                <TableHead className="p-3 font-medium">
                                    Debit
                                </TableHead>
                                <TableHead className="p-3 font-medium">
                                    Kredit
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {bukuBesar.map((row) => (
                                <TableRow key={row.id} className="border-t">
                                    <TableCell
                                        data-label="Tanggal"
                                        className="p-3 text-xs"
                                    >
                                        {formatTanggal(row.tanggal)}
                                    </TableCell>
                                    <TableCell
                                        data-label="Akun"
                                        className="p-3"
                                    >
                                        {row.akun}
                                    </TableCell>
                                    <TableCell
                                        data-label="Debit"
                                        className="p-3"
                                    >
                                        {Number(row.debit) > 0
                                            ? formatRupiah(row.debit)
                                            : '-'}
                                    </TableCell>
                                    <TableCell
                                        data-label="Kredit"
                                        className="p-3"
                                    >
                                        {Number(row.kredit) > 0
                                            ? formatRupiah(row.kredit)
                                            : '-'}
                                    </TableCell>
                                </TableRow>
                            ))}
                            {bukuBesar.length === 0 && (
                                <TableRow>
                                    <TableCell
                                        className="p-3 text-muted-foreground"
                                        colSpan={4}
                                    >
                                        Belum ada jurnal pada periode ini.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
            </div>
        </div>
    );
}
LaporanPerUnit.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
        {
            title: 'Laporan per Unit',
            href: '#',
        },
    ],
};
