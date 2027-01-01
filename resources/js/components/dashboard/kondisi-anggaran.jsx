import { Link } from '@inertiajs/react';
import { useState } from 'react';
import { Donat } from '@/components/grafik';
import { STATUS_ANGGARAN } from '@/components/status-anggaran';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { NativeSelect } from '@/components/ui/native-select';
import { cn, formatRupiah, rupiahSingkat } from '@/lib/utils';
import { dashboardEws } from '@/routes/keuangan/laporan';

const AWAL = 4;

/** Kondisi tiap RAB dalam kalimat dan batang pemakaian; bisa disaring per status dan unit. */
export function KondisiAnggaran({ data, tahun, banyakUnit }) {
    const [status, setStatus] = useState(null);
    const [unit, setUnit] = useState('');
    const [semua, setSemua] = useState(false);

    const daftarUnit = [...new Set(data.map((d) => d.unit))].sort();
    const seunit = data.filter((d) => !unit || d.unit === unit);
    const cocok = seunit.filter((d) => !status || d.status === status);
    const tampil = semua ? cocok : cocok.slice(0, AWAL);

    return (
        <Card>
            <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
                <CardTitle className="text-lg">
                    Kondisi anggaran {tahun}
                </CardTitle>
                {banyakUnit && daftarUnit.length > 1 && (
                    <NativeSelect
                        aria-label="Pilih unit"
                        className="w-auto"
                        value={unit}
                        onChange={(e) => setUnit(e.target.value)}
                    >
                        <option value="">Semua unit</option>
                        {daftarUnit.map((u) => (
                            <option key={u}>{u}</option>
                        ))}
                    </NativeSelect>
                )}
            </CardHeader>
            <CardContent className="@container space-y-5">
                {seunit.length > 0 && (
                    <Donat
                        label="Anggaran"
                        format={(v) => v}
                        singkat={(v) => v}
                        dipilih={status}
                        onPilih={setStatus}
                        data={STATUS_ANGGARAN.map((s) => ({
                            key: s.key,
                            nama: s.label,
                            ikon: s.ikon,
                            warna: s.warna,
                            nilai: seunit.filter((d) => d.status === s.key)
                                .length,
                        }))}
                    />
                )}

                {tampil.length === 0 ? (
                    <p className="py-4 text-muted-foreground">
                        {data.length === 0
                            ? `Belum ada RAB pengeluaran yang disetujui untuk tahun ${tahun}.`
                            : 'Tidak ada anggaran dengan pilihan ini.'}
                    </p>
                ) : (
                    <ul className="divide-y">
                        {tampil.map((d) => (
                            <BarisAnggaran
                                key={d.id}
                                data={d}
                                denganUnit={banyakUnit}
                            />
                        ))}
                    </ul>
                )}

                <div className="flex flex-wrap gap-2">
                    {cocok.length > AWAL && (
                        <Button
                            type="button"
                            variant="outline"
                            aria-expanded={semua}
                            onClick={() => setSemua(!semua)}
                        >
                            {semua
                                ? 'Tampilkan lebih sedikit'
                                : `Tampilkan semua (${cocok.length})`}
                        </Button>
                    )}
                    {data.length > 0 && (
                        <Button asChild variant="link" className="px-2">
                            <Link href={dashboardEws({ query: { tahun } })}>
                                Buka peringatan anggaran
                            </Link>
                        </Button>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}

function BarisAnggaran({ data, denganUnit }) {
    const s =
        STATUS_ANGGARAN.find((x) => x.key === data.status) ??
        STATUS_ANGGARAN.at(-1);
    const persen =
        data.pagu > 0 ? Math.round((data.realisasi / data.pagu) * 100) : 0;
    const sisa = data.pagu - data.realisasi;

    return (
        <li className="py-4 first:pt-0 last:pb-0">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <p className="font-semibold">
                    {data.kategori}
                    {denganUnit && (
                        <span className="font-normal text-muted-foreground">
                            {' '}
                            {data.unit}
                        </span>
                    )}
                </p>
                <p
                    className={cn(
                        'flex items-center gap-1.5 text-sm font-semibold',
                        s.teks,
                    )}
                >
                    <s.ikon className="size-4" aria-hidden="true" />
                    {s.label}
                </p>
            </div>
            <div
                role="img"
                aria-label={`Terpakai ${persen} persen`}
                className="my-2 h-3 overflow-hidden rounded-full bg-muted"
            >
                <div
                    className={cn(
                        'h-full rounded-full transition-[width] motion-reduce:transition-none',
                        s.batang,
                    )}
                    style={{ width: `${Math.min(persen, 100)}%` }}
                />
            </div>
            <p className="tabular flex flex-wrap justify-between gap-x-4 text-sm">
                <span title={formatRupiah(data.realisasi)}>
                    Terpakai {rupiahSingkat(data.realisasi)} dari{' '}
                    {rupiahSingkat(data.pagu)} ({persen}%)
                </span>
                <span className="font-semibold">
                    {sisa >= 0 ? 'Sisa' : 'Lebih'}{' '}
                    {rupiahSingkat(Math.abs(sisa))}
                </span>
            </p>
        </li>
    );
}
