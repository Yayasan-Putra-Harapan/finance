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
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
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
                <ToggleGroup
                    type="single"
                    variant="outline"
                    value={seri}
                    onValueChange={(v) => v && setSeri(v)}
                    aria-label="Pilih yang ditampilkan"
                    className="flex-wrap"
                >
                    <ToggleGroupItem value="semua" className="gap-1.5 px-2.5">
                        Keduanya
                    </ToggleGroupItem>
                    {SERI.map((s) => (
                        <ToggleGroupItem
                            key={s.key}
                            value={s.key}
                            className="gap-1.5 px-2.5"
                        >
                            <Titik warna={s.warna} />
                            {s.label}
                        </ToggleGroupItem>
                    ))}
                </ToggleGroup>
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
                            width={84}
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

                <div className="rounded-lg bg-muted p-4">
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
                                selisih >= 0 ? 'Lebih' : 'Kurang',
                                Math.abs(selisih),
                                selisih >= 0 ? 'border-saldo' : 'border-bahaya',
                            ],
                        ].map(([label, nilai, garis]) => (
                            <div
                                key={label}
                                className={cn('border-l-4 pl-3', garis)}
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
