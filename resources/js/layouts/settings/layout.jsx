import { Link } from '@inertiajs/react';
import { LockKeyhole, Palette, UserRound } from 'lucide-react';
import Heading from '@/components/heading';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { cn, toUrl } from '@/lib/utils';
import { edit as editAppearance } from '@/routes/appearance';
import { edit } from '@/routes/profile';
import { edit as editSecurity } from '@/routes/security';

const MENU = [
    ['Profil', edit(), UserRound],
    ['Keamanan', editSecurity(), LockKeyhole],
    ['Tampilan', editAppearance(), Palette],
];

export default function SettingsLayout({ children }) {
    const { isCurrentOrParentUrl } = useCurrentUrl();

    return (
        <div className="flex flex-col gap-4 p-4 md:gap-6 md:p-6">
            <Heading title="Akun saya" />

            <nav aria-label="Akun saya" className="flex flex-wrap gap-2">
                {MENU.map(([judul, href, Ikon]) => {
                    const aktif = isCurrentOrParentUrl(href);

                    return (
                        <Link
                            key={toUrl(href)}
                            href={href}
                            aria-current={aktif ? 'page' : undefined}
                            className={cn(
                                'flex min-h-11 items-center gap-2 rounded-lg border px-4 font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
                                aktif
                                    ? 'border-primary bg-primary text-primary-foreground'
                                    : 'bg-card hover:bg-accent',
                            )}
                        >
                            <Ikon className="size-5" aria-hidden="true" />
                            {judul}
                        </Link>
                    );
                })}
            </nav>

            {/* Tiap bagian (div) menjadi kartunya sendiri. */}
            <section className="grid max-w-2xl gap-6 [&>div]:rounded-xl [&>div]:border [&>div]:bg-card [&>div]:p-5 [&>div]:md:p-6">
                {children}
            </section>
        </div>
    );
}
