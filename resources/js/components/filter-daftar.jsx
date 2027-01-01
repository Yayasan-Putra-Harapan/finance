import { router } from '@inertiajs/react';
import { Search, X } from 'lucide-react';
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
            className="tanpa-cetak flex flex-wrap gap-2"
        >
            {items.map(([nilai, teks]) => (
                <button
                    key={nilai}
                    type="button"
                    aria-pressed={value === nilai}
                    onClick={() => onChange(nilai)}
                    className={cn(
                        'min-h-10 rounded-lg border px-4 text-sm font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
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

/** Pencarian dan saringan di server. `status` berbentuk { nilai: label }. */
export function FilterDaftar({ units, unitId, filter, status, contoh }) {
    const [cari, setCari] = useState(filter.cari ?? '');
    const kini = {
        cari: filter.cari,
        unit_id: unitId ?? '',
        status: filter.status,
    };
    const aktif = filter.cari || filter.status || (unitId && units.length > 1);

    return (
        <div className="grid gap-3">
            <form
                role="search"
                onSubmit={(e) => {
                    e.preventDefault();
                    saring({ ...kini, cari });
                }}
                className="flex flex-wrap items-center gap-2"
            >
                <div className="relative min-w-60 flex-1 sm:max-w-md">
                    <Search
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground"
                    />
                    <Input
                        type="search"
                        aria-label={`Cari ${contoh.toLowerCase()}`}
                        className="pl-10"
                        value={cari}
                        onChange={(e) => setCari(e.target.value)}
                        placeholder={contoh}
                    />
                </div>
                <Button>Cari</Button>
                {units.length > 1 && (
                    <NativeSelect
                        aria-label="Pilih unit"
                        className="w-auto"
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
                {aktif && (
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => {
                            setCari('');
                            saring({});
                        }}
                    >
                        <X />
                        Hapus saringan
                    </Button>
                )}
            </form>
            <TombolPilihan
                label="Status"
                value={filter.status ?? ''}
                items={[['', 'Semua'], ...Object.entries(status)]}
                onChange={(s) => saring({ ...kini, cari, status: s })}
            />
        </div>
    );
}
