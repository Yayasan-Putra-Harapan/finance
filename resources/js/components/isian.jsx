import { useId, useState } from 'react';
import InputError from '@/components/input-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { cn, terbilang } from '@/lib/utils';

/** Satu isian formulir: label di atas, lalu bantuan dan pesan salah di bawahnya. `children` menerima id. */
export function Isian({
    label,
    bantuan,
    error,
    opsional,
    className,
    children,
}) {
    const id = useId();

    return (
        <div className={cn('grid content-start gap-1.5', className)}>
            <Label htmlFor={id} className="leading-snug">
                {label}
                {opsional && (
                    <span className="ml-1.5 font-normal text-muted-foreground">
                        (boleh kosong)
                    </span>
                )}
            </Label>
            {children(id)}
            {bantuan && (
                <p className="text-sm text-muted-foreground">{bantuan}</p>
            )}
            <InputError message={error} />
        </div>
    );
}

/** Isian teks, tanggal, atau bulan. Atribut lain diteruskan ke input. */
export function IsianTeks({
    label,
    bantuan,
    error,
    opsional,
    className,
    ...input
}) {
    return (
        <Isian {...{ label, bantuan, error, opsional, className }}>
            {(id) => <Input id={id} required={!opsional} {...input} />}
        </Isian>
    );
}

/** Isian pilihan. `items` berisi [nilai, label]; `kosong` adalah pilihan awal bila belum ada yang dipilih. */
export function IsianPilih({
    label,
    bantuan,
    error,
    opsional,
    className,
    items,
    kosong,
    ...select
}) {
    return (
        <Isian {...{ label, bantuan, error, opsional, className }}>
            {(id) => (
                <NativeSelect
                    id={id}
                    required={!opsional}
                    defaultValue={select.value === undefined ? '' : undefined}
                    {...select}
                >
                    {kosong && (
                        <option value="" disabled={!opsional}>
                            {kosong}
                        </option>
                    )}
                    {items.map(([nilai, teks]) => (
                        <option key={nilai} value={nilai}>
                            {teks}
                        </option>
                    ))}
                </NativeSelect>
            )}
        </Isian>
    );
}

/** Pilihan unit; tidak ditampilkan bila pengguna hanya punya satu unit. */
export function IsianUnit({ units, error, ...lain }) {
    if (units.length === 1) {
        return <input type="hidden" name="unit_id" value={units[0].id} />;
    }

    return (
        <IsianPilih
            label="Unit"
            name="unit_id"
            kosong="Pilih unit"
            items={units.map((u) => [u.id, u.nama])}
            error={error}
            {...lain}
        />
    );
}

/** "5155250.00" dari server => "5.155.250"; sen ditulis dengan koma hanya bila ada. */
function tulisRupiah(teks) {
    const [bulat, sen] = teks.split(',');
    const angka = bulat.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
    const titik = angka.replace(/\B(?=(\d{3})+$)/g, '.');

    return sen === undefined
        ? titik
        : `${titik || '0'},${sen.replace(/\D/g, '').slice(0, 2)}`;
}

/** Isian uang: titik ribuan muncul sendiri dan angkanya dieja, supaya kelebihan nol langsung terlihat. */
export function IsianRupiah({
    label,
    name,
    bantuan,
    error,
    opsional,
    className,
    defaultValue = '',
    disabled,
}) {
    const [teks, setTeks] = useState(() =>
        defaultValue === '' || defaultValue === null
            ? ''
            : tulisRupiah(
                  String(defaultValue).replace(/\.0+$/, '').replace('.', ','),
              ),
    );
    const nilai = teks.replaceAll('.', '').replace(',', '.');

    return (
        <Isian {...{ label, bantuan, error, opsional, className }}>
            {(id) => (
                <>
                    <div className="relative">
                        <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted-foreground"
                        >
                            Rp
                        </span>
                        <Input
                            id={id}
                            inputMode="decimal"
                            autoComplete="off"
                            className="tabular pl-10"
                            value={teks}
                            onChange={(e) =>
                                setTeks(tulisRupiah(e.target.value))
                            }
                            required={!opsional}
                            disabled={disabled}
                            aria-describedby={`${id}-eja`}
                        />
                    </div>
                    {!disabled && (
                        <input type="hidden" name={name} value={nilai} />
                    )}
                    <p
                        id={`${id}-eja`}
                        className="min-h-5 text-sm text-muted-foreground first-letter:uppercase"
                    >
                        {Number(nilai) > 0 &&
                            Number(nilai) < 1e15 &&
                            `${terbilang(nilai)} rupiah`}
                    </p>
                </>
            )}
        </Isian>
    );
}
