import { Head } from '@inertiajs/react';
import { Banknote, Landmark } from 'lucide-react';
import KasBankAccountController from '@/actions/App/Http/Controllers/Keuangan/KasBankAccountController';
import {
    BarisTambah,
    FormDialog,
    FormTambah,
    HapusDialog,
    Ringkasan,
    Sel,
    SelAksi,
    Tabel,
} from '@/components/data-page';
import { bagian, Donat, KartuGrafik } from '@/components/grafik';
import Heading from '@/components/heading';
import {
    IsianPilih,
    IsianRupiah,
    IsianTeks,
    IsianUnit,
} from '@/components/isian';
import { TableRow } from '@/components/ui/table';
import { UnitFilter } from '@/components/unit-filter';
import { formatRupiah } from '@/lib/utils';
import { dashboard } from '@/routes';
import { index as kasBankIndex } from '@/routes/keuangan/kas-bank';

const jumlah = (rows) => rows.reduce((n, a) => n + Number(a.saldo), 0);

export default function KasBankIndex({ accounts, units, filterUnitId }) {
    return (
        <div className="flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6">
            <Head title="Kas & Bank" />

            <Heading
                title="Kas dan Bank"
                actions={<UnitFilter units={units} value={filterUnitId} />}
            />

            <Ringkasan
                items={[
                    {
                        label: 'Total saldo',
                        value: formatRupiah(jumlah(accounts)),
                        nada: 'saldo',
                        utama: true,
                    },
                    ...[
                        ['kas', 'Uang tunai', Banknote],
                        ['bank', 'Di bank', Landmark],
                    ].map(([jenis, label, ikon]) => {
                        const rows = accounts.filter((a) => a.jenis === jenis);

                        return {
                            label,
                            value: formatRupiah(jumlah(rows)),
                            nada: 'saldo',
                            ikon,
                        };
                    }),
                ]}
            />

            {accounts.length > 1 && (
                <KartuGrafik judul="Pembagian saldo">
                    <Donat
                        label="Total saldo"
                        data={bagian(
                            accounts.map((a) => ({
                                nama:
                                    units.length > 1
                                        ? `${a.nama}, ${a.unit.nama}`
                                        : a.nama,
                                nilai: Number(a.saldo),
                            })),
                            { saldo: true },
                        )}
                    />
                </KartuGrafik>
            )}

            <BarisTambah>
                <FormTambah
                    judul="Tambah kas atau rekening"
                    tombol="Simpan"
                    form={KasBankAccountController.store.form()}
                >
                    {({ errors }) => (
                        <>
                            <IsianUnit
                                units={units}
                                defaultValue={filterUnitId ?? ''}
                                error={errors.unit_id}
                            />
                            <IsianAkun errors={errors} />
                            <IsianRupiah
                                label="Saldo awal"
                                name="saldo"
                                defaultValue={0}
                                error={errors.saldo}
                            />
                        </>
                    )}
                </FormTambah>
            </BarisTambah>

            <Tabel
                kolom={['Kas atau rekening', 'Saldo', 'Aksi']}
                kosong="Belum ada kas atau rekening."
            >
                {accounts.map((a) => (
                    <TableRow key={a.id}>
                        <Sel
                            label="Nama"
                            rincian={[
                                a.jenis === 'kas'
                                    ? 'Uang tunai'
                                    : `Rekening ${a.nomor_rekening ?? 'bank'}`,
                                units.length > 1 && a.unit.nama,
                            ]}
                        >
                            {a.nama}
                        </Sel>
                        <Sel label="Saldo" className="tabular">
                            {formatRupiah(a.saldo)}
                        </Sel>
                        <SelAksi>
                            <FormDialog
                                tombol="Ubah"
                                judul={`Ubah ${a.nama}`}
                                keterangan="Saldo hanya berubah lewat transaksi."
                                form={KasBankAccountController.update.form(
                                    a.id,
                                )}
                            >
                                {({ errors }) => (
                                    <IsianAkun errors={errors} awal={a} />
                                )}
                            </FormDialog>
                            <HapusDialog
                                form={KasBankAccountController.destroy.form(
                                    a.id,
                                )}
                                pesan={`Hapus ${a.nama}?`}
                            />
                        </SelAksi>
                    </TableRow>
                ))}
            </Tabel>
        </div>
    );
}

function IsianAkun({ errors, awal }) {
    return (
        <>
            <IsianTeks
                label="Nama"
                name="nama"
                placeholder="Contoh: Bank BCA"
                defaultValue={awal?.nama}
                error={errors.nama}
            />
            <IsianPilih
                label="Jenis"
                name="jenis"
                defaultValue={awal?.jenis ?? 'kas'}
                items={[
                    ['kas', 'Uang tunai', Banknote],
                    ['bank', 'Rekening bank'],
                ]}
                error={errors.jenis}
            />
            <IsianTeks
                label="Nomor rekening"
                name="nomor_rekening"
                opsional
                defaultValue={awal?.nomor_rekening ?? ''}
                error={errors.nomor_rekening}
            />
        </>
    );
}

KasBankIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Kas & Bank', href: kasBankIndex() },
    ],
};
