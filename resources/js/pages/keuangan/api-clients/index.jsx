import { Form, Head, Link, router } from '@inertiajs/react';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Label } from '@/components/ui/label';
import { useEffect, useState } from 'react';
import ApiClientController from '@/actions/App/Http/Controllers/Keuangan/ApiClientController';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { dashboard } from '@/routes';
import { index as apiClientsIndex } from '@/routes/keuangan/api-clients';

function useFlashApiToken() {
    const [token, setToken] = useState(null);

    useEffect(() => {
        return router.on('flash', (event) => {
            const value = event.detail?.flash?.apiToken;
            if (value) {
                setToken(value);
            }
        });
    }, []);

    return [token, setToken];
}

function AbilityCheckboxes({ abilityOptions, defaultSelected = [], errors }) {
    return (
        <div className="grid gap-1.5">
            {[
                ['read:', 'Boleh membaca'],
                ['write:', 'Boleh mengirim data'],
            ].map(([awalan, judul]) => (
                <fieldset key={awalan} className="mb-2">
                    <legend className="mb-1.5 text-sm font-medium">
                        {judul}
                    </legend>
                    <div className="grid gap-1.5 sm:grid-cols-2">
                        {abilityOptions
                            .filter((ability) =>
                                ability.value.startsWith(awalan),
                            )
                            .map((ability) => (
                                <Label
                                    key={ability.value}
                                    className="flex min-h-7 items-center gap-2 text-sm"
                                >
                                    <Checkbox
                                        name="abilities[]"
                                        value={ability.value}
                                        defaultChecked={defaultSelected.includes(
                                            ability.value,
                                        )}
                                    />
                                    {ability.label}
                                </Label>
                            ))}
                    </div>
                </fieldset>
            ))}
            <InputError message={errors?.abilities} />
        </div>
    );
}

const MASA_BERLAKU = [
    [30, '30 hari'],
    [90, '90 hari'],
    [180, '6 bulan'],
    [365, '1 tahun'],
];

function MasaBerlaku({ className }) {
    return (
        <NativeSelect
            name="masa_berlaku_hari"
            defaultValue="180"
            className={className}
            aria-label="Masa berlaku token"
        >
            {MASA_BERLAKU.map(([hari, label]) => (
                <option key={hari} value={hari}>
                    Berlaku {label}
                </option>
            ))}
        </NativeSelect>
    );
}

function PicFields({ client, errors }) {
    return (
        <>
            <div className="grid gap-1.5">
                <Label className="text-sm font-medium" htmlFor="pic_nama">
                    PIC Sistem
                </Label>
                <Input
                    id="pic_nama"
                    name="pic_nama"
                    defaultValue={client?.pic_nama ?? ''}
                />
                <InputError message={errors?.pic_nama} />
            </div>
            <div className="grid gap-1.5">
                <Label className="text-sm font-medium" htmlFor="pic_kontak">
                    Kontak PIC
                </Label>
                <Input
                    id="pic_kontak"
                    name="pic_kontak"
                    defaultValue={client?.pic_kontak ?? ''}
                />
                <InputError message={errors?.pic_kontak} />
            </div>
            <div className="grid gap-1.5">
                <Label className="text-sm font-medium" htmlFor="ip_diizinkan">
                    IP yang Diizinkan
                </Label>
                <Input
                    id="ip_diizinkan"
                    name="ip_diizinkan"
                    placeholder="kosong = semua IP; pisahkan dengan koma"
                    defaultValue={client?.ip_diizinkan ?? ''}
                />
                <InputError message={errors?.ip_diizinkan} />
            </div>
        </>
    );
}

function Kedaluwarsa({ value }) {
    if (!value) {
        return (
            <span className="text-amber-600">
                Tanpa batas (terbitkan ulang)
            </span>
        );
    }

    const hari = Math.ceil((new Date(value) - new Date()) / 86_400_000);
    const tanggal = new Date(value).toLocaleDateString('id-ID');

    if (hari < 0) {
        return <span className="text-destructive">Kedaluwarsa {tanggal}</span>;
    }

    return (
        <span className={hari <= 30 ? 'text-amber-600' : undefined}>
            {tanggal} ({hari} hari lagi)
        </span>
    );
}

function AbilityBadges({ abilities, abilityOptions }) {
    if (!abilities || abilities.length === 0) {
        return <span className="text-muted-foreground">-</span>;
    }

    return (
        <div className="flex flex-wrap gap-1">
            {abilities.map((value) => {
                const option = abilityOptions.find((o) => o.value === value);
                return (
                    <span
                        key={value}
                        className="rounded-full bg-muted px-2 py-0.5 text-xs"
                    >
                        {option?.label ?? value}
                    </span>
                );
            })}
        </div>
    );
}

