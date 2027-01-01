import { CircleAlert, CircleCheck, TriangleAlert } from 'lucide-react';
import { cn } from '@/lib/utils';

const NADA = {
    beres: ['border-masuk/40 bg-masuk/10', 'text-masuk', CircleCheck],
    waspada: [
        'border-waspada/60 bg-waspada/15',
        'text-yellow-800 dark:text-yellow-300',
        TriangleAlert,
    ],
    bahaya: ['border-bahaya/40 bg-bahaya/10', 'text-bahaya', CircleAlert],
};

/** Kotak pesan berwarna dengan ikon; tulisannya tetap hitam supaya mudah dibaca. */
export function Pesan({ nada = 'beres', className, children }) {
    const [latar, warna, Ikon] = NADA[nada];

    return (
        <div
            role="status"
            className={cn(
                'flex items-start gap-3 rounded-xl border p-4',
                latar,
                className,
            )}
        >
            <Ikon
                className={cn('mt-0.5 size-5 shrink-0', warna)}
                aria-hidden="true"
            />
            <div className="min-w-0 flex-1">{children}</div>
        </div>
    );
}
