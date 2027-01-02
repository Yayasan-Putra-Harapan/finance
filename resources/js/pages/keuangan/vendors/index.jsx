import { Head } from '@inertiajs/react';
import VendorController from '@/actions/App/Http/Controllers/Keuangan/VendorController';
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
import { IsianTeks } from '@/components/isian';
import { TableCell, TableRow } from '@/components/ui/table';
import { dashboard } from '@/routes';
import { index as vendorsIndex } from '@/routes/keuangan/vendors';

export default function VendorsIndex({ vendors }) {
    return (
        <div className="flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6">
            <Head title="Vendor" />

            <Heading title="Vendor" />

            <BarisTambah>
                <FormTambah
                    judul="Tambah vendor"
                    tombol="Simpan vendor"
                    form={VendorController.store.form()}
                >
                    {({ errors }) => <IsianVendor errors={errors} />}
                </FormTambah>
            </BarisTambah>

            <Tabel
                kolom={['Vendor', 'Hutang', 'Aksi']}
                kosong="Belum ada vendor."
            >
                {vendors.map((v) => (
                    <TableRow key={v.id}>
                        <Sel label="Vendor" rincian={[v.kontak]}>
                            {v.nama}
                        </Sel>
                        <TableCell data-label="Hutang">
                            {v.status_hutang === 'lunas' ? (
                                <Status nada="baik">Tidak ada hutang</Status>
                            ) : (
                                <Status nada="proses">Belum lunas</Status>
                            )}
                        </TableCell>
                        <SelAksi>
                            <FormDialog
                                tombol="Ubah"
                                judul={`Ubah ${v.nama}`}
                                form={VendorController.update.form(v.id)}
                            >
                                {({ errors }) => (
                                    <IsianVendor errors={errors} awal={v} />
                                )}
                            </FormDialog>
                            <HapusDialog
                                form={VendorController.destroy.form(v.id)}
                                pesan={`Hapus vendor ${v.nama}?`}
                            />
                        </SelAksi>
                    </TableRow>
                ))}
            </Tabel>
        </div>
    );
}

function IsianVendor({ errors, awal }) {
    return (
        <>
            <IsianTeks
                label="Nama vendor"
                name="nama"
                placeholder="Contoh: CV Sumber Makmur"
                defaultValue={awal?.nama}
                error={errors.nama}
            />
            <IsianTeks
                label="Nomor telepon"
                name="kontak"
                opsional
                inputMode="tel"
                defaultValue={awal?.kontak ?? ''}
                error={errors.kontak}
            />
        </>
    );
}

VendorsIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Vendor', href: vendorsIndex() },
    ],
};
