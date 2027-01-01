import { Head } from '@inertiajs/react';
import { useState } from 'react';
import PenggajianController from '@/actions/App/Http/Controllers/Keuangan/PenggajianController';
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
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { TableCell, TableRow } from '@/components/ui/table';
import {
    formatPeriode,
    formatRupiah,
    formatTanggal,
    hariIni,
} from '@/lib/utils';
import { dashboard } from '@/routes';
import {
    cetak as cetakSlip,
    index as penggajianIndex,
} from '@/routes/keuangan/penggajian';

export default function PenggajianIndex({
    penggajians: halaman,
    ringkasan,
    filter,
    units,
    kasBankAccounts,
    filterUnitId,
    karyawans,
    presensiConfigured = false,
    tarifDefault = {
        tarif_hadir: 25000,
        tarif_lembur: 50000,
        potongan_terlambat: 25000,
        potongan_alpha: 100000,
    },
}) {
    const [otomatis, setOtomatis] = useState(false);
    const hari = hariIni();

    return (
        <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
            <Head title="Penggajian" />

            <Heading title="Penggajian" />

            <BarisTambah>
                <FormTambah
                    judul="Catat gaji pegawai"
                    tombol="Simpan gaji"
                    form={PenggajianController.store.form()}
                    onBerhasil={() => setOtomatis(false)}
                >
                    {({ errors }) => (
                        <>
                            <IsianUnit
                                units={units}
                                defaultValue={filterUnitId ?? ''}
                                error={errors.unit_id}
                            />
                            <IsianTeks
                                label="Kode pegawai"
                                name="kode_pegawai"
                                list="daftar_pegawai"
                                opsional={karyawans.length === 0}
                                error={errors.kode_pegawai}
                            />
                            <datalist id="daftar_pegawai">
                                {karyawans.map((k) => (
                                    <option
                                        key={k.kode_pegawai}
                                        value={k.kode_pegawai}
                                    >
                                        {k.nama_pegawai}
                                    </option>
                                ))}
                            </datalist>
                            <IsianTeks
                                label="Nama pegawai"
                                name="nama_pegawai"
                                opsional={karyawans.length > 0}
                                error={errors.nama_pegawai}
                            />
                            <IsianTeks
                                label="Gaji bulan"
                                name="periode"
                                type="month"
                                placeholder="2026-10"
                                defaultValue={hari.slice(0, 7)}
                                error={errors.periode}
                            />
                            <IsianRupiah
                                label="Gaji pokok"
                                name="gaji_pokok"
                                error={errors.gaji_pokok}
                            />
                            <IsianRupiah
                                label="Tunjangan"
                                name="tunjangan"
                                defaultValue={0}
                                error={errors.tunjangan}
                            />
                            <IsianRupiah
                                label="Potongan"
                                name="potongan"
                                defaultValue={0}
                                error={errors.potongan}
                            />
                            <div className="col-span-full flex min-h-10 items-center gap-3">
                                <Checkbox
                                    id="hitung_otomatis"
                                    name="hitung_otomatis"
                                    value="1"
                                    className="size-6"
                                    checked={otomatis}
                                    onCheckedChange={(v) =>
                                        setOtomatis(Boolean(v))
                                    }
                                />
                                <Label htmlFor="hitung_otomatis">
                                    Hitung tunjangan dan potongan dari kehadiran
                                </Label>
                            </div>
                            {otomatis &&
                                [
                                    ['hari_hadir', 'Hadir (hari)', 22, 31, 1],
                                    [
                                        'jumlah_terlambat',
                                        'Terlambat (kali)',
                                        0,
                                        31,
                                        1,
                                    ],
                                    [
                                        'jumlah_alpha',
                                        'Tidak masuk tanpa izin (hari)',
                                        0,
                                        31,
                                        1,
                                    ],
                                    [
                                        'jam_lembur',
                                        'Lembur (jam)',
                                        0,
                                        undefined,
                                        0.5,
                                    ],
                                ].map(([name, label, awal, max, step]) => (
                                    <IsianTeks
                                        key={name}
                                        label={label}
                                        name={name}
                                        type="number"
                                        min={0}
                                        max={max}
                                        step={step}
                                        defaultValue={awal}
                                        error={errors[name]}
                                    />
                                ))}
                        </>
                    )}
                </FormTambah>
                <FormTambah
                    judul="Hitung dari data presensi"
                    tombol="Ambil presensi dan hitung gaji"
                    utama={false}
                    nonaktif={!presensiConfigured}
                    form={PenggajianController.hitungPresensi.form()}
                >
                    {({ errors }) => (
                        <>
                            {!presensiConfigured && (
                                <p className="col-span-full rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                                    Sistem Presensi belum terhubung. Untuk
                                    sementara, catat gaji satu per satu lewat
                                    tombol Catat gaji pegawai.
                                </p>
                            )}
                            <IsianUnit
                                units={units}
                                defaultValue={filterUnitId ?? ''}
                                error={errors.unit_id}
                            />
                            <IsianTeks
                                label="Gaji bulan"
                                name="periode"
                                type="month"
                                placeholder="2026-10"
                                defaultValue={hari.slice(0, 7)}
                                error={errors.periode}
                            />
                            <IsianRupiah
                                label="Gaji pokok"
                                name="gaji_pokok_default"
                                defaultValue={3500000}
                                error={errors.gaji_pokok_default}
                            />
                            <IsianRupiah
                                label="Uang hadir per hari"
                                name="tarif_hadir"
                                defaultValue={tarifDefault.tarif_hadir}
                                error={errors.tarif_hadir}
                            />
                            <IsianRupiah
                                label="Uang lembur per jam"
                                name="tarif_lembur"
                                defaultValue={tarifDefault.tarif_lembur}
                                error={errors.tarif_lembur}
                            />
                            <IsianRupiah
                                label="Potongan tiap terlambat"
                                name="potongan_terlambat"
                                defaultValue={tarifDefault.potongan_terlambat}
                                error={errors.potongan_terlambat}
                            />
                            <IsianRupiah
                                label="Potongan tidak masuk per hari"
                                name="potongan_alpha"
                                defaultValue={tarifDefault.potongan_alpha}
                                error={errors.potongan_alpha}
                            />
                        </>
                    )}
                </FormTambah>
            </BarisTambah>

            <FilterDaftar
                units={units}
                unitId={filterUnitId}
                filter={filter}
                status={{ draft: 'Belum dibayar', dibayar: 'Sudah dibayar' }}
                contoh="Cari nama atau kode pegawai"
            />

            <Ringkasan
                items={[
                    {
                        label: 'Belum dibayar',
                        value: formatRupiah(ringkasan.draft.total),
                        keterangan: `${ringkasan.draft.jumlah} gaji`,
                        nada: 'waspada',
                    },
                    {
                        label: 'Sudah dibayar',
                        value: formatRupiah(ringkasan.dibayar.total),
                        keterangan: `${ringkasan.dibayar.jumlah} gaji`,
                        nada: 'beres',
                    },
                ]}
            />

            <BarisProporsi
                items={[
                    {
                        nama: 'Sudah dibayar',
                        nilai: ringkasan.dibayar.total,
                        warna: 'var(--viz-masuk)',
                    },
                    {
                        nama: 'Belum dibayar',
                        nilai: ringkasan.draft.total,
                        warna: 'var(--viz-waspada)',
                    },
                ]}
            />

            <Tabel
                kolom={['Pegawai', 'Total gaji', 'Status', 'Aksi']}
                kosong={
                    filter.cari || filter.status
                        ? 'Tidak ada gaji yang cocok dengan saringan.'
                        : 'Belum ada data gaji.'
                }
            >
                {halaman.data.map((p) => (
                    <TableRow key={p.id} className="align-top">
                        <Sel
                            label="Pegawai"
                            rincian={[
                                p.kode_pegawai,
                                units.length > 1 && p.unit.nama,
                            ]}
                        >
                            {p.nama_pegawai}
                        </Sel>
                        <Sel
                            label="Total gaji"
                            className="tabular"
                            rincian={[
                                formatPeriode(p.periode),
                                p.hari_hadir !== null &&
                                    `Hadir ${p.hari_hadir} hari, terlambat ${p.jumlah_terlambat ?? 0} kali, tidak masuk ${p.jumlah_alpha ?? 0} hari, lembur ${p.jam_lembur ?? 0} jam`,
                            ]}
                        >
                            {formatRupiah(p.total_gaji)}
                        </Sel>
                        <TableCell data-label="Status">
                            {p.status === 'draft' ? (
                                <Status nada="proses">Belum dibayar</Status>
                            ) : (
                                <Status nada="baik">
                                    Dibayar {formatTanggal(p.tanggal_bayar)}
                                </Status>
                            )}
                        </TableCell>
                        <SelAksi>
                            {p.status === 'draft' ? (
                                <>
                                    <FormDialog
                                        tombol="Bayar"
                                        variant="default"
                                        judul={`Bayar gaji ${p.nama_pegawai}`}
                                        keterangan={`Total ${formatRupiah(p.total_gaji)}: pokok ${formatRupiah(p.gaji_pokok)}, tunjangan ${formatRupiah(p.tunjangan)}, potongan ${formatRupiah(p.potongan)}.`}
                                        form={PenggajianController.bayar.form(
                                            p.id,
                                        )}
                                        simpan="Bayar gaji"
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
                                                                p.unit_id,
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
                                                    label="Tanggal bayar"
                                                    name="tanggal_bayar"
                                                    type="date"
                                                    defaultValue={hari}
                                                    error={errors.tanggal_bayar}
                                                />
                                            </>
                                        )}
                                    </FormDialog>
                                    <FormDialog
                                        tombol="Ubah"
                                        judul={`Ubah gaji ${p.nama_pegawai}`}
                                        form={PenggajianController.update.form(
                                            p.id,
                                        )}
                                    >
                                        {({ errors }) => (
                                            <>
                                                <IsianTeks
                                                    label="Kode pegawai"
                                                    name="kode_pegawai"
                                                    opsional
                                                    defaultValue={
                                                        p.kode_pegawai ?? ''
                                                    }
                                                    error={errors.kode_pegawai}
                                                />
                                                <IsianTeks
                                                    label="Nama pegawai"
                                                    name="nama_pegawai"
                                                    defaultValue={
                                                        p.nama_pegawai
                                                    }
                                                    error={errors.nama_pegawai}
                                                />
                                                <IsianTeks
                                                    label="Gaji bulan"
                                                    name="periode"
                                                    type="month"
                                                    defaultValue={p.periode}
                                                    error={errors.periode}
                                                />
                                                <IsianRupiah
                                                    label="Gaji pokok"
                                                    name="gaji_pokok"
                                                    defaultValue={p.gaji_pokok}
                                                    error={errors.gaji_pokok}
                                                />
                                                <IsianRupiah
                                                    label="Tunjangan"
                                                    name="tunjangan"
                                                    defaultValue={p.tunjangan}
                                                    error={errors.tunjangan}
                                                />
                                                <IsianRupiah
                                                    label="Potongan"
                                                    name="potongan"
                                                    defaultValue={p.potongan}
                                                    error={errors.potongan}
                                                />
                                            </>
                                        )}
                                    </FormDialog>
                                    <HapusDialog
                                        form={PenggajianController.destroy.form(
                                            p.id,
                                        )}
                                        pesan={`Hapus gaji ${p.nama_pegawai}?`}
                                    />
                                </>
                            ) : (
                                <Button variant="outline" asChild>
                                    <a
                                        href={cetakSlip(p.id).url}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        Cetak slip
                                    </a>
                                </Button>
                            )}
                        </SelAksi>
                    </TableRow>
                ))}
            </Tabel>
            <Pagination links={halaman.links} />
        </div>
    );
}

PenggajianIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Penggajian', href: penggajianIndex() },
    ],
};
