import { Monitor, Moon, Sun } from 'lucide-react';
import { useAppearance } from '@/hooks/use-appearance';
import { cn } from '@/lib/utils';
export default function AppearanceToggleTab({ className = '', ...props }) {
    const { appearance, updateAppearance } = useAppearance();
    const tabs = [
        {
            value: 'light',
            icon: Sun,
            label: 'Terang',
        },
        {
            value: 'dark',
            icon: Moon,
            label: 'Gelap',
        },
        {
            value: 'system',
            icon: Monitor,
            label: 'Sistem',
        },
    ];
    return (
        <div
            className={cn(
                'inline-flex flex-wrap gap-1 rounded-lg bg-neutral-100 p-1 dark:bg-neutral-800',
                className,
            )}
            {...props}
        >
            {tabs.map(({ value, icon: Icon, label }) => (
                <button
                    key={value}
                    type="button"
                    aria-pressed={appearance === value}
                    onClick={() => updateAppearance(value)}
                    className={cn(
                        'flex min-h-11 items-center gap-2 rounded-md px-4 transition-colors',
                        appearance === value
                            ? 'bg-white shadow-xs dark:bg-neutral-700 dark:text-neutral-100'
                            : 'text-neutral-700 hover:bg-neutral-200/60 hover:text-black dark:text-neutral-400 dark:hover:bg-neutral-700/60',
                    )}
                >
                    <Icon className="size-5" />
                    <span className="">{label}</span>
                </button>
            ))}
        </div>
    );
}
