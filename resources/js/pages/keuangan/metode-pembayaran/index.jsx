import { Head } from '@inertiajs/react';
import { useId } from 'react';
import MetodePembayaranController from '@/actions/App/Http/Controllers/Keuangan/MetodePembayaranController';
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
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { TableCell, TableRow } from '@/components/ui/table';
import { dashboard } from '@/routes';
import { index as metodeIndex } from '@/routes/keuangan/metode-pembayaran';

const TIPE = [
    ['manual', 'Manual'],
    ['payment_gateway', 'Payment gateway'],
];

export default function MetodePembayaranIndex({ metodePembayarans }) {
    return (
        <div className="flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6">
            <Head title="Metode Pembayaran" />

            <Heading title="Metode Pembayaran" />

            <BarisTambah>
                <FormTambah
                    judul="Tambah metode"
                    tombol="Simpan metode"
                    form={MetodePembayaranController.store.form()}
                >
                    {({ errors }) => <IsianMetode errors={errors} />}
                </FormTambah>
            </BarisTambah>

            <Tabel
                kolom={['Metode', 'Status', 'Aksi']}
                kosong="Belum ada metode pembayaran."
            >
                {metodePembayarans.map((m) => (
                    <TableRow key={m.id}>
                        <Sel
                            label="Metode"
                            rincian={[Object.fromEntries(TIPE)[m.tipe]]}
                        >
                            {m.nama}
                        </Sel>
                        <TableCell data-label="Status">
                            <Status nada={m.aktif ? 'baik' : 'netral'}>
                                {m.aktif ? 'Aktif' : 'Tidak aktif'}
                            </Status>
                        </TableCell>
                        <SelAksi>
                            <FormDialog
                                tombol="Ubah"
                                judul={`Ubah ${m.nama}`}
                                form={MetodePembayaranController.update.form(
                                    m.id,
                                )}
                            >
                                {({ errors }) => (
                                    <>
                                        <IsianMetode errors={errors} awal={m} />
                                        <CentangAktif awal={m.aktif} />
                                    </>
                                )}
                            </FormDialog>
                            <HapusDialog
                                form={MetodePembayaranController.destroy.form(
                                    m.id,
                                )}
                                pesan={`Hapus metode ${m.nama}?`}
                            />
                        </SelAksi>
                    </TableRow>
                ))}
            </Tabel>
        </div>
    );
}

function IsianMetode({ errors, awal }) {
    return (
        <>
            <IsianTeks
                label="Nama metode"
                name="nama"
                placeholder="Contoh: Transfer bank"
                defaultValue={awal?.nama}
                error={errors.nama}
            />
            <IsianPilih
                label="Tipe"
                name="tipe"
                defaultValue={awal?.tipe ?? 'manual'}
                items={TIPE}
                bantuan="Payment gateway baru berupa catatan, belum terhubung ke penyedia pembayaran."
                error={errors.tipe}
            />
        </>
    );
}

function CentangAktif({ awal }) {
    const id = useId();

    return (
        <div className="flex min-h-10 items-center gap-3">
            <Checkbox
                id={id}
                name="aktif"
                value="1"
                className="size-6"
                defaultChecked={awal}
            />
            <Label htmlFor={id}>Bisa dipilih saat mencatat transaksi</Label>
        </div>
    );
}

MetodePembayaranIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Metode Pembayaran', href: metodeIndex() },
    ],
};
