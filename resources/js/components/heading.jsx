/** Judul halaman; `actions` untuk tombol utama di sisi kanan. */
export default function Heading({
    title,
    description,
    variant = 'default',
    actions,
}) {
    if (variant === 'small') {
        return (
            <header>
                <h3 className="mb-0.5 text-base font-semibold">{title}</h3>
                {description && (
                    <p className="text-sm text-muted-foreground">
                        {description}
                    </p>
                )}
            </header>
        );
    }
    return (
        <header className="mb-2 flex flex-wrap items-end justify-between gap-3">
            <div className="max-w-2xl space-y-1">
                <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
                {description && (
                    <p className="text-sm leading-relaxed text-muted-foreground">
                        {description}
                    </p>
                )}
            </div>
            {actions}
        </header>
    );
}
