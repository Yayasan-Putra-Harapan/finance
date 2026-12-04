import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { formatPeriode, formatRupiah } from '@/lib/utils';

const SERI = [
    { key: 'masuk', label: 'Pemasukan', warna: 'var(--viz-masuk)' },
    { key: 'keluar', label: 'Pengeluaran', warna: 'var(--viz-keluar)' },
];

// Warna status sama dengan Dashboard EWS; nama dan jumlahnya selalu tertulis di legenda.
const STATUS = [
    { key: 'aman', label: 'Aman', warna: '#22c55e' },
    { key: 'waspada', label: 'Waspada', warna: '#eab308' },
    { key: 'kritis', label: 'Kritis', warna: '#f97316' },
    { key: 'melebihi_anggaran', label: 'Melebihi anggaran', warna: '#ef4444' },
];

const ringkas = new Intl.NumberFormat('id-ID', {
    notation: 'compact',
    maximumFractionDigits: 1,
});

const TOOLTIP = {
    background: 'var(--popover)',
    border: '1px solid var(--border)',
    borderRadius: 8,
    color: 'var(--popover-foreground)',
    fontSize: 13,
};

function Titik({ warna }) {
    return (
        <span
            aria-hidden="true"
            className="size-2.5 shrink-0 rounded-sm"
            style={{ backgroundColor: warna }}
        />
    );
}

export function ArusKasChart({ data }) {
    return (
        <>
            <ul className="mb-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
                {SERI.map((s) => (
                    <li key={s.key} className="flex items-center gap-1.5">
                        <Titik warna={s.warna} />
                        {s.label}
                    </li>
                ))}
            </ul>
            <ResponsiveContainer width="100%" height={240}>
                <BarChart data={data} barGap={2} margin={{ left: 0, right: 0 }}>
                    <CartesianGrid vertical={false} stroke="var(--border)" />
                    <XAxis
                        dataKey="bulan"
                        tickFormatter={(v) => formatPeriode(v).split(' ')[0]}
                        tickLine={false}
                        stroke="var(--muted-foreground)"
                        fontSize={12}
                    />
                    <YAxis
                        width={52}
                        tickFormatter={(v) => ringkas.format(v)}
                        tickLine={false}
                        axisLine={false}
                        stroke="var(--muted-foreground)"
                        fontSize={12}
                    />
                    <Tooltip
                        cursor={{ fill: 'var(--muted)' }}
                        contentStyle={TOOLTIP}
                        labelFormatter={formatPeriode}
                        formatter={(v, nama) => [formatRupiah(v), nama]}
                    />
                    {SERI.map((s) => (
                        <Bar
                            key={s.key}
                            dataKey={s.key}
                            name={s.label}
                            fill={s.warna}
                            radius={[4, 4, 0, 0]}
                            maxBarSize={22}
                            isAnimationActive={false}
                        />
                    ))}
                </BarChart>
            </ResponsiveContainer>
            <details className="mt-2 text-sm">
                <summary className="flex min-h-11 cursor-pointer items-center font-medium text-primary">
                    Lihat angkanya
                </summary>
                <div className="overflow-x-auto">
                    <table className="tabular w-full text-right text-xs">
                        <thead className="text-muted-foreground">
                            <tr>
                                <th className="py-1 text-left font-medium">
                                    Bulan
                                </th>
                                {SERI.map((s) => (
                                    <th key={s.key} className="font-medium">
                                        {s.label}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {data.map((d) => (
                                <tr key={d.bulan} className="border-t">
                                    <td className="py-1 text-left">
                                        {formatPeriode(d.bulan)}
                                    </td>
                                    <td>{formatRupiah(d.masuk)}</td>
                                    <td>{formatRupiah(d.keluar)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </details>
        </>
    );
}

export function StatusEwsChart({ jumlah }) {
    const data = STATUS.map((s) => ({ ...s, nilai: jumlah[s.key] ?? 0 }));
    const total = data.reduce((n, d) => n + d.nilai, 0);

    if (total === 0) {
        return (
            <p className="text-sm text-muted-foreground">
                Belum ada RAB pengeluaran yang disetujui.
            </p>
        );
    }

    return (
        <div className="flex flex-wrap items-center justify-center gap-6">
            <div className="relative size-44">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={data.filter((d) => d.nilai > 0)}
                            dataKey="nilai"
                            nameKey="label"
                            innerRadius={56}
                            outerRadius={84}
                            stroke="var(--card)"
                            strokeWidth={2}
                            isAnimationActive={false}
                        >
                            {data
                                .filter((d) => d.nilai > 0)
                                .map((d) => (
                                    <Cell key={d.key} fill={d.warna} />
                                ))}
                        </Pie>
                        <Tooltip contentStyle={TOOLTIP} />
                    </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="tabular text-3xl font-bold">{total}</span>
                    <span className="text-xs text-muted-foreground">RAB</span>
                </div>
            </div>
            <ul className="min-w-44 flex-1 divide-y text-sm">
                {data.map((d) => (
                    <li key={d.key} className="flex items-center gap-2 py-2">
                        <Titik warna={d.warna} />
                        {d.label}
                        <span className="tabular ml-auto font-semibold">
                            {d.nilai}
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

/** Peringkat kategori: satu warna, panjang batang yang membawa nilainya. */
export function KategoriChart({ data }) {
    if (data.length === 0) {
        return (
            <p className="text-sm text-muted-foreground">
                Belum ada pengeluaran tahun ini.
            </p>
        );
    }

    const maks = Math.max(...data.map((d) => d.total));

    return (
        <ul className="space-y-3">
            {data.map((d) => (
                <li key={d.kategori}>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="font-medium">{d.kategori}</span>
                        <span className="tabular whitespace-nowrap">
                            {formatRupiah(d.total)}
                        </span>
                    </div>
                    <div
                        aria-hidden="true"
                        className="mt-1.5 h-2 rounded-r"
                        style={{
                            width: `${Math.max((d.total / maks) * 100, 1)}%`,
                            backgroundColor: 'var(--viz-keluar)',
                        }}
                    />
                </li>
            ))}
        </ul>
    );
}
