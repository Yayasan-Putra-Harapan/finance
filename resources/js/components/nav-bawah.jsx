import { Link, router, usePage } from '@inertiajs/react';
import {
    ChartColumn,
    FileText,
    FileWarning,
    LayoutGrid,
    Menu,
    Receipt,
    ReceiptText,
} from 'lucide-react';
import { useEffect } from 'react';
import { useSidebar } from '@/components/ui/sidebar';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { cn } from '@/lib/utils';
import { dashboard } from '@/routes';
import { index as anggaranIndex } from '@/routes/keuangan/anggaran';
import {
    dashboardEws,
    konsolidasi,
    pilihUnit,
} from '@/routes/keuangan/laporan';
import { index as transaksiIndex } from '@/routes/keuangan/transaksi';

const TOMBOL =
    'flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-lg py-1.5 font-medium tracking-tight outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50';

/** Menu utama di bawah layar HP, dekat ibu jari. Halaman lain ada di tombol Menu. */
export function NavBawah() {
    const { auth } = usePage().props;
    const { openMobile, setOpenMobile } = useSidebar();
    const { isCurrentOrParentUrl } = useCurrentUrl();

    // Panel menu ditutup begitu pindah halaman.
    useEffect(
        () => router.on('navigate', () => setOpenMobile(false)),
        [setOpenMobile],
    );

    const items = [
        ['Dashboard', dashboard(), LayoutGrid],
        ['RAB', anggaranIndex(), ReceiptText],
        ...(auth.user.role === 'pimpinan_yayasan'
            ? [
                  ['Peringatan', dashboardEws(), FileWarning],
                  ['Rekap', konsolidasi(), ChartColumn],
              ]
            : [
                  ['Transaksi', transaksiIndex(), Receipt],
                  ['Laporan', pilihUnit(), FileText],
              ]),
    ];

    return (
        <nav
            aria-label="Menu utama"
            className="nav-bawah tanpa-cetak fixed inset-x-0 bottom-0 z-30 flex gap-0.5 border-t bg-card px-1 pt-1 md:hidden"
        >
            {items.map(([judul, href, Ikon]) => {
                const aktif = isCurrentOrParentUrl(href);

                return (
                    <Link
                        key={judul}
                        href={href}
                        aria-current={aktif ? 'page' : undefined}
                        className={cn(
                            TOMBOL,
                            aktif && 'bg-accent font-semibold text-primary',
                        )}
                    >
                        <Ikon className="size-6" aria-hidden="true" />
                        {judul}
                    </Link>
                );
            })}
            <button
                type="button"
                aria-expanded={openMobile}
                onClick={() => setOpenMobile(true)}
                className={TOMBOL}
            >
                <Menu className="size-6" aria-hidden="true" />
                Menu
            </button>
        </nav>
    );
}
