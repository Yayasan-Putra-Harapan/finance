import { STATUS_ANGGARAN } from '@/components/status-anggaran';
import { cn } from '@/lib/utils';

const LATAR = {
    aman: 'bg-green-100 dark:bg-green-900/40',
    waspada: 'bg-yellow-100 dark:bg-yellow-900/40',
    kritis: 'bg-orange-100 dark:bg-orange-900/40',
    melebihi_anggaran: 'bg-red-100 dark:bg-red-900/40',
};

export function EwsBadge({ status }) {
    const s = STATUS_ANGGARAN.find((x) => x.key === status);

    return (
        <span
            className={cn(
                'inline-flex w-fit shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1 text-sm font-medium whitespace-nowrap',
                LATAR[status] ?? 'bg-muted',
                s?.teks,
            )}
        >
            {s && <s.ikon className="size-4 shrink-0" aria-hidden="true" />}
            {s?.label ?? status}
        </span>
    );
}
