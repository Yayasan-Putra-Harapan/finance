import { Head, Link } from '@inertiajs/react';
import { History } from 'lucide-react';
import { useState } from 'react';
import TransaksiController from '@/actions/App/Http/Controllers/Keuangan/TransaksiController';
import {
    BarisTambah,
    FormTambah,
    HapusDialog,
    Ringkasan,
    Sel,
    SelAksi,
    Tabel,
} from '@/components/data-page';
import {
    LipatSaringan,
    saring,
    TombolPilihan,
} from '@/components/filter-daftar';
import Heading from '@/components/heading';
import {
    Isian,
    IsianPilih,
    IsianRupiah,
    IsianTeks,
    IsianUnit,
} from '@/components/isian';
import { Pagination } from '@/components/pagination';
import { RabKategori } from '@/components/rab-kategori';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { TableCell, TableRow } from '@/components/ui/table';
import { cn, formatRupiah, formatTanggal, hariIni } from '@/lib/utils';
import { dashboard } from '@/routes';
import {
    cetak as transaksiCetak,
    edit as transaksiEdit,
    index as transaksiIndex,
    riwayat as transaksiRiwayat,
} from '@/routes/keuangan/transaksi';

const JENIS = [
    ['keluar', 'Pengeluaran'],
    ['masuk', 'Pemasukan'],
];

/** Supaya jelas angka ringkasan menjumlah tanggal yang mana. */
function rentang(dari, sampai) {
    if (dari && sampai) {
        return `${formatTanggal(dari)} sampai ${formatTanggal(sampai)}`;
    }

    if (dari) {
        return `sejak ${formatTanggal(dari)}`;
    }

    return sampai ? `sampai ${formatTanggal(sampai)}` : 'semua tanggal';
}

