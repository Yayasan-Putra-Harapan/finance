import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { UKURAN, useUkuranTulisan } from '@/hooks/use-ukuran-tulisan';

const HURUF = ['text-sm', 'text-lg', 'text-2xl'];

/** Tiga pilihan ukuran tulisan untuk seluruh sistem; disimpan di perangkat ini. */
export function UkuranTulisan() {
    const [ukuran, ubah] = useUkuranTulisan();

    return (
        <div className="tanpa-cetak ml-auto flex items-center gap-2">
            <span
                id="label_ukuran"
                className="hidden text-sm text-muted-foreground lg:inline"
            >
                Ukuran tulisan
            </span>
            <ToggleGroup
                type="single"
                variant="outline"
                value={ukuran}
                onValueChange={ubah}
                aria-labelledby="label_ukuran"
            >
                {UKURAN.map((u, i) => (
                    <ToggleGroupItem
                        key={u.key}
                        value={u.key}
                        aria-label={u.label}
                        title={u.label}
                        className="w-10 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                    >
                        <span
                            aria-hidden="true"
                            className={`${HURUF[i]} leading-none font-semibold`}
                        >
                            A
                        </span>
                    </ToggleGroupItem>
                ))}
            </ToggleGroup>
        </div>
    );
}
