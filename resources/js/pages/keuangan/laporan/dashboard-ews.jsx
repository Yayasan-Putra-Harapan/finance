import { Head } from '@inertiajs/react';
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
    ReferenceLine,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { EwsBadge } from '@/components/ews-badge';
import Heading from '@/components/heading';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { UnitFilter } from '@/components/unit-filter';
import { formatRupiah } from '@/lib/utils';
import { dashboard } from '@/routes';
import { dashboardEws } from '@/routes/keuangan/laporan';
const STATUS_COLOR = {
    aman: '#22c55e',
    waspada: '#eab308',
    kritis: '#f97316',
    melebihi_anggaran: '#ef4444',
};
// Kartu ringkasan memakai warna status yang sama dengan lencana EWS.
const KARTU = {
    aman: 'bg-green-50 text-green-900 dark:bg-green-950/40 dark:text-green-200',
    waspada:
        'bg-yellow-50 text-yellow-900 dark:bg-yellow-950/40 dark:text-yellow-200',
    kritis: 'bg-orange-50 text-orange-900 dark:bg-orange-950/40 dark:text-orange-200',
    melebihi_anggaran:
        'bg-red-50 text-red-900 dark:bg-red-950/40 dark:text-red-200',
};

export default function DashboardEws({
    anggarans,
    ringkasan,
    units,
    filterUnitId,
}) {
    const cards = [
        {
            key: 'aman',
            label: 'Aman',
        },
        {
            key: 'waspada',
            label: 'Waspada',
        },
        {
            key: 'kritis',
            label: 'Kritis',
        },
        {
            key: 'melebihi_anggaran',
            label: 'Melebihi Anggaran',
        },
    ];
    return (
        <div className="flex flex-1 flex-col gap-6 p-4">
            <Head title="Dashboard EWS" />

            <Heading
                title="Dashboard Early Warning System"
                description="Status anggaran pengeluaran tiap unit dan kategori. Angka di kartu adalah jumlah RAB."
            />

            <UnitFilter
                units={units}
                value={filterUnitId}
                action={dashboardEws().url}
            />

            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                {cards.map((c) => (
                    <Card key={c.key} className={KARTU[c.key]}>
                        <CardHeader>
                            <CardTitle className="text-sm font-medium opacity-80">
                                {c.label}
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="tabular text-3xl font-bold">
                                {ringkasan[c.key] ?? 0}
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {anggarans.length > 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm font-medium text-muted-foreground">
                            Kecepatan serapan per kategori
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="mb-3 text-sm text-muted-foreground">
                            Perbandingan serapan dengan waktu yang sudah
                            berjalan. Garis putus-putus 1,0 berarti sesuai
                            jadwal. Warna batang mengikuti status, yang dihitung
                            dari proyeksi bila riwayat sudah 6 bulan.
                        </p>
                        <ResponsiveContainer
                            width="100%"
                            height={Math.max(160, anggarans.length * 36)}
                        >
                            <BarChart
                                data={anggarans.map((a) => ({
                                    ...a,
                                    label: `${a.unit} - ${a.kategori}`,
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
                                />
                                <YAxis
                                    type="category"
                                    dataKey="label"
                                    width={180}
                                    stroke="var(--muted-foreground)"
                                    fontSize={12}
                                    tickLine={false}
                                />
                                <ReferenceLine
                                    x={1}
                                    stroke="var(--muted-foreground)"
                                    strokeDasharray="4 4"
                                />
                                <Tooltip
                                    formatter={(value) => [
                                        Number(value).toFixed(2),
                                        'Kecepatan serapan',
                                    ]}
                                    contentStyle={{
                                        background: 'var(--popover)',
                                        border: '1px solid var(--border)',
                                        borderRadius: 8,
                                        color: 'var(--popover-foreground)',
                                    }}
                                />
                                <Bar
                                    dataKey="rasio_serapan"
                                    radius={[0, 4, 4, 0]}
                                    maxBarSize={18}
                                >
                                    {anggarans.map((a) => (
                                        <Cell
                                            key={a.id}
                                            fill={
                                                STATUS_COLOR[a.status_ews] ??
                                                '#999'
                                            }
                                        />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                        <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
                            {Object.entries(STATUS_COLOR).map(
                                ([status, color]) => (
                                    <span
                                        key={status}
                                        className="flex items-center gap-1.5"
                                    >
                                        <span
                                            className="size-2.5 rounded-full"
                                            style={{
                                                backgroundColor: color,
                                            }}
                                        />
                                        {status === 'melebihi_anggaran'
                                            ? 'Melebihi Anggaran'
                                            : status.charAt(0).toUpperCase() +
                                              status.slice(1)}
                                    </span>
                                ),
                            )}
                        </div>
                    </CardContent>
                </Card>
            )}

            <div className="overflow-x-auto rounded-lg border bg-card">
                <Table className="w-full text-sm">
                    <TableHeader className="bg-muted/50 text-left">
                        <TableRow>
                            <TableHead className="p-3 font-medium">
                                Unit
                            </TableHead>
                            <TableHead className="p-3 font-medium">
                                Kategori
                            </TableHead>
                            <TableHead className="p-3 font-medium">
                                Pagu
                            </TableHead>
                            <TableHead className="p-3 font-medium">
                                Realisasi
                            </TableHead>
                            <TableHead className="p-3 font-medium">
                                Kecepatan serapan
                            </TableHead>
                            <TableHead className="p-3 font-medium">
                                Proyeksi terhadap pagu
                            </TableHead>
                            <TableHead className="p-3 font-medium">
                                Status
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {anggarans.map((a) => (
                            <TableRow key={a.id} className="border-t">
                                <TableCell className="p-3">{a.unit}</TableCell>
                                <TableCell className="p-3">
                                    {a.kategori}
                                </TableCell>
                                <TableCell className="p-3">
                                    {formatRupiah(a.pagu)}
                                </TableCell>
                                <TableCell className="p-3">
                                    {formatRupiah(a.realisasi)}
                                </TableCell>
                                <TableCell className="p-3">
                                    {a.rasio_serapan.toLocaleString('id-ID', {
                                        maximumFractionDigits: 2,
                                    })}
                                    x
                                </TableCell>
                                <TableCell className="p-3">
                                    {a.rasio_proyeksi === null
                                        ? 'Riwayat kurang dari 6 bulan'
                                        : `${(a.rasio_proyeksi * 100).toFixed(1)}%`}
                                </TableCell>
                                <TableCell className="p-3">
                                    <EwsBadge status={a.status_ews} />
                                </TableCell>
                            </TableRow>
                        ))}
                        {anggarans.length === 0 && (
                            <TableRow>
                                <TableCell
                                    className="p-3 text-muted-foreground"
                                    colSpan={7}
                                >
                                    Belum ada RAB pengeluaran yang disetujui.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}
DashboardEws.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
        {
            title: 'Dashboard EWS',
            href: dashboardEws(),
        },
    ],
};
