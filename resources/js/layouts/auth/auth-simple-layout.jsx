import { usePage } from '@inertiajs/react';
import AppLogoIcon from '@/components/app-logo-icon';

/** Halaman masuk: panel merek di kiri (hanya layar lebar), formulir di kanan. */
export default function AuthSimpleLayout({ children, title, description }) {
    const { name } = usePage().props;

    return (
        <div className="grid min-h-svh lg:grid-cols-5">
            <aside className="hidden flex-col justify-between bg-sidebar p-10 text-sidebar-foreground lg:col-span-2 lg:flex">
                <div className="flex items-center gap-3">
                    <div className="flex size-9 items-center justify-center rounded-lg bg-sidebar-primary">
                        <AppLogoIcon className="size-5 fill-current text-sidebar-primary-foreground" />
                    </div>
                    <span className="text-lg font-bold tracking-tight">
                        {name}
                    </span>
                </div>
                <div className="space-y-3">
                    <p className="text-3xl leading-tight font-bold tracking-tight">
                        Anggaran, transaksi, dan laporan seluruh unit dalam satu
                        buku.
                    </p>
                    <p className="max-w-sm text-sm leading-relaxed text-sidebar-foreground/70">
                        Pantau realisasi terhadap RAB dan dapatkan peringatan
                        dini sebelum anggaran terlampaui.
                    </p>
                </div>
            </aside>

            <main className="flex flex-col items-center justify-center bg-background p-6 md:p-10 lg:col-span-3">
                <div className="w-full max-w-sm space-y-8">
                    <div className="space-y-2">
                        <div className="flex size-9 items-center justify-center rounded-lg bg-sidebar lg:hidden">
                            <AppLogoIcon className="size-5 fill-current text-sidebar-primary" />
                        </div>
                        <h1 className="text-2xl font-bold tracking-tight">
                            {title}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            {description}
                        </p>
                    </div>
                    {children}
                </div>
            </main>
        </div>
    );
}
