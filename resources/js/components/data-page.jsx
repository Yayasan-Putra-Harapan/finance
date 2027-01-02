import { Form, usePage } from '@inertiajs/react';
import {
    ArrowDownLeft,
    ArrowUpRight,
    CircleAlert,
    CircleCheck,
    Clock,
    Hash,
    Plus,
    Trash2,
    TriangleAlert,
    Wallet,
    X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';

// Warna mengikuti arti di app.css dan selalu ditemani ikon, jadi tidak bergantung pada warna saja.
const NADA_ANGKA = {
    saldo: ['border-saldo/30 bg-saldo/8', 'bg-saldo', Wallet],
    masuk: ['border-masuk/30 bg-masuk/8', 'bg-masuk', ArrowDownLeft],
    keluar: ['border-keluar/30 bg-keluar/8', 'bg-keluar', ArrowUpRight],
    beres: ['border-masuk/30 bg-masuk/8', 'bg-masuk', CircleCheck],
    waspada: [
        'border-waspada/60 bg-waspada/15',
        'bg-waspada text-black',
        Clock,
    ],
    bahaya: ['border-bahaya/30 bg-bahaya/8', 'bg-bahaya', TriangleAlert],
    netral: ['bg-card', 'bg-slate-600', Hash],
};

/** Angka kunci di atas halaman. `nada` memberi warna dan ikon; `utama` untuk satu angka terpenting. */
export function Ringkasan({ items }) {
    return (
        <ul
            className={cn(
                'grid gap-3 max-sm:gap-2',
                // Empat angka disusun 2 x 2 supaya tidak ada yang tertinggal sendirian.
                items.length === 4
                    ? 'grid-cols-[repeat(auto-fit,minmax(min(100%,21rem),1fr))]'
                    : 'grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))]',
            )}
        >
            {items.map(
                ({
                    label,
                    value,
                    keterangan,
                    nada = 'netral',
                    ikon,
                    utama,
                }) => {
                    const [latar, bulatan, bawaan] = NADA_ANGKA[nada];
                    const Ikon = ikon ?? bawaan;

                    return (
                        <li
                            key={label}
                            className={cn(
                                'flex items-center gap-4 rounded-xl border p-4 max-sm:gap-3 max-sm:px-3 max-sm:py-2.5',
                                utama
                                    ? 'border-transparent bg-blue-800 text-white'
                                    : latar,
                            )}
                        >
                            <span
                                className={cn(
                                    'flex size-11 shrink-0 items-center justify-center rounded-lg text-white max-sm:size-9',
                                    utama ? 'bg-white/20' : bulatan,
                                )}
                            >
                                <Ikon
                                    className="size-6 max-sm:size-5"
                                    aria-hidden="true"
                                />
                            </span>
                            <div className="min-w-0">
                                <p className="font-medium">{label}</p>
                                <p className="tabular text-xl font-bold tracking-tight wrap-anywhere max-sm:text-lg">
                                    {value}
                                </p>
                                {keterangan && (
                                    <p className="text-sm">{keterangan}</p>
                                )}
                            </div>
                        </li>
                    );
                },
            )}
        </ul>
    );
}

/** Baris tombol "tambah"; panel yang dibuka mengambil lebar penuh di bawahnya. */
export function BarisTambah({ children }) {
    return <div className="flex flex-wrap gap-3 max-sm:gap-2">{children}</div>;
}

/**
 * Tombol tambah data yang membuka formulirnya di tempat yang sama. Setelah tersimpan, isian
 * dikosongkan dan panel tetap terbuka supaya bisa mencatat beberapa data berturut-turut.
 * `?tambah=` (jalan pintas dashboard) langsung membuka panel dengan `utama`.
 */
export function FormTambah({
    judul,
    keterangan,
    tombol,
    utama = true,
    form,
    nonaktif,
    onBerhasil,
    children,
}) {
    const { url } = usePage();
    const [terbuka, setTerbuka] = useState(
        () => utama && /[?&]tambah=/.test(url),
    );
    const [ke, setKe] = useState(0);
    const panel = useRef(null);

    useEffect(() => {
        if (terbuka) {
            panel.current
                ?.querySelector('input:not([type=hidden]), select')
                ?.focus({ preventScroll: true });
        }
    }, [terbuka, ke]);

    if (!terbuka) {
        return (
            <Button
                type="button"
                size="lg"
                variant={utama ? 'default' : 'outline'}
                aria-expanded={false}
                className="max-sm:flex-1"
                onClick={() => setTerbuka(true)}
            >
                <Plus />
                {judul}
            </Button>
        );
    }

    return (
        <section
            ref={panel}
            aria-label={judul}
            className="@container basis-full rounded-xl border bg-card"
        >
            <div className="flex items-start justify-between gap-3 border-b px-5 py-4 max-sm:items-center max-sm:px-4 max-sm:py-2">
                <div>
                    <h2 className="text-lg font-semibold">{judul}</h2>
                    {keterangan && (
                        <p className="text-sm text-muted-foreground">
                            {keterangan}
                        </p>
                    )}
                </div>
                <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setTerbuka(false)}
                >
                    <X />
                    Tutup
                </Button>
            </div>
            <Form
                key={ke}
                {...form}
                options={{ preserveScroll: true }}
                onSuccess={() => {
                    setKe((n) => n + 1);
                    onBerhasil?.();
                }}
                className="grid gap-x-5 gap-y-4 p-5 max-sm:p-4 @xl:grid-cols-2 @4xl:grid-cols-3"
            >
                {({ processing, errors }) => (
                    <>
                        {children({ errors })}
                        <div className="col-span-full pt-1">
                            <Button
                                size="lg"
                                disabled={processing || nonaktif}
                                className="max-sm:w-full"
                            >
                                {processing ? 'Menyimpan...' : tombol}
                            </Button>
                        </div>
                    </>
                )}
            </Form>
        </section>
    );
}

