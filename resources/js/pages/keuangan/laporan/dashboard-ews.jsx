import { TombolCetak } from '@/components/lembar-cetak';
import { Head } from '@inertiajs/react';
import { Download } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    LabelList,
    ReferenceLine,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { STATUS, Titik } from '@/components/dashboard-charts';
import { EwsBadge } from '@/components/ews-badge';
import Heading from '@/components/heading';
import { PilihTahun } from '@/components/pilih-tahun';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { UnitFilter } from '@/components/unit-filter';
import { cn, formatRupiah } from '@/lib/utils';
import { dashboard } from '@/routes';
import { dashboardEws } from '@/routes/keuangan/laporan';

const WARNA = Object.fromEntries(STATUS.map((s) => [s.key, s.warna]));

// Kartu ringkasan memakai warna status yang sama dengan lencana EWS.
const KARTU = {
    aman: 'bg-green-50 text-green-900 dark:bg-green-950/40 dark:text-green-200',
    waspada:
        'bg-yellow-50 text-yellow-900 dark:bg-yellow-950/40 dark:text-yellow-200',
    kritis: 'bg-orange-50 text-orange-900 dark:bg-orange-950/40 dark:text-orange-200',
    melebihi_anggaran:
        'bg-red-50 text-red-900 dark:bg-red-950/40 dark:text-red-200',
};

const potong = (t) => (t.length > 40 ? `${t.slice(0, 39)}…` : t);

function TooltipEws({ active, payload }) {
    if (!active || !payload?.length) {
        return null;
    }

    const a = payload[0].payload;

    return (
        <div className="rounded-lg border bg-popover p-3 text-sm text-popover-foreground shadow-md">
            <p className="font-medium">{a.unit}</p>
            <p className="text-xs text-muted-foreground">{a.kategori}</p>
            <dl className="tabular mt-2 grid grid-cols-[auto_auto] gap-x-4 gap-y-0.5 text-xs">
                <dt className="text-muted-foreground">Pagu</dt>
                <dd className="text-right">{formatRupiah(a.pagu)}</dd>
                <dt className="text-muted-foreground">Realisasi</dt>
                <dd className="text-right">{formatRupiah(a.realisasi)}</dd>
                <dt className="text-muted-foreground">Kecepatan serapan</dt>
                <dd className="text-right">{a.rasio_serapan.toFixed(2)}x</dd>
            </dl>
            <div className="mt-2">
                <EwsBadge status={a.status_ews} />
            </div>
        </div>
    );
}