export default function TransaksiIndex({
    transaksis,
    units,
    vendors,
    kasBankAccounts,
    metodePembayarans,
    anggarans,
    filterUnitId,
    filterJenis,
    filterKategori,
    filterTanpaRab,
    filterDari,
    filterSampai,
    kategoriOptions,
    ringkasan,
}) {
    const awal = {
        unit_id:
            filterUnitId ??
            (units.length === 1 ? units[0].id : undefined) ??
            '',
        jenis: 'keluar',
        tanggal: hariIni(),
    };
    const [isi, setIsi] = useState(awal);
    const ubah = (kolom) => (e) => setIsi({ ...isi, [kolom]: e.target.value });

    return (
        <div className="flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6">
            <Head title="Transaksi" />

            <Heading
                title="Transaksi"
                actions={
                    <Button variant="outline" asChild>
                        <Link href={transaksiRiwayat().url}>
                            <History />
                            Riwayat perubahan
                        </Link>
                    </Button>
                }
            />

            <BarisTambah>
                <FormTambah
                    judul="Catat transaksi"
                    tombol="Simpan transaksi"
                    form={TransaksiController.store.form()}
                    onBerhasil={() =>
                        setIsi((lama) => ({ ...awal, jenis: lama.jenis }))
                    }
                >
                    {({ errors }) => (
                        <>
                            <div className="col-span-full">
                                <input
                                    type="hidden"
                                    name="jenis"
                                    value={isi.jenis}
                                />
                                <TombolPilihan
                                    label="Jenis transaksi"
                                    value={isi.jenis}
                                    items={JENIS}
                                    onChange={(jenis) =>
                                        setIsi({ ...isi, jenis })
                                    }
                                />
                            </div>
                            <IsianUnit
                                units={units}
                                value={isi.unit_id}
                                onChange={ubah('unit_id')}
                                error={errors.unit_id}
                            />
                            <IsianTeks
                                label="Tanggal"
                                name="tanggal"
                                type="date"
                                value={isi.tanggal}
                                onChange={ubah('tanggal')}
                                error={errors.tanggal}
                            />
                            <IsianRupiah
                                label="Jumlah uang"
                                name="nominal"
                                error={errors.nominal}
                            />
                            <RabKategori
                                anggarans={anggarans}
                                kategoriOptions={kategoriOptions}
                                unitId={isi.unit_id}
                                jenis={isi.jenis}
                                tanggal={isi.tanggal}
                                errors={errors}
                            />
                            <IsianPilih
                                label={
                                    isi.jenis === 'masuk'
                                        ? 'Masuk ke kas atau bank'
                                        : 'Diambil dari kas atau bank'
                                }
                                name="kas_bank_account_id"
                                opsional
                                kosong="Tidak dicatat"
                                items={kasBankAccounts
                                    .filter(
                                        (a) =>
                                            String(a.unit_id) ===
                                            String(isi.unit_id),
                                    )
                                    .map((a) => [a.id, a.nama])}
                                error={errors.kas_bank_account_id}
                                bantuan="Pilih supaya saldonya ikut berubah."
                            />
                            <IsianPilih
                                label="Vendor"
                                name="vendor_id"
                                opsional
                                kosong="Tidak ada"
                                items={vendors.map((v) => [v.id, v.nama])}
                                error={errors.vendor_id}
                            />
                            <IsianPilih
                                label="Cara pembayaran"
                                name="metode_pembayaran_id"
                                opsional
                                kosong="Tidak dicatat"
                                items={metodePembayarans.map((m) => [
                                    m.id,
                                    m.nama,
                                ])}
                                error={errors.metode_pembayaran_id}
                            />
                            <IsianTeks
                                label="Keterangan"
                                name="keterangan"
                                opsional
                                placeholder="Contoh: pembelian kertas ujian"
                                error={errors.keterangan}
                            />
                        </>
                    )}
                </FormTambah>
            </BarisTambah>

            <Saringan
                key={`${filterDari}-${filterSampai}`}
                units={units}
                kategoriOptions={kategoriOptions}
                kini={{
                    unit_id: filterUnitId ?? '',
                    jenis: filterJenis ?? '',
                    kategori: filterKategori ?? '',
                    rab: filterTanpaRab ? 'tanpa' : '',
                    dari: filterDari ?? '',
                    sampai: filterSampai ?? '',
                }}
            />

            <section className="grid gap-3">
                <h2 className="text-lg font-semibold">
                    Ringkasan {rentang(filterDari, filterSampai)}
                </h2>
                <Ringkasan
                    items={[
                        {
                            label: 'Pemasukan',
                            value: formatRupiah(ringkasan.masuk),
                            nada: 'masuk',
                        },
                        {
                            label: 'Pengeluaran',
                            value: formatRupiah(ringkasan.keluar),
                            nada: 'keluar',
                        },
                        {
                            label: 'Selisih',
                            value: formatRupiah(
                                ringkasan.masuk - ringkasan.keluar,
                            ),
                            nada:
                                ringkasan.keluar > ringkasan.masuk
                                    ? 'bahaya'
                                    : 'saldo',
                        },
                    ]}
                />
            </section>

            <Tabel
                kolom={['Tanggal', 'Transaksi', 'Jumlah', 'Aksi']}
                kosong="Belum ada transaksi yang sesuai. Tekan Catat transaksi untuk menambah."
            >
                {transaksis.data.map((t) => (
                    <TableRow key={t.id}>
                        <TableCell data-label="Tanggal">
                            {formatTanggal(t.tanggal)}
                        </TableCell>
                        <Sel
                            label="Transaksi"
                            utama
                            className="min-w-56"
                            rincian={[
                                t.keterangan,
                                [
                                    units.length > 1 && t.unit.nama,
                                    t.kas_bank_account?.nama,
                                ]
                                    .filter(Boolean)
                                    .join(', '),
                                t.jenis === 'keluar' &&
                                    !t.anggaran_id &&
                                    'Tanpa RAB',
                            ]}
                        >
                            {t.kategori}
                        </Sel>
                        <Sel
                            label="Jumlah"
                            className={cn(
                                'tabular',
                                t.jenis === 'masuk'
                                    ? 'text-green-800 dark:text-green-300'
                                    : 'text-violet-800 dark:text-violet-300',
                            )}
                            rincian={[
                                t.jenis === 'masuk'
                                    ? 'Uang masuk'
                                    : 'Uang keluar',
                            ]}
                        >
                            <span className="whitespace-nowrap">
                                {formatRupiah(t.nominal)}
                            </span>
                        </Sel>
                        <SelAksi>
                            {t.dapat_diubah && (
                                <Button variant="outline" asChild>
                                    <Link href={transaksiEdit(t.id).url}>
                                        Ubah
                                    </Link>
                                </Button>
                            )}
                            <Button variant="outline" asChild>
                                <a
                                    href={transaksiCetak(t.id).url}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    Cetak
                                </a>
                            </Button>
                            <HapusDialog
                                form={TransaksiController.destroy.form(t.id)}
                                pesan={`Hapus transaksi ${t.kategori} ${formatRupiah(t.nominal)}?`}
                            />
                        </SelAksi>
                    </TableRow>
                ))}
            </Tabel>
            <Pagination links={transaksis.links} />
        </div>
    );
}

