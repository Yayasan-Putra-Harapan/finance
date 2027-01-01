import { Head } from '@inertiajs/react';
import { Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function TombolCetak() {
    return (
        <Button variant="outline" onClick={() => window.print()}>
            <Printer /> Cetak / simpan PDF
        </Button>
    );
}

/** Kertas untuk kuitansi dan slip gaji. `baris` berisi pasangan [label, nilai]; nilai kosong dilewati. */
export function LembarCetak({
    judul,
    unit,
    nomor,
    baris,
    total,
    terbilang,
    tandaTangan,
}) {
    return (
        <main className="mx-auto max-w-2xl p-4 sm:p-8 print:max-w-none print:p-0">
            <Head title={`${judul} ${nomor}`} />
            <div className="mb-4 flex justify-end print:hidden">
                <TombolCetak />
            </div>
            <article className="rounded-lg border bg-white p-6 text-black sm:p-8 print:border-0 print:p-0">
                <header className="flex flex-wrap items-end justify-between gap-2 border-b-2 border-black pb-3">
                    <div>
                        <h1 className="text-2xl font-bold">{judul}</h1>
                        <p>{unit}</p>
                    </div>
                    <p className="tabular">No. {nomor}</p>
                </header>
                <dl className="my-6 grid grid-cols-[minmax(0,auto)_minmax(0,1fr)] gap-x-6 gap-y-2.5">
                    {baris
                        .filter(([, nilai]) => nilai)
                        .map(([label, nilai]) => (
                            <div key={label} className="contents">
                                <dt>{label}</dt>
                                <dd className="tabular font-medium wrap-anywhere">
                                    {nilai}
                                </dd>
                            </div>
                        ))}
                </dl>
                <p className="tabular rounded-md bg-slate-100 px-4 py-3 text-xl font-bold print:border print:border-black">
                    {total}
                </p>
                <p className="mt-2 first-letter:uppercase">
                    Terbilang: {terbilang}
                </p>
                <div className="mt-10 grid grid-cols-2 gap-8 text-center">
                    {tandaTangan.map(([peran, nama]) => (
                        <div key={peran}>
                            <p>{peran}</p>
                            <p className="mt-16 border-t border-black pt-1">
                                {nama || '\u00a0'}
                            </p>
                        </div>
                    ))}
                </div>
            </article>
        </main>
    );
}
