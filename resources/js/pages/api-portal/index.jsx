import { Form, Head, Link } from '@inertiajs/react';
import { Check, Copy, LogOut } from 'lucide-react';
import ApiPortalController from '@/actions/App/Http/Controllers/ApiPortalController';
import AppLogoIcon from '@/components/app-logo-icon';
import {
    BarisTambah,
    FormDialog,
    FormTambah,
    HapusDialog,
    Sel,
    SelAksi,
    Status,
    Tabel,
} from '@/components/data-page';
import Heading from '@/components/heading';
import { IsianPilih, IsianTeks } from '@/components/isian';
import { Pesan } from '@/components/pesan';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TableCell, TableRow } from '@/components/ui/table';
import { useClipboard } from '@/hooks/use-clipboard';
import { useFlashApiToken } from '@/hooks/use-flash-api-token';
import { formatTanggal } from '@/lib/utils';
import { dashboard, home } from '@/routes';
import { api as apiDocs } from '@/routes/docs';

export default function ApiPortalIndex({ portalUser, ssoEnabled, clients }) {
    const [token, setToken] = useFlashApiToken();
    const [disalin, salin] = useClipboard();

    return (
        <div className="min-h-svh bg-background text-foreground">
            <Head title="Portal API" />

            <header className="border-b bg-card">
                <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-6">
                    <Link
                        href={home()}
                        className="flex min-h-10 items-center gap-3 font-semibold"
                    >
                        <span className="flex size-9 items-center justify-center rounded-lg bg-sidebar">
                            <AppLogoIcon className="size-7 fill-current text-sidebar-primary" />
                        </span>
                        Portal API
                    </Link>
                    <div className="flex flex-wrap items-center gap-2">
                        <Button asChild variant="outline">
                            <a href={apiDocs().url}>Dokumentasi</a>
                        </Button>
                        {portalUser?.user_id && (
                            <Button asChild variant="ghost">
                                <Link href={dashboard()}>Dashboard</Link>
                            </Button>
                        )}
                        {portalUser && !portalUser.user_id && (
                            <Form {...ApiPortalController.logout.form()}>
                                <Button type="submit" variant="ghost">
                                    <LogOut />
                                    Keluar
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
                            <CardTitle className="text-xl">
                                Masuk untuk membuat token
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            {ssoEnabled ? (
                                <Button asChild size="lg" className="w-full">
                                    <a href="/api-portal/login">
                                        Masuk dengan SSO Yayasan
                                    </a>
                                </Button>
                            ) : (
                                <Pesan nada="waspada">
                                    SSO Yayasan belum tersedia. Hubungi admin.
                                </Pesan>
                            )}
                        </CardContent>
                    </Card>
                ) : (
                    <>
                        <Heading title={`Halo, ${portalUser.name}`} />

                        {token && (
                            <Pesan>
                                <p className="font-semibold">
                                    Salin token ini sekarang. Token tidak bisa
                                    dilihat lagi setelah ditutup.
                                </p>
                                <code className="my-3 block rounded-md bg-background p-3 break-all">
                                    {token}
                                </code>
                                <div className="flex flex-wrap gap-2">
                                    <Button
                                        type="button"
                                        onClick={() => salin(token)}
                                    >
                                        {disalin === token ? (
                                            <Check />
                                        ) : (
                                            <Copy />
                                        )}
                                        {disalin === token
                                            ? 'Tersalin'
                                            : 'Salin token'}
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => setToken(null)}
                                    >
                                        Tutup
                                    </Button>
                                </div>
                            </Pesan>
                        )}

                        <BarisTambah>
                            <FormTambah
                                judul="Buat token baru"
                                keterangan="Token hanya untuk melihat data dan aktif setelah disetujui admin keuangan."
                                tombol="Buat token"
                                form={ApiPortalController.store.form()}
                            >
                                {({ errors }) => (
                                    <>
                                        <IsianTeks
                                            label="Nama sistem"
                                            name="nama"
                                            error={errors.nama}
                                        />
                                        <IsianTeks
                                            label="Keperluan"
                                            name="deskripsi"
                                            opsional
                                            error={errors.deskripsi}
                                        />
                                        <MasaBerlaku
                                            error={errors.masa_berlaku_hari}
                                        />
                                    </>
                                )}
                            </FormTambah>
                        </BarisTambah>

                        <Tabel
                            kolom={[
                                'Sistem',
                                'Status',
                                'Berlaku sampai',
                                'Aksi',
                            ]}
                            kosong="Anda belum punya token."
                        >
                            {clients.map((c) => (
                                <TableRow key={c.id} className="align-top">
                                    <Sel label="Sistem" rincian={[c.deskripsi]}>
                                        {c.nama}
                                    </Sel>
                                    <TableCell data-label="Status">
                                        {c.is_aktif ? (
                                            <Status nada="baik">Aktif</Status>
                                        ) : c.disetujui_at ? (
                                            <Status>Nonaktif</Status>
                                        ) : (
                                            <Status nada="proses">
                                                Menunggu persetujuan
                                            </Status>
                                        )}
                                    </TableCell>
                                    <TableCell data-label="Berlaku sampai">
                                        {formatTanggal(c.token_expires_at)}
                                    </TableCell>
                                    <SelAksi>
                                        {(c.is_aktif || c.disetujui_at) && (
                                            <Form
                                                {...ApiPortalController.toggleActive.form(
                                                    c.id,
                                                )}
                                            >
                                                <Button variant="outline">
                                                    {c.is_aktif
                                                        ? 'Nonaktifkan'
                                                        : 'Aktifkan'}
                                                </Button>
                                            </Form>
                                        )}
                                        <FormDialog
                                            tombol="Token baru"
                                            judul={`Buat token baru untuk ${c.nama}?`}
                                            keterangan="Token lama langsung tidak berlaku."
                                            form={ApiPortalController.regenerateToken.form(
                                                c.id,
                                            )}
                                            simpan="Ya, buat token baru"
                                        />
                                        <HapusDialog
                                            form={ApiPortalController.destroy.form(
                                                c.id,
                                            )}
                                            pesan={`Hapus ${c.nama}?`}
                                        />
                                    </SelAksi>
                                </TableRow>
                            ))}
                        </Tabel>
                    </>
                )}
            </main>
        </div>
    );
}

function MasaBerlaku({ error }) {
    return (
        <IsianPilih
            label="Token berlaku selama"
            name="masa_berlaku_hari"
            defaultValue="180"
            items={[
                [30, '30 hari'],
                [90, '90 hari'],
                [180, '6 bulan'],
                [365, '1 tahun'],
            ]}
            error={error}
        />
    );
}

ApiPortalIndex.layout = false;
