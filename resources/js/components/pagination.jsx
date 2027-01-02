import { Link, router } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { NativeSelect } from '@/components/ui/native-select';

/** Pindah halaman dari paginator Laravel (`links`): sebelumnya, pilihan nomor, berikutnya. */
export function Pagination({ links }) {
    if (!links || links.length <= 3) {
        return null;
    }

    const nomor = links
        .map((l) => Number(l.label))
        .filter((n) => Number.isInteger(n) && n > 0);
    const jumlah = Math.max(...nomor);
    const kini = Number(links.find((l) => l.active)?.label ?? 1);
    const contoh = links.find((l) => l.url).url;
    const alamat = (n) => {
        const url = new URL(contoh, window.location.origin);
        url.searchParams.set('page', n);

        return url.pathname + url.search;
    };

    return (
        <nav
            aria-label="Halaman"
            className="tanpa-cetak flex flex-wrap items-center justify-center gap-3"
        >
            <Pindah href={kini > 1 ? alamat(kini - 1) : null}>
                <ChevronLeft />
                Sebelumnya
            </Pindah>
            <span className="flex items-center gap-2 max-sm:order-first max-sm:w-full max-sm:justify-center">
                Halaman
                <NativeSelect
                    aria-label="Pilih halaman"
                    className="w-20"
                    value={kini}
                    onChange={(e) => router.get(alamat(e.target.value))}
                >
                    {Array.from({ length: jumlah }, (_, i) => (
                        <option key={i}>{i + 1}</option>
                    ))}
                </NativeSelect>
                dari {jumlah}
            </span>
            <Pindah href={kini < jumlah ? alamat(kini + 1) : null}>
                Berikutnya
                <ChevronRight />
            </Pindah>
        </nav>
    );
}

function Pindah({ href, children }) {
    return href ? (
        <Button asChild variant="outline" className="max-sm:h-11 max-sm:flex-1">
            <Link href={href}>{children}</Link>
        </Button>
    ) : (
        <Button
            variant="outline"
            disabled
            className="max-sm:h-11 max-sm:flex-1"
        >
            {children}
        </Button>
    );
}
