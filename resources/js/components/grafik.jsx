import { useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn, formatRupiah, rupiahSingkat, rupiahPas } from '@/lib/utils';

const KATEGORI = [1, 2, 3, 4].map((n) => `var(--viz-kategori-${n})`);
const LAIN = 'var(--viz-lain)';
// Bagian dari saldo memakai satu warna biru dari tua ke muda, karena semuanya tetap saldo.
const SALDO = ['#1e4b9c', '#3f7fd9', '#7fb0ee', '#b7d3f7'];

/** Lima bagian atau kurang: empat terbesar memakai warnanya sendiri, sisanya digabung menjadi "Lainnya". */
export function bagian(data, { saldo = false } = {}) {
    const urut = data
        .filter((d) => d.nilai > 0)
        .toSorted((a, b) => b.nilai - a.nilai);
    const tampil = urut.filter((d) => d.nama !== 'Lainnya').slice(0, 4);
    const sisa = urut
        .filter((d) => !tampil.includes(d))
        .reduce((n, d) => n + d.nilai, 0);
    const warna = saldo ? SALDO : KATEGORI;
    // Untuk kategori, warna mengikuti urutan abjad supaya tidak berganti saat peringkatnya berubah.
    const nama = tampil.map((d) => d.nama).toSorted();

    return [
        ...tampil.map((d, i) => ({
            ...d,
            warna: warna[saldo ? i : nama.indexOf(d.nama)],
        })),
        ...(sisa > 0 ? [{ nama: 'Lainnya', nilai: sisa, warna: LAIN }] : []),
    ];
}

const persen = (v, total) => {
    const p = total > 0 ? (v / total) * 100 : 0;

    return p > 0 && p < 1 ? '<1%' : `${Math.round(p)}%`;
};

/**
 * Donat dengan keterangan yang bisa ditekan. Bagian yang ditunjuk atau dipilih angkanya muncul di tengah.
 * `onPilih` dan `dipilih` menjadikannya saringan; tanpa itu pilihan disimpan di sini.
 */
