import { Form, Head, Link, usePage } from '@inertiajs/react';
import { RefreshCw } from 'lucide-react';
import UnitController from '@/actions/App/Http/Controllers/Keuangan/UnitController';
import {
    BarisTambah,
    FormDialog,
    FormTambah,
    HapusDialog,
    Sel,
    SelAksi,
    Tabel,
} from '@/components/data-page';
import Heading from '@/components/heading';
import { IsianTeks } from '@/components/isian';
import { Button } from '@/components/ui/button';
import { TableCell, TableRow } from '@/components/ui/table';
import { dashboard } from '@/routes';
import { perUnit } from '@/routes/keuangan/laporan';
import { index as unitsIndex } from '@/routes/keuangan/units';

export default function UnitsIndex({ units, mdmConfigured = false }) {
    const { auth } = usePage().props;
    const isAdmin = auth.user.role === 'admin';

    return (
        <div className="flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6">
            <Head title="Unit Sekolah" />

            <Heading
                title="Unit Sekolah"
                actions={
                    isAdmin &&
                    mdmConfigured && (
                        <Form {...UnitController.sync.form()}>
                            {({ processing }) => (
                                <Button variant="outline" disabled={processing}>
                                    <RefreshCw />
                                    {processing
                                        ? 'Mengambil data...'
                                        : 'Ambil dari Master Data'}
                                </Button>
                            )}
                        </Form>
                    )
                }
            />

            {isAdmin && (
                <BarisTambah>
                    <FormTambah
                        judul="Tambah unit"
                        tombol="Simpan unit"
                        form={UnitController.store.form()}
                    >
                        {({ errors }) => <IsianSekolah errors={errors} />}
                    </FormTambah>
                </BarisTambah>
            )}

            <Tabel
                kolom={['Unit', 'Jumlah siswa', 'Aksi']}
                kosong="Belum ada unit."
            >
                {units.map((u) => (
                    <TableRow key={u.id}>
                        <Sel
                            label="Unit"
                            rincian={[`${u.kode_unit}, jenjang ${u.jenjang}`]}
                        >
                            {u.nama}
                        </Sel>
                        <TableCell data-label="Jumlah siswa">
                            {u.jumlah_siswa}
                        </TableCell>
                        <SelAksi>
                            <Button variant="outline" asChild>
                                <Link href={perUnit(u.id)}>Lihat laporan</Link>
                            </Button>
                            {isAdmin && (
                                <>
                                    <FormDialog
                                        tombol="Ubah"
                                        judul={`Ubah ${u.nama}`}
                                        form={UnitController.update.form(u.id)}
                                    >
                                        {({ errors }) => (
                                            <IsianSekolah
                                                errors={errors}
                                                awal={u}
                                            />
                                        )}
                                    </FormDialog>
                                    <HapusDialog
                                        form={UnitController.destroy.form(u.id)}
                                        pesan={`Hapus unit ${u.nama}?`}
                                    />
                                </>
                            )}
                        </SelAksi>
                    </TableRow>
                ))}
            </Tabel>
        </div>
    );
}

function IsianSekolah({ errors, awal }) {
    return (
        <>
            <IsianTeks
                label="Kode unit"
                name="kode_unit"
                placeholder="Contoh: SD-01"
                defaultValue={awal?.kode_unit}
                error={errors.kode_unit}
            />
            <IsianTeks
                label="Nama sekolah"
                name="nama"
                placeholder="Contoh: SD Harapan Bangsa"
                defaultValue={awal?.nama}
                error={errors.nama}
            />
            <IsianTeks
                label="Jenjang"
                name="jenjang"
                placeholder="SD, SMP, atau SMA"
                defaultValue={awal?.jenjang}
                error={errors.jenjang}
            />
            <IsianTeks
                label="Jumlah siswa"
                name="jumlah_siswa"
                type="number"
                min={0}
                defaultValue={awal?.jumlah_siswa ?? 0}
                error={errors.jumlah_siswa}
            />
        </>
    );
}

UnitsIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Unit Sekolah', href: unitsIndex() },
    ],
};
