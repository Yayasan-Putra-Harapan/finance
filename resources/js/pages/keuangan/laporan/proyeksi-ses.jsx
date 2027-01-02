import { Form, Head, router } from '@inertiajs/react';
import {
    Area,
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    ComposedChart,
    LabelList,
    Legend,
    Line,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import LaporanController from '@/actions/App/Http/Controllers/Keuangan/LaporanController';
import { TOOLTIP } from '@/components/dashboard-charts';
import { Tabel } from '@/components/data-page';
import { TombolPilihan } from '@/components/filter-daftar';
import { PilihUnit } from '@/components/filter-laporan';
import { KartuGrafik } from '@/components/grafik';
import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TableCell, TableRow } from '@/components/ui/table';
import { formatPeriode, formatRupiah, rupiahSingkat } from '@/lib/utils';
import { dashboard } from '@/routes';
import { proyeksiSes } from '@/routes/keuangan/laporan';

const TICK = { fontSize: '0.875rem' };
const persen = (v) =>
    `${v.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;

export default function ProyeksiSes({
    unit,
    units,
    kategoriTersedia,
    kategori,
    deretHistoris,
    hasil,
    cukupData,
    minBulan,
}) {
    const bulan = Object.entries(deretHistoris);
    const grafik = bulan.map(([periode, nilai]) => ({
        periode,
        aktual: nilai,
        proyeksi: undefined,
    }));

    if (hasil && grafik.length > 0) {
        grafik[grafik.length - 1].proyeksi = grafik[grafik.length - 1].aktual;
        grafik.push({
            periode: 'Perkiraan',
            aktual: undefined,
            proyeksi: hasil.proyeksi,
        });
    }

    return (
        <div className="flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6">
            <Head title={`Proyeksi SES - ${unit.nama}`} />

            <Heading
                title="Proyeksi Pengeluaran (SES)"
                description={unit.nama}
                actions={
                    <PilihUnit
                        units={units}
                        unitId={unit.id}
                        alamat={proyeksiSes}
                    />
                }
            />

            {kategoriTersedia.length > 0 && (
                <TombolPilihan
                    label="Kategori pengeluaran"
                    value={kategori}
                    items={kategoriTersedia.map((k) => [k, k])}
                    onChange={(k) =>
                        router.get(
                            proyeksiSes(unit.id).url,
                            { kategori: k },
                            { preserveScroll: true },
                        )
                    }
                />
            )}

            {!cukupData && (
                <p className="rounded-xl border border-dashed p-5">
                    Riwayat pengeluaran belum cukup. Perkiraan membutuhkan
                    paling sedikit {minBulan} bulan, sekarang baru ada{' '}
                    {bulan.length} bulan.
                </p>
            )}

            {cukupData && hasil && (
                <section className="flex flex-wrap items-end justify-between gap-4 rounded-xl bg-violet-800 p-6 text-white">
                    <div>
                        <h2>
                            Perkiraan pengeluaran {kategori} bulan berikutnya
                        </h2>
                        <p className="tabular mt-1 text-3xl font-bold tracking-tight">
                            {formatRupiah(hasil.proyeksi)}
                        </p>
                        <p className="mt-1">
                            Kesalahan rata-rata (MAPE) {persen(hasil.mape)}
                        </p>
                    </div>
                    <Form
                        {...LaporanController.simpanProyeksiSes.form(unit.id)}
                    >
                        {({ processing }) => (
                            <>
                                <input
                                    type="hidden"
                                    name="kategori"
                                    value={kategori ?? ''}
                                />
                                <Button
                                    size="lg"
                                    variant="secondary"
                                    disabled={processing}
                                >
                                    Simpan perkiraan ini
                                </Button>
                            </>
                        )}
                    </Form>
                </section>
            )}

            {grafik.length > 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">
                            Pengeluaran {kategori} per bulan
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ResponsiveContainer width="100%" height={320}>
                            <ComposedChart
                                data={grafik}
                                margin={{ left: 0, right: 16, top: 8 }}
                            >
                                <CartesianGrid
                                    stroke="var(--border)"
                                    vertical={false}
                                />
                                <XAxis
                                    dataKey="periode"
                                    tickFormatter={formatPeriode}
                                    minTickGap={16}
                                    stroke="var(--muted-foreground)"
                                    tick={TICK}
                                />
                                <YAxis
                                    width={84}
                                    tickFormatter={(v) =>
                                        rupiahSingkat(v).replace(/^Rp\s/, '')
                                    }
                                    tickLine={false}
                                    axisLine={false}
                                    stroke="var(--muted-foreground)"
                                    tick={TICK}
                                />
                                <Tooltip
                                    labelFormatter={formatPeriode}
                                    formatter={(v) => formatRupiah(Number(v))}
                                    contentStyle={TOOLTIP}
                                />
                                <Legend wrapperStyle={TICK} />
                                <Area
                                    type="linear"
                                    dataKey="aktual"
                                    fill="var(--viz-keluar)"
                                    fillOpacity={0.15}
                                    name="Pengeluaran"
                                    stroke="var(--viz-keluar)"
                                    strokeWidth={2.5}
                                    dot={{ r: 3 }}
                                    connectNulls={false}
                                    isAnimationActive={false}
                                />
                                <Line
                                    type="linear"
                                    dataKey="proyeksi"
                                    name="Perkiraan"
                                    stroke="var(--viz-kategori-2)"
                                    strokeWidth={2.5}
                                    strokeDasharray="6 5"
                                    dot={{ r: 4 }}
                                    connectNulls
                                    isAnimationActive={false}
                                />
                            </ComposedChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
            )}

            {cukupData && hasil && (
                <KartuGrafik judul="Kesalahan rata-rata (MAPE) tiap alpha">
                    <ResponsiveContainer width="100%" height={260}>
                        <BarChart
                            data={hasil.uji}
                            margin={{ left: 0, right: 0, top: 24 }}
                        >
                            <XAxis
                                dataKey="alpha"
                                tickFormatter={(v) => v.toLocaleString('id-ID')}
                                tickLine={false}
                                interval={0}
                                stroke="var(--muted-foreground)"
                                tick={TICK}
                            />
                            <YAxis hide domain={[0, 'dataMax']} />
                            <Tooltip
                                cursor={{ fill: 'var(--muted)' }}
                                labelFormatter={(v) =>
                                    `Alpha ${v.toLocaleString('id-ID')}`
                                }
                                formatter={(v, _, { payload }) => [
                                    `${persen(v)}, perkiraan ${formatRupiah(payload.proyeksi)}`,
                                    'MAPE',
                                ]}
                                contentStyle={TOOLTIP}
                            />
                            <Bar
                                dataKey="mape"
                                maxBarSize={48}
                                radius={[4, 4, 0, 0]}
                                isAnimationActive={false}
                            >
                                {hasil.uji.map((u) => (
                                    <Cell
                                        key={u.alpha}
                                        fill={
                                            u.alpha === hasil.alpha
                                                ? 'var(--viz-keluar)'
                                                : 'var(--viz-lain)'
                                        }
                                    />
                                ))}
                                <LabelList
                                    dataKey="mape"
                                    position="top"
                                    formatter={(v) =>
                                        v.toLocaleString('id-ID', {
                                            maximumFractionDigits: 1,
                                        })
                                    }
                                    fill="var(--foreground)"
                                    fontSize="0.875rem"
                                />
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                    <p className="mt-3 flex items-center gap-2">
                        <span
                            aria-hidden="true"
                            className="size-4 rounded bg-keluar"
                        />
                        Alpha yang dipakai:{' '}
                        {hasil.alpha.toLocaleString('id-ID')}
                    </p>
                </KartuGrafik>
            )}

            {bulan.length > 0 && (
                <details className="rounded-xl border bg-card px-5 max-sm:px-4">
                    <summary className="flex min-h-14 cursor-pointer items-center text-lg font-semibold">
                        Angka tiap bulan
                    </summary>
                    <div className="pb-5">
                        <Tabel kartu={false} kolom={['Bulan', 'Pengeluaran']}>
                            {bulan.toReversed().map(([periode, nilai]) => (
                                <TableRow key={periode}>
                                    <TableCell>
                                        {formatPeriode(periode)}
                                    </TableCell>
                                    <TableCell className="tabular">
                                        {formatRupiah(nilai)}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </Tabel>
                    </div>
                </details>
            )}
        </div>
    );
}

ProyeksiSes.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Proyeksi SES', href: '#' },
    ],
};