export function Donat({
    data,
    label = 'Total',
    format = formatRupiah,
    singkat = rupiahSingkat,
    dipilih,
    onPilih,
}) {
    const [lokal, setLokal] = useState(null);
    const [tunjuk, setTunjuk] = useState(null);
    const pilihan = onPilih ? dipilih : lokal;
    const pilih = (k) => (onPilih ?? setLokal)(pilihan === k ? null : k);
    const kunci = (d) => d.key ?? d.nama;
    const total = data.reduce((n, d) => n + d.nilai, 0);
    const aktif = data.find((d) => kunci(d) === (tunjuk ?? pilihan));
    const berisi = data.filter((d) => d.nilai > 0);

    return (
        <div className="@container">
            <div className="flex flex-col items-center gap-5 @md:flex-row">
                <div className="relative size-48 shrink-0 max-sm:size-44">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={berisi}
                                dataKey="nilai"
                                nameKey="nama"
                                innerRadius="74%"
                                outerRadius="100%"
                                startAngle={90}
                                endAngle={-270}
                                paddingAngle={berisi.length > 1 ? 2 : 0}
                                stroke="none"
                                isAnimationActive={false}
                                onMouseEnter={(d) => setTunjuk(kunci(d))}
                                onMouseLeave={() => setTunjuk(null)}
                                onClick={(d) => pilih(kunci(d))}
                                className="cursor-pointer outline-none"
                            >
                                {berisi.map((d) => (
                                    <Cell
                                        key={kunci(d)}
                                        fill={d.warna}
                                        fillOpacity={
                                            !aktif || aktif === d ? 1 : 0.3
                                        }
                                    />
                                ))}
                            </Pie>
                        </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-7 text-center">
                        <span className="text-sm leading-tight">
                            {aktif?.nama ?? label}
                        </span>
                        <span className="tabular leading-tight font-bold">
                            {singkat(aktif?.nilai ?? total)}
                        </span>
                    </div>
                </div>
                <ul className="w-full min-w-0 flex-1">
                    {data.map((d) => (
                        <li key={kunci(d)}>
                            <button
                                type="button"
                                aria-pressed={pilihan === kunci(d)}
                                onClick={() => pilih(kunci(d))}
                                onMouseEnter={() => setTunjuk(kunci(d))}
                                onMouseLeave={() => setTunjuk(null)}
                                className={cn(
                                    'flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-1.5 text-left outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 max-sm:gap-2 max-sm:px-1',
                                    pilihan === kunci(d) &&
                                        'bg-accent ring-1 ring-primary',
                                )}
                            >
                                {d.ikon ? (
                                    <d.ikon
                                        className="size-5 shrink-0"
                                        style={{ color: d.warna }}
                                        aria-hidden="true"
                                    />
                                ) : (
                                    <span
                                        aria-hidden="true"
                                        className="size-4 shrink-0 rounded"
                                        style={{ backgroundColor: d.warna }}
                                    />
                                )}
                                <span className="flex min-w-0 flex-1 flex-wrap justify-between gap-x-3">
                                    <span>{d.nama}</span>
                                    <span className="tabular font-semibold">
                                        {format(d.nilai)}
                                    </span>
                                </span>
                                <span className="tabular w-12 text-right">
                                    {persen(d.nilai, total)}
                                </span>
                            </button>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}

/** Satu batang penuh yang dibagi menurut porsinya, misalnya lunas dan belum lunas. */
export function BarisProporsi({ items }) {
    const total = items.reduce((n, d) => n + d.nilai, 0);

    if (total <= 0) {
        return null;
    }

    return (
        <div className="rounded-xl border bg-card p-4">
            <div aria-hidden="true" className="flex h-6 gap-0.5">
                {items
                    .filter((d) => d.nilai > 0)
                    .map((d) => (
                        <div
                            key={d.nama}
                            title={`${d.nama}: ${formatRupiah(d.nilai)}`}
                            className="min-w-1.5 first:rounded-l-md last:rounded-r-md"
                            style={{
                                flexGrow: d.nilai,
                                flexBasis: 0,
                                backgroundColor: d.warna,
                            }}
                        />
                    ))}
            </div>
            <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1">
                {items.map((d) => (
                    <li key={d.nama} className="flex items-center gap-2">
                        <span
                            aria-hidden="true"
                            className="size-4 rounded"
                            style={{ backgroundColor: d.warna }}
                        />
                        {d.nama}
                        <span className="tabular font-semibold">
                            {persen(d.nilai, total)}
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

/** Batang mendatar per nama, untuk data yang tiap angkanya perlu dibandingkan. */
export function Batang({ data, warna }) {
    const terbesar = Math.max(...data.map((d) => d.nilai), 1);

    return (
        <ul className="space-y-4">
            {data.map((d) => (
                <li key={d.nama}>
                    <p className="flex flex-wrap justify-between gap-x-4">
                        {d.nama}
                        <span className="tabular font-semibold">
                            {formatRupiah(d.nilai)}
                        </span>
                    </p>
                    <div
                        aria-hidden="true"
                        className="mt-1.5 h-4 rounded-md bg-muted"
                    >
                        <div
                            className="h-full min-w-1.5 rounded-md"
                            style={{
                                width: `${(Math.max(d.nilai, 0) / terbesar) * 100}%`,
                                backgroundColor: warna,
                            }}
                        />
                    </div>
                </li>
            ))}
        </ul>
    );
}

/** Setengah lingkaran seperti penunjuk bensin: seberapa banyak pagu yang sudah terpakai.
 * `rinci={false}` bila angkanya sudah tertulis di sebelahnya. */
export function Meteran({
    nilai,
    batas,
    warna = 'var(--viz-keluar)',
    kata = 'Terpakai',
    rinci = true,
}) {
    const p = batas > 0 ? (nilai / batas) * 100 : 0;
    const sisa = batas - nilai;

    return (
        <div className="text-center">
            <div
                role="img"
                aria-label={`${kata} ${Math.round(p)} persen dari pagu`}
                className="relative mx-auto max-w-72"
            >
                <svg viewBox="0 0 200 108" className="w-full">
                    {[
                        ['var(--muted)', 100],
                        [warna, Math.min(p, 100)],
                    ].map(([stroke, panjang]) => (
                        <path
                            key={stroke}
                            d="M 14 100 A 86 86 0 0 1 186 100"
                            pathLength="100"
                            fill="none"
                            stroke={stroke}
                            strokeWidth="20"
                            strokeDasharray={`${panjang} 200`}
                        />
                    ))}
                </svg>
                <p className="tabular absolute inset-x-0 bottom-0 text-3xl font-bold">
                    {p.toLocaleString('id-ID', {
                        // 100,3% tidak boleh terbaca 100%.
                        maximumFractionDigits: p > 99 && p < 101 ? 1 : 0,
                    })}
                    %
                </p>
            </div>
            {rinci && (
                <>
                    <p className="mt-2">
                        {kata}{' '}
                        <strong className="tabular whitespace-nowrap">
                            {rupiahPas(nilai)}
                        </strong>{' '}
                        dari{' '}
                        <strong className="tabular whitespace-nowrap">
                            {rupiahPas(batas)}
                        </strong>
                    </p>
                    <p
                        className={cn(
                            'font-semibold',
                            sisa < 0 && 'text-red-700 dark:text-red-300',
                        )}
                    >
                        {sisa >= 0 ? 'Sisa' : 'Melewati pagu'}{' '}
                        {rupiahPas(Math.abs(sisa))}
                    </p>
                </>
            )}
        </div>
    );
}

/** Kartu berjudul untuk satu grafik. */
export function KartuGrafik({ judul, aksi, className, children }) {
    return (
        <Card className={cn('min-w-0 gap-4', className)}>
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
                <CardTitle className="text-lg">{judul}</CardTitle>
                {aksi}
            </CardHeader>
            <CardContent>{children}</CardContent>
        </Card>
    );
}