/** Pilihan langsung berlaku begitu diganti; tanggal berlaku setelah Terapkan ditekan. */
function Saringan({ units, kategoriOptions, kini }) {
    const [dari, setDari] = useState(kini.dari);
    const [sampai, setSampai] = useState(kini.sampai);
    const ganti = (kolom) => (e) =>
        saring({ ...kini, [kolom]: e.target?.value ?? e });
    const aktif =
        kini.jenis ||
        kini.kategori ||
        kini.rab ||
        kini.dari ||
        kini.sampai ||
        (kini.unit_id && units.length > 1);

    return (
        <section aria-label="Saring transaksi" className="grid gap-3">
            <div className="flex flex-wrap items-center gap-2">
                <TombolPilihan
                    label="Jenis"
                    value={kini.jenis}
                    items={[
                        ['', 'Semua'],
                        ['masuk', 'Pemasukan'],
                        ['keluar', 'Pengeluaran'],
                    ]}
                    onChange={(jenis) => saring({ ...kini, jenis })}
                />
            </div>
            <LipatSaringan
                jumlah={
                    [
                        kini.kategori,
                        kini.rab,
                        kini.dari || kini.sampai,
                        kini.unit_id && units.length > 1,
                    ].filter(Boolean).length
                }
            >
                <form
                    className="grid grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] items-end gap-3 sm:flex sm:flex-wrap max-sm:[&>:first-child:nth-last-child(6)]:col-span-full"
                    onSubmit={(e) => {
                        e.preventDefault();
                        saring({ ...kini, dari, sampai });
                    }}
                >
                    {units.length > 1 && (
                        <Isian label="Unit">
                            {(id) => (
                                <NativeSelect
                                    id={id}
                                    value={kini.unit_id}
                                    onChange={ganti('unit_id')}
                                >
                                    <option value="">Semua unit</option>
                                    {units.map((u) => (
                                        <option key={u.id} value={u.id}>
                                            {u.nama}
                                        </option>
                                    ))}
                                </NativeSelect>
                            )}
                        </Isian>
                    )}
                    <Isian label="Kategori">
                        {(id) => (
                            <NativeSelect
                                id={id}
                                value={kini.kategori}
                                onChange={ganti('kategori')}
                            >
                                <option value="">Semua kategori</option>
                                {kategoriOptions.map((k) => (
                                    <option key={k}>{k}</option>
                                ))}
                            </NativeSelect>
                        )}
                    </Isian>
                    <Isian label="RAB">
                        {(id) => (
                            <NativeSelect
                                id={id}
                                value={kini.rab}
                                onChange={ganti('rab')}
                            >
                                <option value="">Semua</option>
                                <option value="tanpa">Tanpa RAB</option>
                            </NativeSelect>
                        )}
                    </Isian>
                    <Isian label="Dari tanggal">
                        {(id) => (
                            <Input
                                id={id}
                                type="date"
                                value={dari}
                                onChange={(e) => setDari(e.target.value)}
                            />
                        )}
                    </Isian>
                    <Isian label="Sampai tanggal">
                        {(id) => (
                            <Input
                                id={id}
                                type="date"
                                value={sampai}
                                onChange={(e) => setSampai(e.target.value)}
                            />
                        )}
                    </Isian>
                    <Button variant="outline" className="max-sm:col-span-full">
                        Terapkan tanggal
                    </Button>
                </form>
            </LipatSaringan>
            {aktif && (
                <Button
                    type="button"
                    variant="ghost"
                    className="sm:w-fit"
                    onClick={() => saring({})}
                >
                    Hapus saringan
                </Button>
            )}
        </section>
    );
}

TransaksiIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Transaksi', href: transaksiIndex() },
    ],
};
