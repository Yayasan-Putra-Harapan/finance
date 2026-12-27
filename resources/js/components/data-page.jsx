import { Form } from '@inertiajs/react';
import { useState } from 'react';
import { Plus } from 'lucide-react';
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
import { cn } from '@/lib/utils';

/** Angka kunci di atas tabel. */
export function Ringkasan({ items }) {
    return (
        <dl className="flex flex-wrap gap-px overflow-hidden rounded-lg border bg-border">
            {items.map(({ label, value, keterangan, bahaya }) => (
                <div key={label} className="flex-1 basis-40 bg-card px-4 py-3">
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd
                        className={cn(
                            'tabular mt-1 text-xl font-bold tracking-tight',
                            bahaya && 'text-destructive',
                        )}
                    >
                        {value}
                    </dd>
                    {keterangan && (
                        <dd className="text-xs text-muted-foreground">
                            {keterangan}
                        </dd>
                    )}
                </div>
            ))}
        </dl>
    );
}

/** Form tambah data, tertutup dulu supaya daftar langsung terlihat. */
export function FormPanel({ judul, children }) {
    return (
        <details className="group rounded-lg border bg-card">
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-primary select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                <Plus className="size-4 transition-transform group-open:rotate-45" />
                {judul}
            </summary>
            <div className="border-t">{children}</div>
        </details>
    );
}

/** Tombol di baris tabel yang membuka form kecil berlabel. */
export function AksiDialog({ tombol, judul, keterangan, variant, children }) {
    const [open, setOpen] = useState(false);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button size="sm" variant={variant}>
                    {tombol}
                </Button>
            </DialogTrigger>
            <DialogContent className="text-left">
                <DialogHeader>
                    <DialogTitle>{judul}</DialogTitle>
                    <DialogDescription>{keterangan}</DialogDescription>
                </DialogHeader>
                {children(() => setOpen(false))}
            </DialogContent>
        </Dialog>
    );
}

/** Tombol hapus yang meminta konfirmasi dulu. `form` berasal dari Controller.destroy.form(id). */
export function HapusDialog({ form, pesan }) {
    const [open, setOpen] = useState(false);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button size="sm" variant="destructive">
                    Hapus
                </Button>
            </DialogTrigger>
            <DialogContent role="alertdialog" className="text-left">
                <DialogHeader>
                    <DialogTitle>Konfirmasi hapus</DialogTitle>
                    <DialogDescription>{pesan}</DialogDescription>
                </DialogHeader>
                <Form
                    {...form}
                    options={{ preserveScroll: true }}
                    onSuccess={() => setOpen(false)}
                >
                    {({ processing }) => (
                        <DialogFooter>
                            <DialogClose asChild>
                                <Button type="button" variant="outline">
                                    Batal
                                </Button>
                            </DialogClose>
                            <Button variant="destructive" disabled={processing}>
                                Hapus
                            </Button>
                        </DialogFooter>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}

const NADA = {
    baik: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
    proses: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300',
    buruk: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
    netral: 'bg-muted text-muted-foreground',
};

export function Status({ nada = 'netral', children }) {
    return (
        <span
            className={cn(
                'inline-flex w-fit rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap',
                NADA[nada],
            )}
        >
            {children}
        </span>
    );
}
