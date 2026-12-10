import { Form, Head, Link, router } from '@inertiajs/react';
import { Copy, KeyRound, LogOut, RefreshCw, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import ApiPortalController from '@/actions/App/Http/Controllers/ApiPortalController';
import AppLogoIcon from '@/components/app-logo-icon';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { formatTanggal } from '@/lib/utils';
import { home } from '@/routes';
import { api as apiDocs } from '@/routes/docs';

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

export default function ApiPortalIndex({
    portalUser,
    ssoEnabled,
    clients,
    abilityOptions,
}) {
    const [apiToken, setApiToken] = useFlashApiToken();
    const [disalin, setDisalin] = useState(false);

    const salinToken = () => {
        if (!apiToken) {
            return;
        }
        navigator.clipboard?.writeText(apiToken);
        setDisalin(true);
        setTimeout(() => setDisalin(false), 2000);
    };

    return (
        <div className="min-h-screen bg-background text-foreground">
            <Head title="Portal API Developer" />

            <header className="border-b bg-card">
                <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-3 md:px-6">
                    <Link
                        href={home()}
                        className="flex items-center gap-2.5 font-semibold"
                    >
                        <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                            <AppLogoIcon className="size-5 fill-current" />
                        </div>
                        <span>Portal API Developer</span>
                    </Link>
                    <div className="flex flex-wrap items-center gap-3">
                        <Button asChild variant="outline" size="sm">
                            <a href={apiDocs().url}>Dokumentasi API</a>
                        </Button>
                        {portalUser && (
                            <Form {...ApiPortalController.logout.form()}>
                                <Button type="submit" variant="ghost" size="sm">
                                    <LogOut className="mr-1.5 size-4" />
                                    Keluar ({portalUser.name})
                                </Button>
                            </Form>
                        )}
                    </div>
                </div>
            </header>

            <main className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8 md:px-6">
                {!portalUser ? (
                    <Card className="mx-auto w-full max-w-md">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <KeyRound className="size-5 text-primary" />
                                Masuk untuk Membuat API Key
                            </CardTitle>
                            <CardDescription>
                                Developer atau PIC sistem lain dalam ekosistem
                                Yayasan dapat membuat dan mengelola API token
                                baca-saja tanpa perlu masuk ke dashboard
                                keuangan.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="grid gap-4">
                            {ssoEnabled ? (
                                <Button asChild className="h-11 w-full">
                                    <a href="/api-portal/login">
                                        Masuk dengan SSO Yayasan
                                    </a>
                                </Button>
                            ) : (
                                <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
                                    SSO Yayasan belum dikonfigurasi pada server
                                    ini. Hubungi administrator sistem.
                                </p>
                            )}
                            <p className="text-xs text-muted-foreground">
                                Token yang dibuat tetap tunduk pada pembatasan
                                ability baca-saja dan dapat diawasi oleh admin
                                keuangan.
                            </p>
                        </CardContent>
                    </Card>
                ) : (
                    <>
                        {apiToken && (
                            <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-4 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className="text-sm font-semibold">
                                        Token API berhasil dibuat — salin
                                        sekarang (hanya ditampilkan sekali):
                                    </p>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        onClick={() => setApiToken(null)}
                                    >
                                        Tutup
                                    </Button>
                                </div>
                                <div className="mt-2 flex flex-wrap items-center gap-2">
                                    <code className="flex-1 rounded bg-background px-3 py-2 font-mono text-xs break-all text-foreground">
                                        {apiToken}
                                    </code>
                                    <Button
                                        type="button"
                                        size="sm"
                                        onClick={salinToken}
                                    >
                                        <Copy className="mr-1.5 size-4" />
                                        {disalin ? 'Tersalin' : 'Salin'}
                                    </Button>
                                </div>
                            </div>
                        )}

                        <Card>
                            <CardHeader>
                                <CardTitle>
                                    Buat Klien API & Terbitkan Token
                                </CardTitle>
                                <CardDescription>
                                    Masuk sebagai {portalUser.name}
                                    {portalUser.email
                                        ? ` (${portalUser.email})`
                                        : ''}
                                    . Pilih hanya hak akses (ability) yang
                                    dibutuhkan sistem Anda.
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <Form
                                    {...ApiPortalController.store.form()}
                                    resetOnSuccess
                                    className="grid gap-4"
                                >
                                    {({ processing, errors }) => (
                                        <>
                                            <div className="grid gap-4 sm:grid-cols-2">
                                                <div className="grid gap-1.5">
                                                    <Label htmlFor="nama">
                                                        Nama Sistem
                                                    </Label>
                                                    <Input
                                                        id="nama"
                                                        name="nama"
                                                        placeholder="mis. BI Executive Dashboard"
                                                        required
                                                    />
                                                    <InputError
                                                        message={errors.nama}
                                                    />
                                                </div>
                                                <div className="grid gap-1.5">
                                                    <Label htmlFor="masa_berlaku_hari">
                                                        Masa Berlaku Token
                                                    </Label>
                                                    <NativeSelect
                                                        id="masa_berlaku_hari"
                                                        name="masa_berlaku_hari"
                                                        defaultValue="180"
                                                    >
                                                        <option value="30">
                                                            30 hari
                                                        </option>
                                                        <option value="90">
                                                            90 hari
                                                        </option>
                                                        <option value="180">
                                                            6 bulan (180 hari)
                                                        </option>
                                                        <option value="365">
                                                            1 tahun (365 hari)
                                                        </option>
                                                    </NativeSelect>
                                                </div>
                                            </div>

                                            <div className="grid gap-4 sm:grid-cols-2">
                                                <div className="grid gap-1.5">
                                                    <Label htmlFor="deskripsi">
                                                        Deskripsi / Keperluan
                                                    </Label>
                                                    <Input
                                                        id="deskripsi"
                                                        name="deskripsi"
                                                        placeholder="Integrasi data piutang & arus kas"
                                                    />
                                                </div>
                                                <div className="grid gap-1.5">
                                                    <Label htmlFor="ip_diizinkan">
                                                        IP Diizinkan (opsional)
                                                    </Label>
                                                    <Input
                                                        id="ip_diizinkan"
                                                        name="ip_diizinkan"
                                                        placeholder="Kosongkan untuk semua IP, atau pisah koma"
                                                    />
                                                    <InputError
                                                        message={
                                                            errors.ip_diizinkan
                                                        }
                                                    />
                                                </div>
                                            </div>

                                            <div className="grid gap-2">
                                                <span className="text-sm font-medium">
                                                    Akses Data (Ability)
                                                </span>
                                                <div className="grid gap-2 sm:grid-cols-2">
                                                    {abilityOptions.map(
                                                        (ability) => (
                                                            <Label
                                                                key={
                                                                    ability.value
                                                                }
                                                                className="flex items-center gap-2 text-sm font-normal"
                                                            >
                                                                <Checkbox
                                                                    name="abilities[]"
                                                                    value={
                                                                        ability.value
                                                                    }
                                                                />
                                                                <span>
                                                                    {
                                                                        ability.label
                                                                    }
                                                                </span>
                                                            </Label>
                                                        ),
                                                    )}
                                                </div>
                                                <InputError
                                                    message={errors.abilities}
                                                />
                                            </div>

                                            <div>
                                                <Button disabled={processing}>
                                                    {processing
                                                        ? 'Menerbitkan...'
                                                        : 'Buat Klien & Terbitkan Token'}
                                                </Button>
                                            </div>
                                        </>
                                    )}
                                </Form>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle>Klien API Saya</CardTitle>
                                <CardDescription>
                                    Hanya menampilkan klien API yang Anda buat.
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="overflow-x-auto rounded-lg border">
                                    <Table className="tabel-kartu w-full text-sm">
                                        <TableHeader className="bg-muted/50 text-left">
                                            <TableRow>
                                                <TableHead className="p-3 font-medium">
                                                    Sistem
                                                </TableHead>
                                                <TableHead className="p-3 font-medium">
                                                    Ability
                                                </TableHead>
                                                <TableHead className="p-3 font-medium">
                                                    Berlaku s.d.
                                                </TableHead>
                                                <TableHead className="p-3 font-medium">
                                                    Status
                                                </TableHead>
                                                <TableHead className="p-3 text-right font-medium">
                                                    Aksi
                                                </TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {clients.map((c) => (
                                                <TableRow
                                                    key={c.id}
                                                    className="border-t"
                                                >
                                                    <TableCell
                                                        data-label="Sistem"
                                                        className="p-3 font-medium"
                                                    >
                                                        <div>{c.nama}</div>
                                                        {c.deskripsi && (
                                                            <div className="text-xs text-muted-foreground">
                                                                {c.deskripsi}
                                                            </div>
                                                        )}
                                                    </TableCell>
                                                    <TableCell
                                                        data-label="Ability"
                                                        className="p-3"
                                                    >
                                                        <div className="flex flex-wrap gap-1">
                                                            {(
                                                                c.abilities ??
                                                                []
                                                            ).map((ab) => (
                                                                <Badge
                                                                    key={ab}
                                                                    variant="secondary"
                                                                >
                                                                    {ab}
                                                                </Badge>
                                                            ))}
                                                        </div>
                                                    </TableCell>
                                                    <TableCell
                                                        data-label="Berlaku s.d."
                                                        className="p-3"
                                                    >
                                                        {c.token_expires_at
                                                            ? formatTanggal(
                                                                  c.token_expires_at,
                                                              )
                                                            : '—'}
                                                    </TableCell>
                                                    <TableCell
                                                        data-label="Status"
                                                        className="p-3"
                                                    >
                                                        <Badge
                                                            variant={
                                                                c.is_aktif
                                                                    ? 'default'
                                                                    : 'secondary'
                                                            }
                                                        >
                                                            {c.is_aktif
                                                                ? 'Aktif'
                                                                : 'Nonaktif'}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell
                                                        data-label="Aksi"
                                                        className="p-3"
                                                    >
                                                        <div className="flex flex-wrap justify-end gap-2">
                                                            <Form
                                                                {...ApiPortalController.regenerateToken.form(
                                                                    c.id,
                                                                )}
                                                            >
                                                                <Button
                                                                    size="sm"
                                                                    variant="outline"
                                                                    type="submit"
                                                                >
                                                                    <RefreshCw className="mr-1 size-3.5" />
                                                                    Terbitkan
                                                                    Ulang
                                                                </Button>
                                                            </Form>
                                                            <Form
                                                                {...ApiPortalController.toggleActive.form(
                                                                    c.id,
                                                                )}
                                                            >
                                                                <Button
                                                                    size="sm"
                                                                    variant="outline"
                                                                    type="submit"
                                                                >
                                                                    {c.is_aktif
                                                                        ? 'Nonaktifkan'
                                                                        : 'Aktifkan'}
                                                                </Button>
                                                            </Form>
                                                            <Form
                                                                {...ApiPortalController.destroy.form(
                                                                    c.id,
                                                                )}
                                                            >
                                                                <Button
                                                                    size="sm"
                                                                    variant="ghost"
                                                                    className="text-destructive hover:bg-destructive hover:text-destructive-foreground"
                                                                    type="submit"
                                                                >
                                                                    <Trash2 className="size-4" />
                                                                </Button>
                                                            </Form>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                            {clients.length === 0 && (
                                                <TableRow>
                                                    <TableCell
                                                        colSpan={5}
                                                        className="p-4 text-center text-muted-foreground"
                                                    >
                                                        Belum ada klien API yang
                                                        Anda buat.
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
                                </div>
                            </CardContent>
                        </Card>
                    </>
                )}
            </main>
        </div>
    );
}
ApiPortalIndex.layout = false;
