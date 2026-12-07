import { router } from '@inertiajs/react';
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    LabelList,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { TOOLTIP, Titik } from '@/components/dashboard-charts';
import { formatRupiah } from '@/lib/utils';

const ringkas = new Intl.NumberFormat('id-ID', {
    notation: 'compact',
    maximumFractionDigits: 1,
});

const persenTeks = (bagian, total) => {
    const p = total > 0 ? (bagian / total) * 100 : 0;

    return p > 0 && p < 1 ? '<1%' : `${Math.round(p)}%`;
};

const potong = (t, n = 18) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);

/** Pagu vs realisasi per unit atau kategori; persen serapan tertulis di ujung batang realisasi. */
export function SerapanChart({ data }) {
    const baris = data.map((d) => ({
        ...d,
        persen: d.pagu > 0 ? Math.round((d.realisasi / d.pagu) * 100) : 0,
    }));

    return (
        <>
            <ul className="mb-2 flex flex-wrap gap-4 text-xs text-muted-foreground">
                <li className="flex items-center gap-1.5">
                    <Titik warna="var(--muted-foreground)" />
                    Pagu
                </li>
                <li className="flex items-center gap-1.5">
                    <Titik warna="var(--viz-keluar)" />
                    Realisasi
                </li>
            </ul>
            <ResponsiveContainer width="100%" height={baris.length * 64 + 24}>
                <BarChart
                    data={baris}
                    layout="vertical"
                    barGap={2}
                    margin={{ left: 0, right: 40 }}
                >
                    <CartesianGrid horizontal={false} stroke="var(--border)" />
                    <XAxis
                        type="number"
                        tickFormatter={(v) => ringkas.format(v)}
                        tickLine={false}
                        stroke="var(--muted-foreground)"
                        fontSize={12}
                    />
                    <YAxis
                        type="category"
                        dataKey="label"
                        width={150}
                        tickFormatter={(t) => potong(t, 24)}
                        tickLine={false}
                        axisLine={false}
                        stroke="var(--muted-foreground)"
                        fontSize={12}
                    />
                    <Tooltip
                        cursor={{ fill: 'var(--muted)' }}
                        contentStyle={TOOLTIP}
                        formatter={(v, nama) => [formatRupiah(v), nama]}
                    />
                    <Bar
                        dataKey="pagu"
                        name="Pagu"
                        fill="var(--muted-foreground)"
                        fillOpacity={0.35}
                        radius={[0, 4, 4, 0]}
                        maxBarSize={16}
                        isAnimationActive={false}
                    />
                    <Bar
                        dataKey="realisasi"
                        name="Realisasi"
                        fill="var(--viz-keluar)"
                        radius={[0, 4, 4, 0]}
                        maxBarSize={16}
                        minPointSize={(v) => (v > 0 ? 4 : 0)}
                        isAnimationActive={false}
                    >
                        <LabelList
                            dataKey="persen"
                            position="right"
                            formatter={(v) => `${v}%`}
                            fontSize={12}
                            fill="var(--foreground)"
                        />
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
        </>
    );
}

function TickTautan({ x, y, payload, tujuan }) {
    const href = tujuan[payload.value];
    const buka = () => href && router.visit(href.url ?? href);

    return (
        <g
            transform={`translate(${x},${y})`}
            role={href ? 'link' : undefined}
            tabIndex={href ? 0 : undefined}
            onClick={buka}
            onKeyDown={(e) => e.key === 'Enter' && buka()}
            className={href ? 'cursor-pointer outline-none' : undefined}
        >
            <text
                x={-8}
                textAnchor="end"
                dominantBaseline="middle"
                fontSize={12}
                fill="var(--foreground)"
                className={href ? 'hover:underline' : undefined}
            >
                {payload.value}
            </text>
        </g>
    );
}

/** Jumlah hal yang perlu ditindak; nama di kiri dan batangnya bisa diklik menuju halaman terkait. */
export function PerhatianChart({ items }) {
    if (items.every((i) => i.value === 0)) {
        return (
            <p className="text-sm text-muted-foreground">
                Tidak ada yang perlu ditindak saat ini.
            </p>
        );
    }

    const tujuan = Object.fromEntries(items.map((i) => [i.pendek, i.href]));
    const buka = (d) => d.href && router.visit(d.href.url ?? d.href);

    return (
        <ResponsiveContainer width="100%" height={items.length * 52 + 16}>
            <BarChart
                data={items.map((i) => ({ ...i, nama: i.pendek }))}
                layout="vertical"
                margin={{ left: 0, right: 32 }}
            >
                <XAxis type="number" hide domain={[0, 'dataMax']} />
                <YAxis
                    type="category"
                    dataKey="nama"
                    width={150}
                    tickLine={false}
                    axisLine={false}
                    tick={<TickTautan tujuan={tujuan} />}
                />
                <Tooltip
                    cursor={{ fill: 'var(--muted)' }}
                    contentStyle={TOOLTIP}
                    formatter={(v, _n, p) => [v, p.payload.label]}
                    separator=": "
                />
                <Bar
                    dataKey="value"
                    radius={[0, 4, 4, 0]}
                    maxBarSize={20}
                    minPointSize={(v) => (v > 0 ? 4 : 0)}
                    isAnimationActive={false}
                    onClick={buka}
                    className="cursor-pointer"
                >
                    {items.map((i) => (
                        <Cell
                            key={i.pendek}
                            fill={
                                i.urgent && i.value > 0
                                    ? '#ef4444'
                                    : 'var(--viz-masuk)'
                            }
                        />
                    ))}
                    <LabelList
                        dataKey="value"
                        position="right"
                        fontSize={13}
                        fontWeight={600}
                        fill="var(--foreground)"
                    />
                </Bar>
            </BarChart>
        </ResponsiveContainer>
    );
}

/** Peringkat kategori; kategori yang jauh lebih kecil tetap punya batang tipis dan angka porsinya. */
export function KategoriChart({ data }) {
    if (data.length === 0) {
        return (
            <p className="text-sm text-muted-foreground">
                Belum ada pengeluaran tahun ini.
            </p>
        );
    }

    const jumlah = data.reduce((n, d) => n + d.total, 0);
    const baris = data.map((d) => ({
        ...d,
        porsi: persenTeks(d.total, jumlah),
        teks: `Rp ${ringkas.format(d.total)} · ${persenTeks(d.total, jumlah)}`,
    }));

    return (
        <ResponsiveContainer width="100%" height={baris.length * 48 + 16}>
            <BarChart
                data={baris}
                layout="vertical"
                margin={{ left: 0, right: 110 }}
            >
                <XAxis type="number" hide />
                <YAxis
                    type="category"
                    dataKey="kategori"
                    width={104}
                    tickFormatter={(t) => potong(t, 14)}
                    tickLine={false}
                    axisLine={false}
                    stroke="var(--foreground)"
                    fontSize={12}
                />
                <Tooltip
                    cursor={{ fill: 'var(--muted)' }}
                    contentStyle={TOOLTIP}
                    formatter={(v, _n, p) => [
                        `${formatRupiah(v)} (${p.payload.porsi})`,
                        'Pengeluaran',
                    ]}
                />
                <Bar
                    dataKey="total"
                    fill="var(--viz-keluar)"
                    radius={[0, 4, 4, 0]}
                    maxBarSize={18}
                    minPointSize={4}
                    isAnimationActive={false}
                >
                    <LabelList
                        dataKey="teks"
                        position="right"
                        fontSize={12}
                        fill="var(--foreground)"
                    />
                </Bar>
            </BarChart>
        </ResponsiveContainer>
    );
}
