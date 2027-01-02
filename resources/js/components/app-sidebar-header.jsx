import { Link, usePage } from '@inertiajs/react';
import { ChevronLeft } from 'lucide-react';
import AppLogoIcon from '@/components/app-logo-icon';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { UkuranTulisan } from '@/components/ukuran-tulisan';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { dashboard } from '@/routes';
export function AppSidebarHeader({ breadcrumbs = [] }) {
    return (
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b border-sidebar-border/50 bg-background px-4 transition-[width,height] ease-linear md:static md:h-16 md:group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
            <KepalaHp breadcrumbs={breadcrumbs} />
            <div className="hidden items-center gap-2 md:flex">
                <SidebarTrigger className="-ml-1" />
                <Breadcrumbs breadcrumbs={breadcrumbs} />
            </div>
            <UkuranTulisan />
        </header>
    );
}

/** Di HP judul sudah ada di isi halaman, jadi di sini cukup nama sistem atau tombol kembali. */
function KepalaHp({ breadcrumbs }) {
    const { name } = usePage().props;
    const induk = breadcrumbs.length > 2 ? breadcrumbs.at(-2) : null;

    if (induk) {
        return (
            <Link
                href={induk.href}
                className="-ml-2 flex min-h-11 min-w-0 items-center gap-1 rounded-md pr-3 font-semibold text-primary md:hidden"
            >
                <ChevronLeft className="size-6 shrink-0" aria-hidden="true" />
                {induk.title}
            </Link>
        );
    }

    return (
        <Link
            href={dashboard()}
            className="flex min-h-11 min-w-0 items-center gap-2 text-[min(0.875rem,3.7vw)] leading-tight font-bold md:hidden"
        >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                <AppLogoIcon className="size-5 fill-current" />
            </span>
            <span className="line-clamp-2">{name}</span>
        </Link>
    );
}
