import { Form, Head, router } from '@inertiajs/react';
import { Check, Copy } from 'lucide-react';
import ApiClientController from '@/actions/App/Http/Controllers/Keuangan/ApiClientController';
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
import { TombolPilihan } from '@/components/filter-daftar';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { IsianPilih, IsianTeks } from '@/components/isian';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TableCell, TableRow } from '@/components/ui/table';
import { useClipboard } from '@/hooks/use-clipboard';
import { useFlashApiToken } from '@/hooks/use-flash-api-token';
import { formatTanggal } from '@/lib/utils';
import { dashboard } from '@/routes';
import { index as apiClientsIndex } from '@/routes/keuangan/api-clients';

const waktu = (v) =>
    new Date(v).toLocaleString('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
    });

export default function ApiClientsIndex({
    clients,
    abilityOptions,
    logs = [],
    filterAksi = 'semua',
}) {
    const [token, setToken] = useFlashApiToken();

    return (
        <div className="flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6">
            <Head title="Klien API" />
            <Heading title="Klien API" />

            <TokenBaru token={token} tutup={() => setToken(null)} />

            <BarisTambah>
                <FormTambah
                    judul="Tambah klien API"
                    tombol="Simpan dan buat token"
                    form={ApiClientController.store.form()}
                >
                    {({ errors }) => (
                        <>
                            <IsianKlien errors={errors} />
                            <MasaBerlaku error={errors.masa_berlaku_hari} />
                            <Izin
                                pilihan={abilityOptions}
                                error={errors.abilities}
                            />
                        </>
                    )}
                </FormTambah>
            </BarisTambah>

            <Tabel
                kolom={['Klien', 'Izin', 'Status', 'Aksi']}
                kosong="Belum ada klien API."
            >
                {clients.map((c) => (
                    <TableRow key={c.id} className="align-top">
                        <Sel
                            label="Klien"
                            rincian={[
                                c.deskripsi,
                                c.pic_nama &&
                                    `Penanggung jawab: ${c.pic_nama}${c.pic_kontak ? ` (${c.pic_kontak})` : ''}`,
                                c.ip_diizinkan && `IP: ${c.ip_diizinkan}`,
                                c.last_used_at
                                    ? `Terakhir dipakai ${waktu(c.last_used_at)}`
                                    : 'Belum pernah dipakai',
                            ]}
                        >
                            {c.nama}
                        </Sel>
                        <TableCell
                            data-label="Izin"
                            className="whitespace-normal"
                        >
                            <DaftarIzin
                                izin={c.abilities ?? []}
                                pilihan={abilityOptions}
                            />
                        </TableCell>
                        <TableCell data-label="Status">
                            <div className="flex flex-col items-start gap-1.5">
                                <StatusKlien klien={c} />
                                <MasaToken sampai={c.token_expires_at} />
                            </div>
                        </TableCell>
                        <SelAksi>
                            <Form
                                {...ApiClientController.toggleActive.form(c.id)}
                                options={{ preserveScroll: true }}
                            >
                                {({ processing }) => (
                                    <Button
                                        variant={
                                            c.is_aktif ? 'outline' : 'default'
                                        }
                                        disabled={processing}
                                    >
                                        {c.is_aktif
                                            ? 'Nonaktifkan'
                                            : c.sso_owner_sub
                                              ? 'Setujui'
                                              : 'Aktifkan'}
                                    </Button>
                                )}
                            </Form>
                            <FormDialog
                                tombol="Ubah"
                                judul={`Ubah ${c.nama}`}
                                form={ApiClientController.update.form(c.id)}
                            >
                                {({ errors }) => (
                                    <>
                                        <IsianKlien errors={errors} awal={c} />
                                        <Izin
                                            pilihan={abilityOptions}
                                            terpilih={c.abilities ?? []}
                                            error={errors.abilities}
                                        />
                                    </>
                                )}
                            </FormDialog>
                            <FormDialog
                                tombol="Token baru"
                                judul={`Buat token baru untuk ${c.nama}?`}
                                keterangan="Token lama langsung tidak berlaku."
                                form={ApiClientController.regenerateToken.form(
                                    c.id,
                                )}
                                simpan="Ya, buat token baru"
                            >
                                {({ errors }) => (
                                    <MasaBerlaku
                                        error={errors.masa_berlaku_hari}
                                    />
                                )}
                            </FormDialog>
                            <HapusDialog
                                form={ApiClientController.destroy.form(c.id)}
                                pesan={`Hapus klien ${c.nama}?`}
                            />
                        </SelAksi>
                    </TableRow>
                ))}
            </Tabel>

            <section className="grid gap-3">
                <h2 className="text-lg font-semibold">
                    100 aktivitas terakhir
                </h2>
                <TombolPilihan
                    label="Jenis aktivitas"
                    value={filterAksi}
                    items={[
                        ['semua', 'Semua'],
                        ['ambil_data', 'Mengambil data'],
                        ['ubah_data', 'Mengirim data'],
                    ]}
                    onChange={(aksi) =>
                        router.get(
                            apiClientsIndex().url,
                            aksi === 'semua' ? {} : { aksi },
                            { preserveScroll: true },
                        )
                    }
                />
                <Tabel
                    kolom={['Waktu', 'Klien', 'Aktivitas', 'Hasil']}
                    kosong="Belum ada aktivitas."
                >
                    {logs.map((l) => (
                        <TableRow key={l.id} className="align-top">
                            <TableCell data-label="Waktu">
                                {waktu(l.created_at)}
                            </TableCell>
                            <Sel
                                label="Klien"
                                rincian={[l.api_client?.pic_nama, l.ip_address]}
                            >
                                {l.api_client?.nama ?? 'Sudah dihapus'}
                            </Sel>
                            <Sel
                                label="Aktivitas"
                                rincian={[
                                    `${l.method} ${l.endpoint}`,
                                    l.ringkasan,
                                ]}
                            >
                                {l.aksi === 'ubah_data'
                                    ? 'Mengirim data'
                                    : 'Mengambil data'}
                            </Sel>
                            <TableCell data-label="Hasil">
                                <Status
                                    nada={
                                        l.status_code < 400 ? 'baik' : 'buruk'
                                    }
                                >
                                    {l.status_code < 400 ? 'Berhasil' : 'Gagal'}{' '}
                                    ({l.status_code})
                                </Status>
                            </TableCell>
                        </TableRow>
                    ))}
                </Tabel>
            </section>
        </div>
    );
}