export default function DashboardEws({
    anggarans,
    ringkasan,
    units,
    filterUnitId,
    tahun,
    daftarTahun,
}) {
    // ?status= dari dashboard utama membuka halaman ini sudah tersaring.
    const [status, setStatus] = useState(() => {
        const s =
            typeof window === 'undefined'
                ? null
                : new URLSearchParams(window.location.search).get('status');

        return s in KARTU ? s : null;
    });
    const [sorot, setSorot] = useState(null);

    const baris = anggarans
        .filter((a) => !status || a.status_ews === status)
        .sort((a, b) => b.rasio_serapan - a.rasio_serapan);
    const data = baris.map((a) => ({
        ...a,
        label: `${a.unit} · ${a.kategori}`,
    }));
    const maks = Math.max(1.2, ...baris.map((a) => a.rasio_serapan));

    return (
        <div className="flex flex-1 flex-col gap-6 p-4">
            <Head title="Peringatan Anggaran" />

            <Heading
                title="Peringatan Anggaran (EWS)"
                description={`Status anggaran pengeluaran tiap unit dan kategori tahun ${tahun}. Klik kartu status untuk menyaring grafik dan tabel.`}
            />

            <div className="flex flex-wrap items-center gap-4">
                <UnitFilter
                    units={units}
                    value={filterUnitId}
                    action={dashboardEws().url}
                    tahun={tahun}
                />
                <PilihTahun tahun={tahun} daftar={daftarTahun} />
                <TombolCetak />
                <Button asChild variant="outline" size="sm">
                    <a
                        href={`/keuangan/laporan/dashboard-ews/export?tahun=${tahun}${filterUnitId ? `&unit_id=${filterUnitId}` : ''}`}
                    >
                        <Download className="mr-1.5 size-4" />
                        Ekspor CSV
                    </a>
                </Button>
            </div>

            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                {STATUS.map((c) => (
                    <button
                        key={c.key}
                        type="button"
                        aria-pressed={status === c.key}
                        onClick={() =>
                            setStatus(status === c.key ? null : c.key)
                        }
                        className={cn(
                            'min-h-11 rounded-xl border border-transparent p-4 text-left transition hover:brightness-95',
                            KARTU[c.key],
                            status === c.key && 'ring-2 ring-foreground/60',
                            status && status !== c.key && 'opacity-50',
                        )}
                    >
                        <span className="block text-sm font-medium opacity-80">
                            {c.label}
                        </span>
                        <span className="tabular mt-2 block text-3xl font-bold">
                            {ringkasan[c.key] ?? 0}
                        </span>
                        <span className="text-xs opacity-70">RAB</span>
                    </button>
                ))}
            </div>

            {data.length > 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle>Kecepatan serapan per kategori</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="mb-3 text-sm text-muted-foreground">
                            Serapan dibanding waktu yang sudah berjalan. Garis
                            putus-putus 1,0 berarti sesuai jadwal; makin ke
                            kanan makin cepat habis. Warna batang mengikuti
                            status.
                        </p>
                        <ResponsiveContainer
                            width="100%"
                            height={Math.max(180, data.length * 40)}
                        >
                            <BarChart
                                data={data}
                                layout="vertical"
                                margin={{ left: 4, right: 48, top: 16 }}
                                onMouseLeave={() => setSorot(null)}
                            >
                                <CartesianGrid
                                    horizontal={false}
                                    stroke="var(--border)"
                                />
                                <XAxis
                                    type="number"
                                    domain={[0, Math.ceil(maks * 10) / 10]}
                                    tickFormatter={(v) => `${v}x`}
                                    stroke="var(--muted-foreground)"
                                    fontSize={12}
                                    tickLine={false}
                                />
                                <YAxis
                                    type="category"
                                    dataKey="label"
                                    width={230}
                                    tickFormatter={potong}
                                    stroke="var(--muted-foreground)"
                                    fontSize={12}
                                    tickLine={false}
                                    axisLine={false}
                                />
                                <ReferenceLine
                                    x={1}
                                    stroke="var(--muted-foreground)"
                                    strokeDasharray="4 4"
                                    label={{
                                        value: 'Sesuai jadwal',
                                        position: 'top',
                                        fontSize: 11,
                                        fill: 'var(--muted-foreground)',
                                    }}
                                />
                                <Tooltip
                                    cursor={{ fill: 'var(--muted)' }}
                                    content={<TooltipEws />}
                                />
                                <Bar
                                    dataKey="rasio_serapan"
                                    radius={[0, 4, 4, 0]}
                                    maxBarSize={20}
                                    isAnimationActive={false}
                                    onMouseEnter={(d) => setSorot(d.id)}
                                >
                                    {data.map((a) => (
                                        <Cell
                                            key={a.id}
                                            fill={WARNA[a.status_ews] ?? '#999'}
                                            fillOpacity={
                                                sorot && sorot !== a.id
                                                    ? 0.35
                                                    : 1
                                            }
                                        />
                                    ))}
                                    <LabelList
                                        dataKey="rasio_serapan"
                                        position="right"
                                        formatter={(v) => `${v.toFixed(2)}x`}
                                        fontSize={12}
                                        fill="var(--foreground)"
                                    />
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                        <ul className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
                            {STATUS.map((s) => (
                                <li
                                    key={s.key}
                                    className="flex items-center gap-1.5"
                                >
                                    <Titik warna={s.warna} />
                                    {s.label}
                                </li>
                            ))}
                        </ul>
                    </CardContent>
                </Card>
            )}

            <div className="overflow-x-auto rounded-lg border bg-card">
                <Table className="tabel-kartu w-full text-sm">
                    <TableHeader className="bg-muted/50 text-left">
                        <TableRow>
                            {[
                                'Unit',
                                'Kategori',
                                'Pagu',
                                'Realisasi',
                                'Kecepatan serapan',
                                'Proyeksi terhadap pagu',
                                'Status',
                            ].map((h) => (
                                <TableHead key={h} className="p-3 font-medium">
                                    {h}
                                </TableHead>
                            ))}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {baris.map((a) => {
                            const persen =
                                a.pagu > 0 ? (a.realisasi / a.pagu) * 100 : 0;

                            return (
                                <TableRow
                                    key={a.id}
                                    onMouseEnter={() => setSorot(a.id)}
                                    onMouseLeave={() => setSorot(null)}
                                    className={cn(
                                        'border-t',
                                        sorot === a.id && 'bg-muted/60',
                                    )}
                                >
                                    <TableCell
                                        data-label="Unit"
                                        className="p-3"
                                    >
                                        {a.unit}
                                    </TableCell>
                                    <TableCell
                                        data-label="Kategori"
                                        className="p-3"
                                    >
                                        {a.kategori}
                                    </TableCell>
                                    <TableCell
                                        data-label="Pagu"
                                        className="tabular p-3"
                                    >
                                        {formatRupiah(a.pagu)}
                                    </TableCell>
                                    <TableCell
                                        data-label="Realisasi"
                                        className="tabular min-w-40 p-3"
                                    >
                                        {formatRupiah(a.realisasi)}
                                        <div
                                            aria-hidden="true"
                                            className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted"
                                        >
                                            <div
                                                className="h-full"
                                                style={{
                                                    width: `${Math.min(persen, 100)}%`,
                                                    backgroundColor:
                                                        WARNA[a.status_ews],
                                                }}
                                            />
                                        </div>
                                        <span className="text-xs text-muted-foreground">
                                            {Math.round(persen)}% dari pagu
                                        </span>
                                    </TableCell>
                                    <TableCell
                                        data-label="Kecepatan serapan"
                                        className="tabular p-3"
                                    >
                                        {a.rasio_serapan.toLocaleString(
                                            'id-ID',
                                            { maximumFractionDigits: 2 },
                                        )}
                                        x
                                    </TableCell>
                                    <TableCell
                                        data-label="Proyeksi terhadap pagu"
                                        className="p-3"
                                    >
                                        {a.rasio_proyeksi === null
                                            ? 'Riwayat kurang dari 6 bulan'
                                            : `${(a.rasio_proyeksi * 100).toFixed(1)}%`}
                                    </TableCell>
                                    <TableCell
                                        data-label="Status"
                                        className="p-3"
                                    >
                                        <EwsBadge status={a.status_ews} />
                                    </TableCell>
                                </TableRow>
                            );
                        })}
                        {baris.length === 0 && (
                            <TableRow>
                                <TableCell
                                    className="p-3 text-muted-foreground"
                                    colSpan={7}
                                >
                                    {status
                                        ? 'Tidak ada RAB dengan status ini.'
                                        : `Belum ada RAB pengeluaran yang disetujui pada ${tahun}.`}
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
            title: 'Peringatan Anggaran',
            href: dashboardEws(),
        },
    ],
};
