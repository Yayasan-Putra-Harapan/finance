import { Link } from '@inertiajs/react';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/** Tautan halaman dari paginator Laravel (`links`). */
export function Pagination({ links }) {
    if (!links || links.length <= 3) {
        return null;
    }

    return (
        <nav aria-label="Halaman" className="flex flex-wrap gap-1">
            {links.map((link, i) =>
                link.url ? (
                    <Link
                        key={i}
                        href={link.url}
                        preserveScroll
                        aria-current={link.active ? 'page' : undefined}
                        className={cn(
                            buttonVariants({
                                variant: link.active ? 'default' : 'outline',
                                size: 'sm',
                            }),
                        )}
                        dangerouslySetInnerHTML={{ __html: link.label }}
                    />
                ) : (
                    <span
                        key={i}
                        className={cn(
                            buttonVariants({ variant: 'outline', size: 'sm' }),
                            'pointer-events-none opacity-50',
                        )}
                        dangerouslySetInnerHTML={{ __html: link.label }}
                    />
                ),
            )}
        </nav>
    );
}