/** Tombol di baris tabel yang membuka formulir kecil berlabel, misalnya Ubah atau Bayar. */
export function FormDialog({
    tombol,
    judul,
    keterangan,
    variant = 'outline',
    form,
    simpan = 'Simpan perubahan',
    bahaya,
    children,
}) {
    const [open, setOpen] = useState(false);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant={variant}>{tombol}</Button>
            </DialogTrigger>
            <DialogContent className="text-left">
                <DialogHeader>
                    <DialogTitle>{judul}</DialogTitle>
                    <DialogDescription className={keterangan ? '' : 'sr-only'}>
                        {keterangan ?? judul}
                    </DialogDescription>
                </DialogHeader>
                <Form
                    {...form}
                    options={{ preserveScroll: true }}
                    onSuccess={() => setOpen(false)}
                    className="grid gap-4"
                >
                    {({ processing, errors }) => (
                        <>
                            {children?.({ errors })}
                            <DialogFooter>
                                <DialogClose asChild>
                                    <Button type="button" variant="outline">
                                        Batal
                                    </Button>
                                </DialogClose>
                                <Button
                                    variant={bahaya ? 'destructive' : 'default'}
                                    disabled={processing}
                                >
                                    {processing ? 'Menyimpan...' : simpan}
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}

/** Tombol hapus yang meminta konfirmasi dulu. `form` berasal dari Controller.destroy.form(id). */
export function HapusDialog({ form, pesan }) {
    return (
        <FormDialog
            tombol={
                <>
                    <Trash2 />
                    Hapus
                </>
            }
            judul={pesan}
            keterangan="Data yang dihapus tidak bisa dikembalikan."
            variant="hapus"
            form={form}
            simpan="Ya, hapus"
            bahaya
        />
    );
}

/** Tabel daftar. Di tempat sempit tiap baris berubah menjadi kartu (lihat `.tabel-kartu` di app.css);
 * `kartu={false}` untuk tabel angka yang kolomnya sedikit. */
export function Tabel({ kolom, kosong, kartu = true, children }) {
    const baris = Array.isArray(children) ? children : [children];

    return (
        <div className="overflow-hidden rounded-xl border bg-card">
            <Table
                className={
                    kartu ? 'tabel-kartu' : 'max-sm:[&_:is(td,th)]:px-1.5'
                }
            >
                <TableHeader>
                    <TableRow>
                        {kolom.map((k) => (
                            <TableHead key={k}>{k}</TableHead>
                        ))}
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {baris.flat().length > 0 ? (
                        children
                    ) : (
                        <TableRow>
                            <TableCell
                                colSpan={kolom.length}
                                className="py-8 text-center text-base whitespace-normal text-muted-foreground"
                            >
                                {kosong}
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>
        </div>
    );
}

/** Sel dua tingkat: nilai utama tebal, rincian kecil di bawahnya.
 * `utama` menjadikannya judul kartu di HP; tanpa itu sel pertama yang dipakai. */
export function Sel({ label, rincian = [], utama, className, children }) {
    return (
        <TableCell
            data-label={label}
            className={cn(
                'wrap-anywhere whitespace-normal',
                utama && 'sel-utama',
                className,
            )}
        >
            <div>
                <div className="font-semibold">{children}</div>
                {rincian.filter(Boolean).map((r, i) => (
                    <div
                        key={i}
                        className="text-sm font-normal text-muted-foreground"
                    >
                        {r}
                    </div>
                ))}
            </div>
        </TableCell>
    );
}

/** Kolom tombol di ujung kanan baris. */
export function SelAksi({ children }) {
    return (
        <TableCell className="sel-aksi">
            <div className="flex flex-wrap justify-end gap-2">{children}</div>
        </TableCell>
    );
}

const NADA = {
    baik: [
        'bg-green-100 text-green-900 dark:bg-green-900/40 dark:text-green-200',
        CircleCheck,
    ],
    proses: [
        'bg-yellow-100 text-yellow-900 dark:bg-yellow-900/40 dark:text-yellow-200',
        Clock,
    ],
    buruk: [
        'bg-red-100 text-red-900 dark:bg-red-900/40 dark:text-red-200',
        CircleAlert,
    ],
    netral: ['bg-muted text-foreground', null],
};

export function Status({ nada = 'netral', children }) {
    const [gaya, Ikon] = NADA[nada];

    return (
        <span
            className={cn(
                'inline-flex w-fit items-center gap-1.5 rounded-md px-2.5 py-1 text-sm font-medium whitespace-nowrap',
                gaya,
            )}
        >
            {Ikon && <Ikon className="size-4 shrink-0" aria-hidden="true" />}
            {children}
        </span>
    );
}