export default function ApiClientsIndex({
    clients,
    abilityOptions,
    logs = [],
    filterAksi = 'semua',
}) {
    const [token, setToken] = useFlashApiToken();
    const [editingId, setEditingId] = useState(null);

    return (
        <div className="flex flex-1 flex-col gap-6 p-4">
            <Head title="Klien API" />

            <Heading
                title="Klien API"
                description="Kelola akses sistem eksternal (paket lain dalam Sistem Terintegrasi Yayasan) untuk mengambil data dari sistem keuangan ini via API."
            />

            <Dialog
                open={!!token}
                onOpenChange={(open) => !open && setToken(null)}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Token API</DialogTitle>
                        <DialogDescription>
                            Salin token ini sekarang. Token tidak akan
                            ditampilkan lagi setelah dialog ini ditutup.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="flex items-center gap-2">
                        <Input
                            readOnly
                            value={token ?? ''}
                            className="font-mono text-xs"
                        />
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() =>
                                navigator.clipboard.writeText(token ?? '')
                            }
                        >
                            Salin
                        </Button>
                    </div>
                    <DialogFooter>
                        <Button type="button" onClick={() => setToken(null)}>
                            Selesai
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Form
                {...ApiClientController.store.form()}
                resetOnSuccess
                className="grid grid-cols-1 gap-4 rounded-lg border bg-card p-5 md:grid-cols-3"
            >
                {({ processing, errors }) => (
                    <>
                        <div className="grid gap-1.5 md:col-span-1">
                            <Label
                                className="text-sm font-medium"
                                htmlFor="nama"
                            >
                                Nama Klien
                            </Label>
                            <Input id="nama" name="nama" required />
                            <InputError message={errors.nama} />
                        </div>
                        <div className="grid gap-1.5 md:col-span-1">
                            <Label
                                className="text-sm font-medium"
                                htmlFor="deskripsi"
                            >
                                Deskripsi
                            </Label>
                            <Input id="deskripsi" name="deskripsi" />
                            <InputError message={errors.deskripsi} />
                        </div>
                        <div className="flex flex-wrap items-end gap-2 md:col-span-1">
                            <MasaBerlaku className="w-40" />
                            <Button disabled={processing}>
                                Buat Klien & Terbitkan Token
                            </Button>
                        </div>
                        <PicFields errors={errors} />
                        <div className="md:col-span-3">
                            <AbilityCheckboxes
                                abilityOptions={abilityOptions}
                                errors={errors}
                            />
                        </div>
                    </>
                )}
            </Form>

            <div className="overflow-x-auto rounded-lg border bg-card">
                <Table className="w-full text-sm">
                    <TableHeader className="bg-muted/50 text-left">
                        <TableRow>
                            <TableHead className="p-3 font-medium">
                                Nama
                            </TableHead>
                            <TableHead className="p-3 font-medium">
                                Deskripsi
                            </TableHead>
                            <TableHead className="p-3 font-medium">
                                Ability
                            </TableHead>
                            <TableHead className="p-3 font-medium">
                                Status
                            </TableHead>
                            <TableHead className="p-3 font-medium">
                                Token Berlaku s.d.
                            </TableHead>
                            <TableHead className="p-3 font-medium">
                                Terakhir Dipakai
                            </TableHead>
                            <TableHead className="p-3 font-medium">
                                Aksi
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {clients.map((client) =>
                            editingId === client.id ? (
                                <TableRow
                                    key={client.id}
                                    className="border-t bg-muted/30"
                                >
                                    <TableCell colSpan={7} className="p-3">
                                        <Form
                                            {...ApiClientController.update.form(
                                                client.id,
                                            )}
                                            onSuccess={() => setEditingId(null)}
                                            className="grid grid-cols-1 gap-3 md:grid-cols-3"
                                        >
                                            {({ processing, errors }) => (
                                                <>
                                                    <Input
                                                        name="nama"
                                                        defaultValue={
                                                            client.nama
                                                        }
                                                        required
                                                    />
                                                    <Input
                                                        name="deskripsi"
                                                        defaultValue={
                                                            client.deskripsi ??
                                                            ''
                                                        }
                                                    />
                                                    <div className="flex gap-2">
                                                        <Button
                                                            size="sm"
                                                            disabled={
                                                                processing
                                                            }
                                                        >
                                                            Simpan
                                                        </Button>
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={() =>
                                                                setEditingId(
                                                                    null,
                                                                )
                                                            }
                                                        >
                                                            Batal
                                                        </Button>
                                                    </div>
                                                    <PicFields
                                                        client={client}
                                                        errors={errors}
                                                    />
                                                    <div className="md:col-span-3">
                                                        <AbilityCheckboxes
                                                            abilityOptions={
                                                                abilityOptions
                                                            }
                                                            defaultSelected={
                                                                client.abilities ??
                                                                []
                                                            }
                                                            errors={errors}
                                                        />
                                                    </div>
                                                    <p className="text-xs text-muted-foreground md:col-span-3">
                                                        Setelah menyimpan
                                                        perubahan ability, klik
                                                        &quot;Terbitkan
                                                        Ulang&quot; agar token
                                                        yang sudah ada ikut
                                                        memakai ability baru.
                                                    </p>
                                                </>
                                            )}
                                        </Form>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                <TableRow key={client.id} className="border-t">
                                    <TableCell className="p-3">
                                        {client.nama}
                                        {client.sso_owner_sub && (
                                            <div className="text-xs text-muted-foreground">
                                                Dibuat lewat Portal API
                                            </div>
                                        )}
                                        {client.pic_nama && (
                                            <div className="text-xs text-muted-foreground">
                                                PIC: {client.pic_nama}
                                                {client.pic_kontak &&
                                                    ` (${client.pic_kontak})`}
                                            </div>
                                        )}
                                        <div className="text-xs text-muted-foreground">
                                            {client.ip_diizinkan
                                                ? `IP: ${client.ip_diizinkan}`
                                                : 'Semua IP'}
                                        </div>
                                    </TableCell>
                                    <TableCell className="p-3 text-muted-foreground">
                                        {client.deskripsi ?? '-'}
                                    </TableCell>
                                    <TableCell className="p-3">
                                        <AbilityBadges
                                            abilities={client.abilities}
                                            abilityOptions={abilityOptions}
                                        />
                                    </TableCell>
                                    <TableCell className="p-3">
                                        {client.is_aktif ? (
                                            <span className="text-emerald-700 dark:text-emerald-400">
                                                Aktif
                                            </span>
                                        ) : client.sso_owner_sub &&
                                          !client.disetujui_at ? (
                                            <span className="font-medium text-amber-700 dark:text-amber-400">
                                                Menunggu persetujuan
                                            </span>
                                        ) : (
                                            <span className="text-muted-foreground">
                                                Nonaktif
                                            </span>
                                        )}
                                    </TableCell>
                                    <TableCell className="p-3">
                                        <Kedaluwarsa
                                            value={client.token_expires_at}
                                        />
                                    </TableCell>
                                    <TableCell className="p-3">
                                        {client.last_used_at
                                            ? new Date(
                                                  client.last_used_at,
                                              ).toLocaleString('id-ID')
                                            : 'Belum pernah'}
                                    </TableCell>
                                    <TableCell className="p-3">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                onClick={() =>
                                                    setEditingId(client.id)
                                                }
                                            >
                                                Edit
                                            </Button>
                                            <Form
                                                {...ApiClientController.regenerateToken.form(
                                                    client.id,
                                                )}
                                                className="flex items-center gap-1"
                                            >
                                                {({ processing }) => (
                                                    <>
                                                        <MasaBerlaku className="h-8 w-40" />
                                                        <Button
                                                            type="submit"
                                                            size="sm"
                                                            variant="outline"
                                                            disabled={
                                                                processing
                                                            }
                                                            onClick={(e) => {
                                                                if (
                                                                    !confirm(
                                                                        `Terbitkan ulang token untuk ${client.nama}? Token lama akan langsung tidak berlaku.`,
                                                                    )
                                                                )
                                                                    e.preventDefault();
                                                            }}
                                                        >
                                                            Terbitkan Ulang
                                                        </Button>
                                                    </>
                                                )}
                                            </Form>
                                            <Form
                                                {...ApiClientController.toggleActive.form(
                                                    client.id,
                                                )}
                                            >
                                                {({ processing }) => (
                                                    <Button
                                                        type="submit"
                                                        size="sm"
                                                        variant="outline"
                                                        disabled={processing}
                                                    >
                                                        {client.is_aktif
                                                            ? 'Nonaktifkan'
                                                            : client.sso_owner_sub
                                                              ? 'Setujui'
                                                              : 'Aktifkan'}
                                                    </Button>
                                                )}
                                            </Form>
                                            <Form
                                                {...ApiClientController.destroy.form(
                                                    client.id,
                                                )}
                                                onSubmit={(e) => {
                                                    if (
                                                        !confirm(
                                                            `Hapus klien ${client.nama}?`,
                                                        )
                                                    )
                                                        e.preventDefault();
                                                }}
                                            >
                                                {({ processing }) => (
                                                    <Button
                                                        type="submit"
                                                        variant="destructive"
                                                        size="sm"
                                                        disabled={processing}
                                                    >
                                                        Hapus
                                                    </Button>
                                                )}
                                            </Form>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ),
                        )}
                        {clients.length === 0 && (
                            <TableRow>
                                <TableCell
                                    className="p-3 text-muted-foreground"
                                    colSpan={7}
                                >
                                    Belum ada klien API.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>

            <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="text-base font-semibold">
                            Log Aktivitas API (100 terbaru)
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            Mencatat siapa yang mengambil data (GET) maupun
                            mengirim/mengubah data (POST) lewat API.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {[
                            ['semua', 'Semua'],
                            ['ambil_data', 'Ambil data (GET)'],
                            ['ubah_data', 'Ubah data (POST)'],
                        ].map(([kode, label]) => (
                            <Button
                                key={kode}
                                asChild
                                size="sm"
                                variant={
                                    filterAksi === kode ? 'default' : 'outline'
                                }
                            >
                                <Link
                                    href={
                                        kode === 'semua'
                                            ? apiClientsIndex().url
                                            : `${apiClientsIndex().url}?aksi=${kode}`
                                    }
                                    preserveScroll
                                >
                                    {label}
                                </Link>
                            </Button>
                        ))}
                    </div>
                </div>

                <div className="overflow-x-auto rounded-lg border bg-card">
                    <Table className="tabel-kartu w-full text-sm">
                        <TableHeader className="bg-muted/50 text-left">
                            <TableRow>
                                <TableHead className="p-3 font-medium">
                                    Waktu
                                </TableHead>
                                <TableHead className="p-3 font-medium">
                                    Klien / PIC
                                </TableHead>
                                <TableHead className="p-3 font-medium">
                                    Aksi
                                </TableHead>
                                <TableHead className="p-3 font-medium">
                                    Endpoint
                                </TableHead>
                                <TableHead className="p-3 font-medium">
                                    Status
                                </TableHead>
                                <TableHead className="p-3 font-medium">
                                    IP
                                </TableHead>
                                <TableHead className="p-3 font-medium">
                                    Detail
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {logs.map((log) => (
                                <TableRow key={log.id} className="border-t">
                                    <TableCell
                                        data-label="Waktu"
                                        className="p-3 text-xs whitespace-nowrap text-muted-foreground"
                                    >
                                        {new Date(
                                            log.created_at,
                                        ).toLocaleString('id-ID')}
                                    </TableCell>
                                    <TableCell
                                        data-label="Klien / PIC"
                                        className="p-3"
                                    >
                                        <div className="font-medium">
                                            {log.api_client?.nama ?? '—'}
                                        </div>
                                        {log.api_client?.pic_nama && (
                                            <div className="text-xs text-muted-foreground">
                                                {log.api_client.pic_nama}
                                            </div>
                                        )}
                                    </TableCell>
                                    <TableCell
                                        data-label="Aksi"
                                        className="p-3"
                                    >
                                        <Badge
                                            variant={
                                                log.aksi === 'ubah_data'
                                                    ? 'default'
                                                    : 'secondary'
                                            }
                                        >
                                            {log.aksi === 'ubah_data'
                                                ? `Ubah data (${log.method})`
                                                : `Ambil data (${log.method})`}
                                        </Badge>
                                    </TableCell>
                                    <TableCell
                                        data-label="Endpoint"
                                        className="p-3 font-mono text-xs"
                                    >
                                        {log.endpoint}
                                    </TableCell>
                                    <TableCell
                                        data-label="Status"
                                        className="tabular p-3"
                                    >
                                        {log.status_code}
                                    </TableCell>
                                    <TableCell
                                        data-label="IP"
                                        className="p-3 font-mono text-xs"
                                    >
                                        {log.ip_address ?? '—'}
                                    </TableCell>
                                    <TableCell
                                        data-label="Detail"
                                        className="max-w-xs truncate p-3 font-mono text-xs text-muted-foreground"
                                        title={log.ringkasan ?? ''}
                                    >
                                        {log.ringkasan ?? '—'}
                                    </TableCell>
                                </TableRow>
                            ))}
                            {logs.length === 0 && (
                                <TableRow>
                                    <TableCell
                                        className="p-3 text-muted-foreground"
                                        colSpan={7}
                                    >
                                        Belum ada aktivitas API tercatat.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
            </div>
        </div>
    );
}
ApiClientsIndex.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
        {
            title: 'Klien API',
            href: apiClientsIndex(),
        },
    ],
};
