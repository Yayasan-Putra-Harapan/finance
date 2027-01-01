import { useState } from 'react';
import {
    Bar,
    BarChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { cn, formatPeriode, formatRupiah, rupiahSingkat } from '@/lib/utils';

export const SERI = [
    { key: 'masuk', label: 'Pemasukan', warna: 'var(--viz-masuk)' },
    { key: 'keluar', label: 'Pengeluaran', warna: 'var(--viz-keluar)' },
];

export const TOOLTIP = {
    background: 'var(--popover)',
    border: '1px solid var(--border)',
    borderRadius: 8,
    color: 'var(--popover-foreground)',
    fontSize: 13,
};

export function Titik({ warna }) {
    return (
        <span
            aria-hidden="true"
            className="size-2.5 shrink-0 rounded-sm"
            style={{ backgroundColor: warna }}
        />
    );
}

const bulanSingkat = (v) => formatPeriode(v).split(' ')[0];

/**
 * Batang pemasukan vs pengeluaran. Legenda adalah tombol: klik untuk
 * menyembunyikan satu seri; angkanya total seluruh data yang tampil.
 */
export function PemasukanPengeluaranChart({
    data,
    kunci = 'bulan',
    labelX = bulanSingkat,
    format = formatPeriode,
    judulKolom = 'Bulan',
    tabel = true,
}) {
    const [sembunyi, setSembunyi] = useState([]);
    const baris = data;
    const total = (k) => baris.reduce((n, d) => n + d[k], 0);

    const ubah = (k) =>
        setSembunyi((p) =>
            p.includes(k)
                ? p.filter((x) => x !== k)
                : p.length < SERI.length - 1
                  ? [...p, k]
                  : p,
        );

    return (
        <>
            <div className="mb-3 flex flex-wrap items-center gap-2">
                {SERI.map((s) => {
                    const mati = sembunyi.includes(s.key);

                    return (
                        <button
                            key={s.key}
                            type="button"
                            aria-pressed={!mati}
                            onClick={() => ubah(s.key)}
                            className={cn(
                                'flex min-h-11 items-center gap-2 rounded-lg border px-3 text-left transition hover:bg-muted',
                                mati ? 'opacity-50' : 'bg-muted/40',
                            )}
                        >
                            <Titik warna={s.warna} />
                            <span>
                                <span className="block text-sm text-muted-foreground">
                                    {s.label}
                                </span>
                                <span className="tabular text-sm font-semibold">
                                    {formatRupiah(total(s.key))}
                                </span>
                            </span>
                        </button>
                    );
                })}
            </div>
            <ResponsiveContainer width="100%" height={280}>
                <BarChart
                    data={baris}
                    barGap={2}
                    margin={{ left: 0, right: 0 }}
                >
                    <CartesianGrid vertical={false} stroke="var(--border)" />
                    <XAxis
                        dataKey={kunci}
                        tickFormatter={labelX}
                        tickLine={false}
                        interval={kunci === 'unit' ? 0 : 'preserveEnd'}
                        height={kunci === 'unit' ? 52 : 30}
                        stroke="var(--muted-foreground)"
                        tick={{
                            fontSize: '0.875rem',
                            width: kunci === 'unit' ? 110 : undefined,
                        }}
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
                    <Tooltip
                        cursor={{ fill: 'var(--muted)' }}
                        contentStyle={TOOLTIP}
                        labelFormatter={format}
                        formatter={(v, nama) => [formatRupiah(v), nama]}
                    />
                    {SERI.filter((s) => !sembunyi.includes(s.key)).map((s) => (
                        <Bar
                            key={s.key}
                            dataKey={s.key}
                            name={s.label}
                            fill={s.warna}
                            radius={[4, 4, 0, 0]}
                            maxBarSize={28}
                            minPointSize={(v) => (v > 0 ? 4 : 0)}
                            isAnimationActive={false}
                        />
                    ))}
                </BarChart>
            </ResponsiveContainer>
            {tabel && (
                <details className="mt-2 text-sm">
                    <summary className="flex min-h-11 cursor-pointer items-center font-medium text-primary">
                        Lihat angkanya
                    </summary>
                    <div className="overflow-x-auto">
                        <table className="tabular w-full text-right text-xs">
                            <thead className="text-muted-foreground">
                                <tr>
                                    <th className="py-1 text-left font-medium">
                                        {judulKolom}
                                    </th>
                                    {SERI.map((s) => (
                                        <th key={s.key} className="font-medium">
                                            {s.label}
                                        </th>
                                    ))}
                                    <th className="font-medium">Selisih</th>
                                </tr>
                            </thead>
                            <tbody>
                                {baris.map((d) => (
                                    <tr key={d[kunci]} className="border-t">
                                        <td className="py-1 text-left">
                                            {format(d[kunci])}
                                        </td>
                                        <td>{formatRupiah(d.masuk)}</td>
                                        <td>{formatRupiah(d.keluar)}</td>
                                        <td>
                                            {formatRupiah(d.masuk - d.keluar)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </details>
            )}
        </>
    );
}
