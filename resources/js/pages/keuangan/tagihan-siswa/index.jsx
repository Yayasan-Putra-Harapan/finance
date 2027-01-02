import { Head } from '@inertiajs/react';
import TagihanSiswaController from '@/actions/App/Http/Controllers/Keuangan/TagihanSiswaController';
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
import {
    formatPeriode,
    formatRupiah,
    formatTanggal,
    hariIni,
} from '@/lib/utils';
import { dashboard } from '@/routes';
import { index as tagihanIndex } from '@/routes/keuangan/tagihan-siswa';

const JENIS = {
    spp: 'SPP',
    uang_pangkal: 'Uang Pangkal',
    boarding_fee: 'Boarding Fee',
    kegiatan: 'Tagihan Kegiatan',
};

export default function TagihanSiswaIndex({
    tagihans: halaman,
    ringkasan,
    filter,
    jumlahSiswa,
    units,
    kasBankAccounts,
    metodePembayarans,
    filterUnitId,
    siswas,
}) {
    const hari = hariIni();

    return (
        <div className="flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6">
            <Head title="Tagihan Siswa" />

            <Heading title="Tagihan Siswa" />

            <BarisTambah>
                <FormTambah
                    judul="Buat tagihan satu unit"
                    keterangan="Siswa yang sudah ditagih untuk bulan itu dilewati."
                    tombol="Buat tagihan"
                    form={TagihanSiswaController.massal.form()}
                >
                    {({ errors }) => (
                        <>
                            <IsianUnit
                                units={units}
                                defaultValue={filterUnitId ?? ''}
                                items={units.map((u) => [
                                    u.id,
                                    `${u.nama} (${jumlahSiswa[u.id] ?? 0} siswa aktif)`,
                                ])}
                                error={errors.unit_id}
                            />
                            <IsianJenis error={errors.jenis_tagihan} />
                            <IsianTeks
                                label="Untuk bulan"
                                name="periode"
                                type="month"
                                placeholder="2026-10"
                                defaultValue={hari.slice(0, 7)}
                                error={errors.periode}
                            />
                            <IsianRupiah
                                label="Jumlah per siswa"
                                name="nominal"
                                error={errors.nominal}
                            />
                            <IsianTeks
                                label="Paling lambat dibayar"
                                name="jatuh_tempo"
                                type="date"
                                error={errors.jatuh_tempo}
                            />
                        </>
                    )}
                </FormTambah>
                <FormTambah
                    judul="Buat tagihan satu siswa"
                    tombol="Simpan tagihan"
                    utama={false}
                    form={TagihanSiswaController.store.form()}
                >
                    {({ errors }) => (
                        <>
                            <IsianUnit
                                units={units}
                                defaultValue={filterUnitId ?? ''}
                                error={errors.unit_id}
                            />
                            <IsianTeks
                                label="Kode siswa"
                                name="kode_siswa"
                                placeholder="Contoh: S-0001"
                                list="daftar_siswa"
                                error={errors.kode_siswa}
                            />
                            <datalist id="daftar_siswa">
                                {siswas.map((s) => (
                                    <option
                                        key={s.kode_siswa}
                                        value={s.kode_siswa}
                                    >
                                        {s.nama_siswa}
                                    </option>
                                ))}
                            </datalist>
                            <IsianTeks
                                label="Nama siswa"
                                name="nama_siswa"
                                opsional={siswas.length > 0}
                                error={errors.nama_siswa}
                            />
                            <IsianJenis error={errors.jenis_tagihan} />
                            <IsianTeks
                                label="Untuk bulan"
                                name="periode"
                                type="month"
                                placeholder="2026-10"
                                defaultValue={hari.slice(0, 7)}
                                error={errors.periode}
                            />
                            <IsianRupiah
                                label="Jumlah tagihan"
                                name="nominal"
                                error={errors.nominal}
                            />
                            <IsianTeks
                                label="Paling lambat dibayar"
                                name="jatuh_tempo"
                                type="date"
                                error={errors.jatuh_tempo}
                            />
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
                contoh="Cari nama atau kode siswa"
            />

            <Ringkasan
                items={[
                    {
                        label: 'Belum dibayar',
                        value: formatRupiah(ringkasan.piutang),
                        keterangan: `${ringkasan.jumlah_belum} tagihan`,
                        nada: 'waspada',
                    },
                    {
                        label: 'Lewat jatuh tempo',
                        value: formatRupiah(ringkasan.lewat),
                        keterangan: `${ringkasan.jumlah_lewat} tagihan`,
                        nada: ringkasan.jumlah_lewat > 0 ? 'bahaya' : 'beres',
                    },
                    {
                        label: 'Sudah dibayar',
                        value: formatRupiah(
                            ringkasan.ditagihkan - ringkasan.sisa,
                        ),
                        nada: 'beres',
                    },
                ]}
            />

            <BarisProporsi
                items={[
                    {
                        nama: 'Sudah dibayar',
                        nilai: ringkasan.ditagihkan - ringkasan.sisa,
                        warna: 'var(--viz-masuk)',
                    },
                    {
                        nama: 'Belum dibayar',
                        nilai: ringkasan.piutang - ringkasan.lewat,
                        warna: 'var(--viz-waspada)',
                    },
                    {
                        nama: 'Lewat jatuh tempo',
                        nilai: ringkasan.lewat,
                        warna: 'var(--viz-bahaya)',
                    },
                ]}
            />

            <Tabel
                kolom={['Siswa', 'Tagihan', 'Sisa', 'Status', 'Aksi']}
                kosong={
                    filter.cari || filter.status
                        ? 'Tidak ada tagihan yang cocok dengan saringan.'
                        : 'Belum ada tagihan siswa.'
                }
            >
                {halaman.data.map((t) => (
                    <TableRow key={t.id} className="align-top">
                        <Sel
                            label="Siswa"
                            rincian={[
                                t.kode_siswa,
                                units.length > 1 && t.unit.nama,
                            ]}
                        >
                            {t.nama_siswa}
                        </Sel>
                        <Sel
                            label="Tagihan"
                            rincian={[
                                formatPeriode(t.periode),
                                `Paling lambat ${formatTanggal(t.jatuh_tempo)}`,
                            ]}
                        >
                            {JENIS[t.jenis_tagihan] ?? t.jenis_tagihan}
                        </Sel>
                        <Sel
                            label="Sisa"
                            className="tabular"
                            rincian={[`dari ${formatRupiah(t.nominal)}`]}
                        >
                            {formatRupiah(t.sisa_tagihan)}
                        </Sel>
                        <TableCell data-label="Status">
                            {t.status === 'lunas' ? (
                                <Status nada="baik">Lunas</Status>
                            ) : t.jatuh_tempo < hari ? (
                                <Status nada="buruk">Lewat jatuh tempo</Status>
                            ) : (
                                <Status nada="proses">
                                    {t.status === 'sebagian'
                                        ? 'Dibayar sebagian'
                                        : 'Belum dibayar'}
                                </Status>
                            )}
                        </TableCell>
                        <SelAksi>
                            {t.status !== 'lunas' && (
                                <FormDialog
                                    tombol="Bayar"
                                    variant="default"
                                    judul="Catat pembayaran"
                                    keterangan={`${t.nama_siswa}, sisa tagihan ${formatRupiah(t.sisa_tagihan)}. Kurangi jumlahnya bila dibayar sebagian.`}
                                    form={TagihanSiswaController.bayar.form(
                                        t.id,
                                    )}
                                    simpan="Simpan pembayaran"
                                >
                                    {({ errors }) => (
                                        <>
                                            <IsianRupiah
                                                label="Jumlah dibayar"
                                                name="nominal"
                                                defaultValue={t.sisa_tagihan}
                                                error={errors.nominal}
                                            />
                                            <IsianPilih
                                                label="Masuk ke kas atau bank"
                                                name="kas_bank_account_id"
                                                kosong="Pilih kas atau bank"
                                                items={kasBankAccounts
                                                    .filter(
                                                        (a) =>
                                                            a.unit_id ===
                                                            t.unit_id,
                                                    )
                                                    .map((a) => [a.id, a.nama])}
                                                error={
                                                    errors.kas_bank_account_id
                                                }
                                            />
                                            <IsianPilih
                                                label="Cara pembayaran"
                                                name="metode_pembayaran_id"
                                                opsional
                                                kosong="Tidak dicatat"
                                                items={metodePembayarans.map(
                                                    (m) => [m.id, m.nama],
                                                )}
                                            />
                                            <IsianTeks
                                                label="Tanggal bayar"
                                                name="tanggal"
                                                type="date"
                                                defaultValue={hari}
                                                error={errors.tanggal}
                                            />
                                        </>
                                    )}
                                </FormDialog>
                            )}
                            <FormDialog
                                tombol="Ubah"
                                judul={`Ubah tagihan ${t.nama_siswa}`}
                                form={TagihanSiswaController.update.form(t.id)}
                            >
                                {({ errors }) => (
                                    <>
                                        <IsianTeks
                                            label="Kode siswa"
                                            name="kode_siswa"
                                            defaultValue={t.kode_siswa}
                                            error={errors.kode_siswa}
                                        />
                                        <IsianTeks
                                            label="Nama siswa"
                                            name="nama_siswa"
                                            defaultValue={t.nama_siswa}
                                            error={errors.nama_siswa}
                                        />
                                        <IsianJenis
                                            defaultValue={t.jenis_tagihan}
                                            error={errors.jenis_tagihan}
                                        />
                                        <IsianTeks
                                            label="Untuk bulan"
                                            name="periode"
                                            type="month"
                                            defaultValue={t.periode}
                                            error={errors.periode}
                                        />
                                        <IsianRupiah
                                            label="Jumlah tagihan"
                                            name="nominal"
                                            defaultValue={t.nominal}
                                            disabled={
                                                t.status !== 'belum_bayar'
                                            }
                                            bantuan={
                                                t.status !== 'belum_bayar'
                                                    ? 'Tidak bisa diubah karena sudah ada pembayaran.'
                                                    : undefined
                                            }
                                            error={errors.nominal}
                                        />
                                        <IsianTeks
                                            label="Paling lambat dibayar"
                                            name="jatuh_tempo"
                                            type="date"
                                            defaultValue={t.jatuh_tempo}
                                            error={errors.jatuh_tempo}
                                        />
                                    </>
                                )}
                            </FormDialog>
                            {t.status === 'belum_bayar' && (
                                <HapusDialog
                                    form={TagihanSiswaController.destroy.form(
                                        t.id,
                                    )}
                                    pesan={`Hapus tagihan ${t.nama_siswa}?`}
                                />
                            )}
                        </SelAksi>
                    </TableRow>
                ))}
            </Tabel>
            <Pagination links={halaman.links} />
        </div>
    );
}

const IsianJenis = ({ defaultValue = 'spp', error }) => (
    <IsianPilih
        label="Jenis tagihan"
        name="jenis_tagihan"
        defaultValue={defaultValue}
        items={Object.entries(JENIS)}
        error={error}
    />
);

TagihanSiswaIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Tagihan Siswa', href: tagihanIndex() },
    ],
};
