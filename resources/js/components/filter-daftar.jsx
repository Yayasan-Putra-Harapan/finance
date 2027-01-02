import { router } from '@inertiajs/react';
import { ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { cn } from '@/lib/utils';

/** Memuat ulang daftar dengan saringan baru; nilai kosong dibuang dan halaman kembali ke 1. */
export const saring = (isi) =>
    router.get(
        window.location.pathname,
        Object.fromEntries(
            Object.entries(isi).filter(([, v]) => v !== '' && v != null),
        ),
        { preserveState: true, preserveScroll: true },
    );

/** Tombol pilihan yang semuanya langsung terlihat, pengganti daftar turun. `items` berisi [nilai, label]. */
export function TombolPilihan({ label, value, items, onChange }) {
    return (
        <div
            role="group"
            aria-label={label}
            className="tanpa-cetak flex flex-wrap gap-2 max-sm:w-full"
        >
            {items.map(([nilai, teks]) => (
                <button
                    key={nilai}
                    type="button"
                    aria-pressed={value === nilai}
                    onClick={() => onChange(nilai)}
                    className={cn(
                        'min-h-10 rounded-lg border px-4 text-sm font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 max-sm:min-h-11 max-sm:flex-auto max-sm:px-2.5',
                        value === nilai
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'bg-card hover:bg-accent',
                    )}
                >
                    {teks}
                </button>
            ))}
        </div>
    );
}

/** Saringan yang dilipat di HP supaya daftarnya langsung terlihat; di layar lebar selalu terbuka. */
export function LipatSaringan({ jumlah, className, children }) {
    const [buka, setBuka] = useState(false);

    return (
        <>
            <Button
                type="button"
                variant="outline"
                aria-expanded={buka}
                onClick={() => setBuka(!buka)}
                className="tanpa-cetak h-11 w-full justify-start bg-card sm:hidden"
            >
                <SlidersHorizontal />
                Saring data
                {jumlah > 0 && (
                    <span className="rounded-full bg-primary px-2 text-primary-foreground">
                        {jumlah} dipakai
                    </span>
                )}
                <ChevronDown
                    className={cn('ml-auto size-5', buka && 'rotate-180')}
                />
            </Button>
            <div
                className={cn(
                    className,
                    buka
                        ? 'max-sm:rounded-xl max-sm:border max-sm:bg-card max-sm:p-3'
                        : 'max-sm:hidden',
                )}
            >
                {children}
            </div>
        </>
    );
}

/** Pencarian dan saringan di server. `status` berbentuk { nilai: label }. */
export function FilterDaftar({
    units,
    unitId,
    filter,
    status,
    contoh,
    daftarTahun = [],
}) {
    const [cari, setCari] = useState(filter.cari ?? '');
    const kini = {
        cari: filter.cari,
        unit_id: unitId ?? '',
        status: filter.status,
        tahun: filter.tahun,
    };
    const perUnit = Boolean(unitId) && units.length > 1;

    return (
        <div className="flex flex-wrap items-center gap-2 sm:gap-y-3">
            <form
                role="search"
                onSubmit={(e) => {
                    e.preventDefault();
                    saring({ ...kini, cari });
                }}
                className="flex w-full items-center gap-2 sm:w-auto sm:min-w-80 sm:flex-1 lg:max-w-xl"
            >
                <div className="relative min-w-0 flex-1">
                    <Search
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground"
                    />
                    <Input
                        type="search"
                        aria-label={`Cari ${contoh.toLowerCase()}`}
                        className="bg-card pl-10 text-ellipsis max-sm:h-11"
                        value={cari}
                        onChange={(e) => setCari(e.target.value)}
                        placeholder={contoh}
                    />
                </div>
                <Button className="max-sm:h-11">Cari</Button>
            </form>
            <LipatSaringan
                jumlah={
                    [filter.status, filter.tahun, perUnit].filter(Boolean)
                        .length
                }
                className="grid w-full gap-3 sm:contents"
            >
                {units.length > 1 && (
                    <NativeSelect
                        aria-label="Pilih unit"
                        className="max-sm:h-11 sm:w-auto"
                        value={unitId ?? ''}
                        onChange={(e) =>
                            saring({ ...kini, cari, unit_id: e.target.value })
                        }
                    >
                        <option value="">Semua unit</option>
                        {units.map((unit) => (
                            <option key={unit.id} value={unit.id}>
                                {unit.nama}
                            </option>
                        ))}
                    </NativeSelect>
                )}
                {daftarTahun.length > 1 && (
                    <NativeSelect
                        aria-label="Pilih tahun"
                        className="max-sm:h-11 sm:w-auto"
                        value={filter.tahun ?? ''}
                        onChange={(e) =>
                            saring({ ...kini, cari, tahun: e.target.value })
                        }
                    >
                        <option value="">Semua tahun</option>
                        {daftarTahun.map((t) => (
                            <option key={t} value={t}>
                                Tahun {t}
                            </option>
                        ))}
                    </NativeSelect>
                )}
                <div className="sm:order-1 sm:basis-full">
                    <TombolPilihan
                        label="Status"
                        value={filter.status ?? ''}
                        items={[['', 'Semua'], ...Object.entries(status)]}
                        onChange={(s) => saring({ ...kini, cari, status: s })}
                    />
                </div>
            </LipatSaringan>
            {(filter.cari || filter.status || filter.tahun || perUnit) && (
                <Button
                    type="button"
                    variant="ghost"
                    className="max-sm:w-full"
                    onClick={() => {
                        setCari('');
                        saring({});
                    }}
                >
                    <X />
                    Hapus saringan
                </Button>
            )}
        </div>
    );
}
