import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    ResponsiveContainer,
    XAxis,
    YAxis,
} from 'recharts';
import { SERI, Titik } from '@/components/dashboard-charts';
import { TombolPilihan } from '@/components/filter-daftar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn, formatPeriode, formatRupiah, rupiahSingkat } from '@/lib/utils';

const namaBulan = (v) =>
    new Date(`${v}-01T00:00:00`).toLocaleDateString('id-ID', {
        month: 'long',
        year: 'numeric',
    });

/** Pemasukan dan pengeluaran per bulan. Tekan satu bulan, atau pakai tombol panah, untuk melihat angkanya. */
export function ArusKas({ data, tahun }) {
    const [seri, setSeri] = useState('semua');
    const [pilihan, setPilihan] = useState(null);
    // Data berganti saat tahun diganti, jadi bulan terakhir dipakai bila pilihan lama tidak ada lagi.
    const ditemukan = data.findIndex((d) => d.bulan === pilihan);
    const posisi = ditemukan < 0 ? data.length - 1 : ditemukan;
    const bulan = data[posisi];
    const selisih = bulan.masuk - bulan.keluar;
    const geser = (n) => setPilihan(data[posisi + n].bulan);

    return (
        <Card>
            <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
                <CardTitle className="text-lg">
                    Pemasukan dan pengeluaran {tahun}
                </CardTitle>
                <TombolPilihan
                    label="Pilih yang ditampilkan"
                    value={seri}
                    onChange={setSeri}
                    items={[
                        ['semua', 'Semua'],
                        ...SERI.map((s) => [
                            s.key,
                            <span
                                key={s.key}
                                className="inline-flex items-center gap-1.5"
                            >
                                <Titik warna={s.warna} />
                                {s.label}
                            </span>,
                        ]),
                    ]}
                />
            </CardHeader>
            <CardContent className="@container space-y-4">
                <ResponsiveContainer width="100%" height={260}>
                    <BarChart
                        data={data}
                        barGap={2}
                        margin={{ left: 0, right: 0, top: 4 }}
                        onClick={(e) =>
                            e?.activeLabel && setPilihan(e.activeLabel)
                        }
                        className="cursor-pointer"
                    >
                        <CartesianGrid
                            vertical={false}
                            stroke="var(--border)"
                        />
                        <XAxis
                            dataKey="bulan"
                            tickFormatter={(v) =>
                                formatPeriode(v).split(' ')[0]
                            }
                            tickLine={false}
                            minTickGap={4}
                            stroke="var(--muted-foreground)"
                            tick={{ fontSize: '0.875rem' }}
                        />
                        <YAxis
                            width="auto"
                            tickFormatter={(v) =>
                                rupiahSingkat(v).replace(/^Rp\s/, '')
                            }
                            tickLine={false}
                            axisLine={false}
                            stroke="var(--muted-foreground)"
                            tick={{ fontSize: '0.875rem' }}
                        />
                        {SERI.filter(
                            (s) => seri === 'semua' || seri === s.key,
                        ).map((s) => (
                            <Bar
                                key={s.key}
                                dataKey={s.key}
                                fill={s.warna}
                                radius={[4, 4, 0, 0]}
                                maxBarSize={32}
                                minPointSize={(v) => (v > 0 ? 4 : 0)}
                                isAnimationActive={false}
                            >
                                {data.map((d) => (
                                    <Cell
                                        key={d.bulan}
                                        fillOpacity={
                                            d.bulan === bulan.bulan ? 1 : 0.4
                                        }
                                    />
                                ))}
                            </Bar>
                        ))}
                    </BarChart>
                </ResponsiveContainer>

                <div className="rounded-lg bg-muted p-4 max-sm:p-3">
                    <div className="flex items-center justify-between gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            aria-label="Bulan sebelumnya"
                            disabled={posisi === 0}
                            onClick={() => geser(-1)}
                        >
                            <ChevronLeft />
                        </Button>
                        <p className="font-semibold" aria-live="polite">
                            {namaBulan(bulan.bulan)}
                        </p>
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            aria-label="Bulan berikutnya"
                            disabled={posisi === data.length - 1}
                            onClick={() => geser(1)}
                        >
                            <ChevronRight />
                        </Button>
                    </div>
                    <dl className="mt-3 grid gap-3 @lg:grid-cols-3">
                        {[
                            ['Pemasukan', bulan.masuk, 'border-masuk'],
                            ['Pengeluaran', bulan.keluar, 'border-keluar'],
                            [
                                selisih >= 0 ? 'Surplus' : 'Defisit',
                                Math.abs(selisih),
                                selisih >= 0 ? 'border-saldo' : 'border-bahaya',
                            ],
                        ].map(([label, nilai, garis]) => (
                            <div
                                key={label}
                                className={cn(
                                    'flex flex-wrap justify-between gap-x-3 border-l-4 pl-3 @lg:block',
                                    garis,
                                )}
                            >
                                <dt>{label}</dt>
                                <dd className="tabular font-semibold">
                                    {formatRupiah(nilai)}
                                </dd>
                            </div>
                        ))}
                    </dl>
                </div>
            </CardContent>
        </Card>
    );
}
