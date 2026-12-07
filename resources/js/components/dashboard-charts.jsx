import { Link } from '@inertiajs/react';
import { useState } from 'react';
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
import { cn, formatPeriode, formatRupiah } from '@/lib/utils';
import { dashboardEws } from '@/routes/keuangan/laporan';

export const SERI = [
    { key: 'masuk', label: 'Pemasukan', warna: 'var(--viz-masuk)' },
    { key: 'keluar', label: 'Pengeluaran', warna: 'var(--viz-keluar)' },
];

// Warna status sama dengan Dashboard EWS; nama dan jumlahnya selalu tertulis di legenda.
export const STATUS = [
    { key: 'aman', label: 'Aman', warna: '#22c55e' },
    { key: 'waspada', label: 'Waspada', warna: '#eab308' },
    { key: 'kritis', label: 'Kritis', warna: '#f97316' },
    { key: 'melebihi_anggaran', label: 'Melebihi anggaran', warna: '#ef4444' },
];

const ringkas = new Intl.NumberFormat('id-ID', {
    notation: 'compact',
    maximumFractionDigits: 1,
});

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
                                <span className="block text-xs text-muted-foreground">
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
            <ResponsiveContainer width="100%" height={240}>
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

export const ArusKasChart = ({ data }) => (
    <PemasukanPengeluaranChart data={data} />
);

/** Donat status RAB. Sorot irisan lewat kursor atau legenda; klik legenda membuka EWS yang sudah disaring. */
export function StatusEwsChart({ jumlah }) {
    const [aktif, setAktif] = useState(null);
    const data = STATUS.map((s) => ({ ...s, nilai: jumlah[s.key] ?? 0 }));
    const total = data.reduce((n, d) => n + d.nilai, 0);
    const irisan = data.filter((d) => d.nilai > 0);
    const sorot = data.find((d) => d.key === aktif);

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
                            data={irisan}
                            dataKey="nilai"
                            nameKey="label"
                            innerRadius={56}
                            outerRadius={84}
                            stroke="var(--card)"
                            strokeWidth={2}
                            isAnimationActive={false}
                            onMouseEnter={(_, i) => setAktif(irisan[i].key)}
                            onMouseLeave={() => setAktif(null)}
                        >
                            {irisan.map((d) => (
                                <Cell
                                    key={d.key}
                                    fill={d.warna}
                                    fillOpacity={
                                        aktif && aktif !== d.key ? 0.3 : 1
                                    }
                                />
                            ))}
                        </Pie>
                    </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="tabular text-3xl font-bold">
                        {sorot ? sorot.nilai : total}
                    </span>
                    <span className="text-xs text-muted-foreground">
                        {sorot ? sorot.label : 'RAB'}
                    </span>
                </div>
            </div>
            <ul className="min-w-44 flex-1 text-sm">
                {data.map((d) => (
                    <li key={d.key} className="border-b last:border-0">
                        <Link
                            href={`${dashboardEws().url}?status=${d.key}`}
                            onMouseEnter={() => setAktif(d.key)}
                            onMouseLeave={() => setAktif(null)}
                            onFocus={() => setAktif(d.key)}
                            onBlur={() => setAktif(null)}
                            className={cn(
                                '-mx-2 flex min-h-11 items-center gap-2 rounded-md px-2 hover:bg-muted',
                                aktif === d.key && 'bg-muted',
                            )}
                        >
                            <Titik warna={d.warna} />
                            {d.label}
                            <span className="tabular ml-auto font-semibold">
                                {d.nilai}
                            </span>
                        </Link>
                    </li>
                ))}
            </ul>
        </div>
    );
}

/** Peringkat kategori: satu warna, panjang batang membawa nilai; baris yang disorot menampilkan porsinya. */
export function KategoriChart({ data }) {
    const [aktif, setAktif] = useState(null);

    if (data.length === 0) {
        return (
            <p className="text-sm text-muted-foreground">
                Belum ada pengeluaran tahun ini.
            </p>
        );
    }

    const maks = Math.max(...data.map((d) => d.total));
    const jumlah = data.reduce((n, d) => n + d.total, 0);

    return (
        <ul className="space-y-1">
            {data.map((d) => (
                <li
                    key={d.kategori}
                    tabIndex={0}
                    onMouseEnter={() => setAktif(d.kategori)}
                    onMouseLeave={() => setAktif(null)}
                    onFocus={() => setAktif(d.kategori)}
                    onBlur={() => setAktif(null)}
                    className={cn(
                        '-mx-2 rounded-md px-2 py-2 transition outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        aktif === d.kategori && 'bg-muted',
                        aktif && aktif !== d.kategori && 'opacity-40',
                    )}
                >
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="font-medium">{d.kategori}</span>
                        <span className="tabular whitespace-nowrap">
                            {formatRupiah(d.total)}
                            <span className="ml-2 text-xs text-muted-foreground">
                                {Math.round((d.total / jumlah) * 100)}%
                            </span>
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
