import { Head } from '@inertiajs/react';
import { useState } from 'react';
import UserController from '@/actions/App/Http/Controllers/Keuangan/UserController';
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
import { IsianPilih, IsianTeks } from '@/components/isian';
import { TableRow } from '@/components/ui/table';
import { dashboard } from '@/routes';
import { index as usersIndex } from '@/routes/keuangan/users';

const PERAN = {
    admin: ['Admin Sistem', 'Mengatur semua data dan pengaturan sistem.'],
    pimpinan_yayasan: [
        'Pimpinan Yayasan',
        'Menyetujui RAB dan melihat laporan seluruh unit.',
    ],
    bendahara_yayasan: [
        'Bendahara Yayasan',
        'Mencatat transaksi dan melihat laporan seluruh unit.',
    ],
    bendahara_unit: [
        'Bendahara Unit',
        'Menyusun RAB dan mencatat transaksi untuk satu unit.',
    ],
};

export default function UsersIndex({ users, units, roles, karyawans }) {
    return (
        <div className="flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6">
            <Head title="Pengguna" />

            <Heading title="Pengguna" />

            <BarisTambah>
                <FormTambah
                    judul="Tambah pengguna"
                    tombol="Simpan pengguna"
                    form={UserController.store.form()}
                >
                    {({ errors }) => (
                        <>
                            <IsianTeks
                                label="Email"
                                name="email"
                                type="email"
                                list="daftar_karyawan"
                                error={errors.email}
                            />
                            <datalist id="daftar_karyawan">
                                {karyawans.map((k) => (
                                    <option key={k.email} value={k.email}>
                                        {k.nama_pegawai}
                                    </option>
                                ))}
                            </datalist>
                            <IsianTeks
                                label="Nama"
                                name="name"
                                opsional={karyawans.length > 0}
                                error={errors.name}
                            />
                            <IsianTeks
                                label="Kata sandi"
                                name="password"
                                type="password"
                                autoComplete="new-password"
                                minLength={8}
                                bantuan="Paling sedikit 8 karakter."
                                error={errors.password}
                            />
                            <PeranUnit
                                errors={errors}
                                roles={roles}
                                units={units}
                            />
                        </>
                    )}
                </FormTambah>
            </BarisTambah>

            <Tabel
                kolom={['Pengguna', 'Peran', 'Aksi']}
                kosong="Belum ada pengguna."
            >
                {users.map((u) => (
                    <TableRow key={u.id}>
                        <Sel label="Pengguna" rincian={[u.email]}>
                            {u.name}
                        </Sel>
                        <Sel label="Peran" rincian={[u.unit?.nama]}>
                            {PERAN[u.role]?.[0] ?? u.role}
                        </Sel>
                        <SelAksi>
                            <FormDialog
                                tombol="Ubah"
                                judul={`Ubah ${u.name}`}
                                form={UserController.update.form(u.id)}
                            >
                                {({ errors }) => (
                                    <>
                                        <IsianTeks
                                            label="Nama"
                                            name="name"
                                            defaultValue={u.name}
                                            error={errors.name}
                                        />
                                        <IsianTeks
                                            label="Email"
                                            name="email"
                                            type="email"
                                            defaultValue={u.email}
                                            error={errors.email}
                                        />
                                        <PeranUnit
                                            errors={errors}
                                            roles={roles}
                                            units={units}
                                            awal={u}
                                        />
                                    </>
                                )}
                            </FormDialog>
                            <HapusDialog
                                form={UserController.destroy.form(u.id)}
                                pesan={`Hapus pengguna ${u.name}?`}
                            />
                        </SelAksi>
                    </TableRow>
                ))}
            </Tabel>
        </div>
    );
}

/** Unit hanya ditanyakan untuk Bendahara Unit. */
function PeranUnit({ errors, roles, units, awal }) {
    const [peran, setPeran] = useState(awal?.role ?? 'bendahara_unit');

    return (
        <>
            <IsianPilih
                label="Peran"
                name="role"
                value={peran}
                onChange={(e) => setPeran(e.target.value)}
                items={roles.map((r) => [r, PERAN[r]?.[0] ?? r])}
                bantuan={PERAN[peran]?.[1]}
                error={errors.role}
            />
            {peran === 'bendahara_unit' ? (
                <IsianPilih
                    label="Unit"
                    name="unit_id"
                    kosong="Pilih unit"
                    items={units.map((u) => [u.id, u.nama])}
                    defaultValue={awal?.unit?.id ?? ''}
                    error={errors.unit_id}
                />
            ) : (
                <input type="hidden" name="unit_id" value="" />
            )}
        </>
    );
}

UsersIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Pengguna', href: usersIndex() },
    ],
};
