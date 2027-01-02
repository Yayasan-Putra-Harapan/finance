import { Head } from '@inertiajs/react';
import HutangVendorController from '@/actions/App/Http/Controllers/Keuangan/HutangVendorController';
import {
    BarisTambah,
    FormDialog,
    FormTambah,
    HapusDialog,
    Ringkasan,
    Sel,
    SelAksi,
    Status,
    Tabel,
} from '@/components/data-page';
import { FilterDaftar } from '@/components/filter-daftar';
import { BarisProporsi } from '@/components/grafik';
import Heading from '@/components/heading';
import {
    IsianPilih,
    IsianRupiah,
    IsianTeks,
    IsianUnit,
} from '@/components/isian';
import { Pagination } from '@/components/pagination';
import { TableCell, TableRow } from '@/components/ui/table';
import { formatRupiah, formatTanggal, hariIni } from '@/lib/utils';
import { dashboard } from '@/routes';
import { index as hutangIndex } from '@/routes/keuangan/hutang-vendor';

export default function HutangVendorIndex({
    hutangs: halaman,
    ringkasan,
    filter,
    units,
    vendors,
    kasBankAccounts,
    anggarans = [],
    filterUnitId,
}) {
    const hari = hariIni();

    return (
        <div className="flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6">
            <Head title="Hutang Vendor" />

            <Heading title="Hutang Vendor" />

            <BarisTambah>
                <FormTambah
                    judul="Catat hutang"
                    tombol="Simpan hutang"
                    form={HutangVendorController.store.form()}
                >
                    {({ errors }) => (
                        <>
                            <IsianUnit
                                units={units}
                                defaultValue={filterUnitId ?? ''}
                                error={errors.unit_id}
                            />
                            <IsianHutang errors={errors} vendors={vendors} />
                        </>
                    )}
                </FormTambah>
            </BarisTambah>

            <FilterDaftar
                units={units}
                unitId={filterUnitId}
                filter={filter}
                status={{
                    belum: 'Belum lunas',
                    lewat: 'Lewat jatuh tempo',
                    lunas: 'Lunas',
                }}
                contoh="Cari vendor, nomor invoice, atau barang"
            />

            <Ringkasan
                items={[
                    {
                        label: 'Belum lunas',
                        value: formatRupiah(ringkasan.belum.total),
                        keterangan: `${ringkasan.belum.jumlah} hutang`,
                        nada: 'waspada',
                    },
                    {
                        label: 'Lewat jatuh tempo',
                        value: formatRupiah(ringkasan.lewat.total),
                        keterangan: `${ringkasan.lewat.jumlah} hutang`,
                        nada: ringkasan.lewat.jumlah > 0 ? 'bahaya' : 'beres',
                    },
                    {
                        label: 'Sudah lunas',
                        value: formatRupiah(ringkasan.lunas.total),
                        keterangan: `${ringkasan.lunas.jumlah} hutang`,
                        nada: 'beres',
                    },
                ]}
            />

            <BarisProporsi
                items={[
                    {
                        nama: 'Lunas',
                        nilai: ringkasan.lunas.total,
                        warna: 'var(--viz-masuk)',
                    },
                    {
                        nama: 'Belum dibayar',
                        nilai: ringkasan.belum.total - ringkasan.lewat.total,
                        warna: 'var(--viz-waspada)',
                    },
                    {
                        nama: 'Lewat jatuh tempo',
                        nilai: ringkasan.lewat.total,
                        warna: 'var(--viz-bahaya)',
                    },
                ]}
            />

            <Tabel
                kolom={['Vendor', 'Jumlah', 'Status', 'Aksi']}
                kosong={
                    filter.cari || filter.status
                        ? 'Tidak ada hutang yang cocok dengan saringan.'
                        : 'Belum ada hutang vendor.'
                }
            >
                {halaman.data.map((h) => (
                    <TableRow key={h.id} className="align-top">
                        <Sel
                            label="Vendor"
                            rincian={[
                                h.deskripsi,
                                h.nomor_invoice && `Invoice ${h.nomor_invoice}`,
                                units.length > 1 && h.unit.nama,
                            ]}
                        >
                            {h.vendor.nama}
                        </Sel>
                        <Sel
                            label="Jumlah"
                            className="tabular"
                            rincian={[
                                `Paling lambat ${formatTanggal(h.jatuh_tempo)}`,
                            ]}
                        >
                            {formatRupiah(h.nominal)}
                        </Sel>
                        <TableCell data-label="Status">
                            {h.status === 'lunas' ? (
                                <Status nada="baik">
                                    Lunas {formatTanggal(h.tanggal_lunas)}
                                </Status>
                            ) : h.jatuh_tempo < hari ? (
                                <Status nada="buruk">Lewat jatuh tempo</Status>
                            ) : (
                                <Status nada="proses">Belum lunas</Status>
                            )}
                        </TableCell>
                        <SelAksi>
                            {h.status !== 'lunas' && (
                                <>
                                    <FormDialog
                                        tombol="Lunasi"
                                        variant="default"
                                        judul={`Lunasi hutang ke ${h.vendor.nama}`}
                                        keterangan={`Jumlahnya ${formatRupiah(h.nominal)}.`}
                                        form={HutangVendorController.lunas.form(
                                            h.id,
                                        )}
                                        simpan="Tandai lunas"
                                    >
                                        {({ errors }) => (
                                            <>
                                                <IsianPilih
                                                    label="Diambil dari kas atau bank"
                                                    name="kas_bank_account_id"
                                                    kosong="Pilih kas atau bank"
                                                    items={kasBankAccounts
                                                        .filter(
                                                            (a) =>
                                                                a.unit_id ===
                                                                h.unit_id,
                                                        )
                                                        .map((a) => [
                                                            a.id,
                                                            a.nama,
                                                        ])}
                                                    error={
                                                        errors.kas_bank_account_id
                                                    }
                                                />
                                                <IsianTeks
                                                    label="Tanggal pelunasan"
                                                    name="tanggal_lunas"
                                                    type="date"
                                                    defaultValue={hari}
                                                    error={errors.tanggal_lunas}
                                                />
                                                <IsianPilih
                                                    label="RAB yang dipakai"
                                                    name="anggaran_id"
                                                    opsional
                                                    kosong="Tanpa RAB"
                                                    items={anggarans
                                                        .filter(
                                                            (a) =>
                                                                a.unit_id ===
                                                                h.unit_id,
                                                        )
                                                        .map((a) => [
                                                            a.id,
                                                            a.kategori,
                                                        ])}
                                                    bantuan="Tanpa RAB, pembayaran ini tidak dihitung dalam peringatan anggaran."
                                                    error={errors.anggaran_id}
                                                />
                                            </>
                                        )}
                                    </FormDialog>
                                    <FormDialog
                                        tombol="Ubah"
                                        judul={`Ubah hutang ke ${h.vendor.nama}`}
                                        form={HutangVendorController.update.form(
                                            h.id,
                                        )}
                                    >
                                        {({ errors }) => (
                                            <IsianHutang
                                                errors={errors}
                                                vendors={vendors}
                                                awal={h}
                                            />
                                        )}
                                    </FormDialog>
                                    <HapusDialog
                                        form={HutangVendorController.destroy.form(
                                            h.id,
                                        )}
                                        pesan={`Hapus hutang ke ${h.vendor.nama}?`}
                                    />
                                </>
                            )}
                        </SelAksi>
                    </TableRow>
                ))}
            </Tabel>
            <Pagination links={halaman.links} />
        </div>
    );
}

function IsianHutang({ errors, vendors, awal }) {
    return (
        <>
            <IsianPilih
                label="Vendor"
                name="vendor_id"
                kosong="Pilih vendor"
                items={vendors.map((v) => [v.id, v.nama])}
                defaultValue={awal?.vendor.id ?? ''}
                error={errors.vendor_id}
            />
            <IsianTeks
                label="Untuk apa"
                name="deskripsi"
                placeholder="Contoh: seragam olahraga"
                defaultValue={awal?.deskripsi}
                error={errors.deskripsi}
            />
            <IsianRupiah
                label="Jumlah hutang"
                name="nominal"
                defaultValue={awal?.nominal}
                error={errors.nominal}
            />
            <IsianTeks
                label="Paling lambat dibayar"
                name="jatuh_tempo"
                type="date"
                defaultValue={awal?.jatuh_tempo}
                error={errors.jatuh_tempo}
            />
            <IsianTeks
                label="Nomor invoice"
                name="nomor_invoice"
                opsional
                defaultValue={awal?.nomor_invoice ?? ''}
                error={errors.nomor_invoice}
            />
        </>
    );
}

HutangVendorIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Hutang Vendor', href: hutangIndex() },
    ],
};