function TokenBaru({ token, tutup }) {
    const [disalin, salin] = useClipboard();

    return (
        <Dialog open={!!token} onOpenChange={(open) => !open && tutup()}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Salin token ini sekarang</DialogTitle>
                    <DialogDescription>
                        Token tidak bisa dilihat lagi setelah ditutup.
                    </DialogDescription>
                </DialogHeader>
                <Input
                    readOnly
                    aria-label="Token"
                    value={token ?? ''}
                    className="font-mono"
                    onFocus={(e) => e.target.select()}
                />
                <DialogFooter>
                    <Button type="button" variant="outline" onClick={tutup}>
                        Tutup
                    </Button>
                    <Button type="button" onClick={() => salin(token)}>
                        {disalin === token ? <Check /> : <Copy />}
                        {disalin === token ? 'Tersalin' : 'Salin token'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

function IsianKlien({ errors, awal }) {
    return [
        ['nama', 'Nama sistem'],
        ['deskripsi', 'Keperluan'],
        ['pic_nama', 'Penanggung jawab'],
        ['pic_kontak', 'Kontak penanggung jawab'],
        ['ip_diizinkan', 'Alamat IP yang boleh masuk', 'Pisahkan dengan koma.'],
    ].map(([name, label, bantuan]) => (
        <IsianTeks
            key={name}
            name={name}
            label={label}
            bantuan={bantuan}
            opsional={name !== 'nama'}
            defaultValue={awal?.[name] ?? ''}
            error={errors[name]}
        />
    ));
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

function Izin({ pilihan, terpilih = [], error }) {
    return (
        <div className="col-span-full grid gap-4">
            {[
                ['read:', 'Boleh melihat'],
                ['write:', 'Boleh mengirim'],
            ].map(([awalan, judul]) => (
                <fieldset key={awalan}>
                    <legend className="mb-1 font-semibold">{judul}</legend>
                    <div className="grid gap-x-5 sm:grid-cols-2">
                        {pilihan
                            .filter((p) => p.value.startsWith(awalan))
                            .map((p) => (
                                <Label
                                    key={p.value}
                                    className="flex min-h-11 items-center gap-3 leading-snug font-normal"
                                >
                                    <Checkbox
                                        name="abilities[]"
                                        value={p.value}
                                        className="size-5"
                                        defaultChecked={terpilih.includes(
                                            p.value,
                                        )}
                                    />
                                    {p.label}
                                </Label>
                            ))}
                    </div>
                </fieldset>
            ))}
            <InputError message={error} />
        </div>
    );
}

function DaftarIzin({ izin, pilihan }) {
    if (izin.length === 0) {
        return 'Belum ada';
    }

    return (
        <details>
            <summary className="min-h-8 cursor-pointer font-medium text-primary">
                {izin.length} izin
            </summary>
            <ul className="mt-1 list-disc pl-5 text-left">
                {izin.map((v) => (
                    <li key={v}>
                        {pilihan.find((p) => p.value === v)?.label ?? v}
                    </li>
                ))}
            </ul>
        </details>
    );
}

function StatusKlien({ klien: c }) {
    if (c.is_aktif) {
        return <Status nada="baik">Aktif</Status>;
    }

    return c.sso_owner_sub && !c.disetujui_at ? (
        <Status nada="proses">Menunggu persetujuan</Status>
    ) : (
        <Status>Nonaktif</Status>
    );
}

function MasaToken({ sampai }) {
    if (!sampai) {
        return <Status nada="proses">Token tanpa batas waktu</Status>;
    }

    const hari = Math.ceil((new Date(sampai) - new Date()) / 86_400_000);

    if (hari < 0) {
        return <Status nada="buruk">Token habis masa berlaku</Status>;
    }

    return hari <= 30 ? (
        <Status nada="proses">Token habis {hari} hari lagi</Status>
    ) : (
        <span className="text-sm">Sampai {formatTanggal(sampai)}</span>
    );
}

ApiClientsIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Klien API', href: apiClientsIndex() },
    ],
};
