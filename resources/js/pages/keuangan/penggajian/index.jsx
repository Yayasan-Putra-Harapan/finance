import { Form, Head } from '@inertiajs/react';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Label } from '@/components/ui/label';
import { useState } from 'react';
import PenggajianController from '@/actions/App/Http/Controllers/Keuangan/PenggajianController';
import { FilterDaftar } from '@/components/filter-daftar';
import { Pagination } from '@/components/pagination';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import {
    formatPeriode,
    formatRupiah,
    formatTanggal,
    hariIni,
} from '@/lib/utils';
import {
    AksiDialog,
    FormPanel,
    Ringkasan,
    Status,
    HapusDialog,
} from '@/components/data-page';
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
    const [editingId, setEditingId] = useState(null);
    const [hitungOtomatis, setHitungOtomatis] = useState(false);
    const penggajians = halaman.data;
    return (
        <div className="flex flex-1 flex-col gap-6 p-4">
            <Head title="Penggajian" />

            <Heading
                title="Penggajian"
                description="Hitung dan bayar gaji guru & karyawan per unit."
            />

            <FilterDaftar
                units={units}
                unitId={filterUnitId}
                filter={filter}
                status={{ draft: 'Belum dibayar', dibayar: 'Sudah dibayar' }}
                contoh="Nama, kode, atau periode"
            />

            <Ringkasan
                items={[
                    {
                        label: 'Belum dibayar',
                        value: formatRupiah(ringkasan.draft.total),
                        keterangan: `${ringkasan.draft.jumlah} data gaji`,
                    },
                    {
                        label: 'Sudah dibayar',
                        value: formatRupiah(ringkasan.dibayar.total),
                        keterangan: `${ringkasan.dibayar.jumlah} data gaji`,
                    },
                ]}
            />
            <FormPanel judul="Hitung gaji dari API Presensi (Paket H)">
                <Form
                    {...PenggajianController.hitungPresensi.form()}
                    className="grid grid-cols-1 gap-4 p-5 md:grid-cols-4"
                >
                    {({ processing, errors }) => (
                        <>
                            {!presensiConfigured && (
                                <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 md:col-span-4">
                                    API Sistem Presensi (Paket H) belum
                                    dikonfigurasi di server. Anda tetap dapat
                                    menghitung gaji berbasis presensi per
                                    pegawai melalui form Tambah data gaji di
                                    bawah.
                                </p>
                            )}
                            <div className="grid gap-1.5">
                                <Label htmlFor="presensi_unit_id">Unit</Label>
                                <NativeSelect
                                    id="presensi_unit_id"
                                    name="unit_id"
                                    defaultValue={filterUnitId ?? ''}
                                    required
                                >
                                    <option value="" disabled>
                                        Pilih unit
                                    </option>
                                    {units.map((unit) => (
                                        <option key={unit.id} value={unit.id}>
                                            {unit.nama}
                                        </option>
                                    ))}
                                </NativeSelect>
                                <InputError message={errors.unit_id} />
                            </div>
                            <div className="grid gap-1.5">
                                <Label htmlFor="presensi_periode">
                                    Periode (YYYY-MM)
                                </Label>
                                <Input
                                    id="presensi_periode"
                                    name="periode"
                                    defaultValue={hariIni().slice(0, 7)}
                                    required
                                />
                                <InputError message={errors.periode} />
                            </div>
                            <div className="grid gap-1.5">
                                <Label htmlFor="gaji_pokok_default">
                                    Gaji Pokok Default
                                </Label>
                                <Input
                                    id="gaji_pokok_default"
                                    name="gaji_pokok_default"
                                    type="number"
                                    min={0}
                                    defaultValue={3500000}
                                    required
                                />
                                <InputError
                                    message={errors.gaji_pokok_default}
                                />
                            </div>
                            <div className="grid gap-1.5">
                                <Label htmlFor="tarif_hadir">
                                    Uang Hadir / Hari
                                </Label>
                                <Input
                                    id="tarif_hadir"
                                    name="tarif_hadir"
                                    type="number"
                                    min={0}
                                    defaultValue={tarifDefault.tarif_hadir}
                                />
                            </div>
                            <div className="grid gap-1.5">
                                <Label htmlFor="tarif_lembur">
                                    Tarif Lembur / Jam
                                </Label>
                                <Input
                                    id="tarif_lembur"
                                    name="tarif_lembur"
                                    type="number"
                                    min={0}
                                    defaultValue={tarifDefault.tarif_lembur}
                                />
                            </div>
                            <div className="grid gap-1.5">
                                <Label htmlFor="potongan_terlambat">
                                    Potongan Telat / Kali
                                </Label>
                                <Input
                                    id="potongan_terlambat"
                                    name="potongan_terlambat"
                                    type="number"
                                    min={0}
                                    defaultValue={
                                        tarifDefault.potongan_terlambat
                                    }
                                />
                            </div>
                            <div className="grid gap-1.5">
                                <Label htmlFor="potongan_alpha">
                                    Potongan Alpha / Hari
                                </Label>
                                <Input
                                    id="potongan_alpha"
                                    name="potongan_alpha"
                                    type="number"
                                    min={0}
                                    defaultValue={tarifDefault.potongan_alpha}
                                />
                            </div>
                            <div className="flex items-end">
                                <Button
                                    disabled={processing || !presensiConfigured}
                                    className="w-full"
                                >
                                    {processing
                                        ? 'Menarik presensi...'
                                        : 'Tarik & Hitung Gaji'}
                                </Button>
                            </div>
                        </>
                    )}
                </Form>
            </FormPanel>

            <FormPanel judul="Tambah data gaji">
                <Form
                    {...PenggajianController.store.form()}
                    resetOnSuccess
                    className="grid grid-cols-1 gap-4 p-5 md:grid-cols-4"
                >
                    {({ processing, errors }) => (
                        <>
                            <div className="grid gap-1.5">
                                <Label
                                    className="text-sm font-medium"
                                    htmlFor="unit_id"
                                >
                                    Unit
                                </Label>
                                <NativeSelect
                                    id="unit_id"
                                    name="unit_id"
                                    defaultValue={filterUnitId ?? ''}
                                    required
                                >
                                    <option value="" disabled>
                                        Pilih unit
                                    </option>
                                    {units.map((unit) => (
                                        <option key={unit.id} value={unit.id}>
                                            {unit.nama}
                                        </option>
                                    ))}
                                </NativeSelect>
                                <InputError message={errors.unit_id} />
                            </div>
                            <div className="grid gap-1.5">
                                <Label
                                    className="text-sm font-medium"
                                    htmlFor="kode_pegawai"
                                >
                                    Kode Pegawai
                                </Label>
                                <Input
                                    id="kode_pegawai"
                                    name="kode_pegawai"
                                    placeholder="opsional"
                                    list="daftar_pegawai"
                                    required={karyawans.length > 0}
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
                                <InputError message={errors.kode_pegawai} />
                            </div>
                            <div className="grid gap-1.5">
                                <Label
                                    className="text-sm font-medium"
                                    htmlFor="nama_pegawai"
                                >
                                    Nama Pegawai
                                </Label>
                                <Input
                                    id="nama_pegawai"
                                    name="nama_pegawai"
                                    placeholder={
                                        karyawans.length
                                            ? 'otomatis dari master data'
                                            : ''
                                    }
                                    required={karyawans.length === 0}
                                />
                                <InputError message={errors.nama_pegawai} />
                            </div>
                            <div className="grid gap-1.5">
                                <Label
                                    className="text-sm font-medium"
                                    htmlFor="periode"
                                >
                                    Periode
                                </Label>
                                <Input
                                    id="periode"
                                    name="periode"
                                    placeholder="2026-10"
                                    required
                                />
                                <InputError message={errors.periode} />
                            </div>
                            <div className="grid gap-1.5">
                                <Label
                                    className="text-sm font-medium"
                                    htmlFor="gaji_pokok"
                                >
                                    Gaji Pokok
                                </Label>
                                <Input
                                    id="gaji_pokok"
                                    name="gaji_pokok"
                                    type="number"
                                    min={0}
                                    step="0.01"
                                    required
                                />
                                <InputError message={errors.gaji_pokok} />
                            </div>
                            <div className="grid gap-1.5">
                                <Label
                                    className="text-sm font-medium"
                                    htmlFor="tunjangan"
                                >
                                    Tunjangan
                                </Label>
                                <Input
                                    id="tunjangan"
                                    name="tunjangan"
                                    type="number"
                                    min={0}
                                    step="0.01"
                                    defaultValue={0}
                                    required
                                />
                            </div>
                            <div className="grid gap-1.5">
                                <Label
                                    className="text-sm font-medium"
                                    htmlFor="potongan"
                                >
                                    Potongan
                                </Label>
                                <Input
                                    id="potongan"
                                    name="potongan"
                                    type="number"
                                    min={0}
                                    step="0.01"
                                    defaultValue={0}
                                    required
                                />
                            </div>
                            <div className="flex items-center gap-2 md:col-span-4">
                                <Checkbox
                                    id="hitung_otomatis"
                                    name="hitung_otomatis"
                                    value="1"
                                    checked={hitungOtomatis}
                                    onCheckedChange={(v) =>
                                        setHitungOtomatis(Boolean(v))
                                    }
                                />
                                <Label htmlFor="hitung_otomatis">
                                    Hitung tunjangan &amp; potongan otomatis
                                    dari rekap presensi
                                </Label>
                            </div>
                            {hitungOtomatis && (
                                <>
                                    <div className="grid gap-1.5">
                                        <Label htmlFor="hari_hadir">
                                            Hari Hadir
                                        </Label>
                                        <Input
                                            id="hari_hadir"
                                            name="hari_hadir"
                                            type="number"
                                            min={0}
                                            max={31}
                                            defaultValue={22}
                                        />
                                    </div>
                                    <div className="grid gap-1.5">
                                        <Label htmlFor="jumlah_terlambat">
                                            Terlambat (kali)
                                        </Label>
                                        <Input
                                            id="jumlah_terlambat"
                                            name="jumlah_terlambat"
                                            type="number"
                                            min={0}
                                            max={31}
                                            defaultValue={0}
                                        />
                                    </div>
                                    <div className="grid gap-1.5">
                                        <Label htmlFor="jumlah_alpha">
                                            Alpha (hari)
                                        </Label>
                                        <Input
                                            id="jumlah_alpha"
                                            name="jumlah_alpha"
                                            type="number"
                                            min={0}
                                            max={31}
                                            defaultValue={0}
                                        />
                                    </div>
                                    <div className="grid gap-1.5">
                                        <Label htmlFor="jam_lembur">
                                            Lembur (jam)
                                        </Label>
                                        <Input
                                            id="jam_lembur"
                                            name="jam_lembur"
                                            type="number"
                                            min={0}
                                            step="0.5"
                                            defaultValue={0}
                                        />
                                    </div>
                                </>
                            )}
                            <div className="flex items-end">
                                <Button
                                    disabled={processing}
                                    className="w-full"
                                >
                                    Tambah
                                </Button>
                            </div>
                        </>
                    )}
                </Form>
            </FormPanel>

            <div className="overflow-x-auto rounded-lg border bg-card">
                <Table className="tabel-kartu w-full text-sm">
                    <TableHeader className="bg-muted/50 text-left">
                        <TableRow>
                            <TableHead className="p-3 font-medium">
                                Unit
                            </TableHead>
                            <TableHead className="p-3 font-medium">
                                Pegawai
                            </TableHead>
                            <TableHead className="p-3 font-medium">
                                Periode
                            </TableHead>
                            <TableHead className="p-3 font-medium">
                                Total Gaji
                            </TableHead>
                            <TableHead className="p-3 font-medium">
                                Status
                            </TableHead>
                            <TableHead className="p-3 font-medium">
                                Aksi
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {penggajians.map((p) => {
                            const accountsForUnit = kasBankAccounts.filter(
                                (a) => a.unit_id === p.unit_id,
                            );
                            if (editingId === p.id) {
                                return (
                                    <TableRow
                                        key={p.id}
                                        className="border-t bg-muted/30"
                                    >
                                        <TableCell colSpan={6} className="p-3">
                                            <Form
                                                {...PenggajianController.update.form(
                                                    p.id,
                                                )}
                                                onSuccess={() =>
                                                    setEditingId(null)
                                                }
                                                className="grid grid-cols-1 gap-3 md:grid-cols-4"
                                            >
                                                {({ processing, errors }) => (
                                                    <>
                                                        <Input
                                                            name="kode_pegawai"
                                                            aria-label="Kode pegawai"
                                                            defaultValue={
                                                                p.kode_pegawai ??
                                                                ''
                                                            }
                                                            placeholder="opsional"
                                                        />
                                                        <Input
                                                            name="nama_pegawai"
                                                            aria-label="Nama pegawai"
                                                            defaultValue={
                                                                p.nama_pegawai
                                                            }
                                                            required
                                                        />
                                                        <Input
                                                            name="periode"
                                                            aria-label="Periode"
                                                            defaultValue={
                                                                p.periode
                                                            }
                                                            required
                                                        />
                                                        <Input
                                                            name="gaji_pokok"
                                                            type="number"
                                                            min={0}
                                                            step="0.01"
                                                            defaultValue={
                                                                p.gaji_pokok
                                                            }
                                                            required
                                                        />
                                                        <Input
                                                            name="tunjangan"
                                                            type="number"
                                                            min={0}
                                                            step="0.01"
                                                            defaultValue={
                                                                p.tunjangan
                                                            }
                                                            required
                                                        />
                                                        <Input
                                                            name="potongan"
                                                            type="number"
                                                            min={0}
                                                            step="0.01"
                                                            defaultValue={
                                                                p.potongan
                                                            }
                                                            required
                                                        />
                                                        <div className="flex gap-2">
                                                            <Button
                                                                size="sm"
                                                                disabled={
                                                                    processing
                                                                }
                                                            >
                                                                Simpan
                                                            </Button>
                                                            <Button
                                                                type="button"
                                                                size="sm"
                                                                variant="outline"
                                                                onClick={() =>
                                                                    setEditingId(
                                                                        null,
                                                                    )
                                                                }
                                                            >
                                                                Batal
                                                            </Button>
                                                        </div>
                                                        <InputError
                                                            message={
                                                                Object.values(
                                                                    errors,
                                                                )[0]
                                                            }
                                                        />
                                                    </>
                                                )}
                                            </Form>
                                        </TableCell>
                                    </TableRow>
                                );
                            }
                            return (
                                <TableRow
                                    key={p.id}
                                    className="border-t align-top"
                                >
                                    <TableCell
                                        data-label="Unit"
                                        className="max-w-40 p-3 whitespace-normal"
                                    >
                                        {p.unit.nama}
                                    </TableCell>
                                    <TableCell
                                        data-label="Pegawai"
                                        className="p-3"
                                    >
                                        <div>
                                            {p.nama_pegawai}
                                            {p.kode_pegawai && (
                                                <div className="text-xs text-muted-foreground">
                                                    {p.kode_pegawai}
                                                </div>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell
                                        data-label="Periode"
                                        className="p-3"
                                    >
                                        {formatPeriode(p.periode)}
                                    </TableCell>
                                    <TableCell
                                        data-label="Total gaji"
                                        className="p-3"
                                    >
                                        <div>{formatRupiah(p.total_gaji)}</div>
                                        {p.hari_hadir !== null && (
                                            <div className="text-xs text-muted-foreground">
                                                Hadir {p.hari_hadir}h · Telat{' '}
                                                {p.jumlah_terlambat ?? 0} ·
                                                Alpha {p.jumlah_alpha ?? 0} ·
                                                Lembur {p.jam_lembur ?? 0}j
                                            </div>
                                        )}
                                    </TableCell>
                                    <TableCell
                                        data-label="Status"
                                        className="p-3"
                                    >
                                        {p.status === 'draft' ? (
                                            <Status nada="proses">
                                                Belum dibayar
                                            </Status>
                                        ) : (
                                            <Status nada="baik">
                                                Dibayar{' '}
                                                {formatTanggal(p.tanggal_bayar)}
                                            </Status>
                                        )}
                                    </TableCell>
                                    <TableCell className="p-3">
                                        <div className="flex flex-wrap justify-end gap-2 md:flex-nowrap">
                                            {p.status === 'draft' && (
                                                <>
                                                    <AksiDialog
                                                        tombol="Bayar"
                                                        judul="Bayar gaji"
                                                        keterangan={`${p.nama_pegawai}, ${formatRupiah(p.total_gaji)} (pokok ${formatRupiah(p.gaji_pokok)}, tunjangan ${formatRupiah(p.tunjangan)}, potongan ${formatRupiah(p.potongan)})`}
                                                    >
                                                        {(tutup) => (
                                                            <Form
                                                                {...PenggajianController.bayar.form(
                                                                    p.id,
                                                                )}
                                                                onSuccess={
                                                                    tutup
                                                                }
                                                                className="grid gap-4"
                                                            >
                                                                {({
                                                                    processing,
                                                                    errors,
                                                                }) => (
                                                                    <>
                                                                        <div className="grid gap-1.5">
                                                                            <Label
                                                                                htmlFor={`akun-${p.id}`}
                                                                            >
                                                                                Akun
                                                                                kas
                                                                                atau
                                                                                bank
                                                                            </Label>
                                                                            <NativeSelect
                                                                                id={`akun-${p.id}`}
                                                                                name="kas_bank_account_id"
                                                                                required
                                                                                defaultValue=""
                                                                            >
                                                                                <option
                                                                                    value=""
                                                                                    disabled
                                                                                >
                                                                                    Pilih
                                                                                    akun
                                                                                </option>
                                                                                {accountsForUnit.map(
                                                                                    (
                                                                                        a,
                                                                                    ) => (
                                                                                        <option
                                                                                            key={
                                                                                                a.id
                                                                                            }
                                                                                            value={
                                                                                                a.id
                                                                                            }
                                                                                        >
                                                                                            {
                                                                                                a.nama
                                                                                            }
                                                                                        </option>
                                                                                    ),
                                                                                )}
                                                                            </NativeSelect>
                                                                            <InputError
                                                                                message={
                                                                                    errors.kas_bank_account_id
                                                                                }
                                                                            />
                                                                        </div>
                                                                        <div className="grid gap-1.5">
                                                                            <Label
                                                                                htmlFor={`tanggal_bayar-${p.id}`}
                                                                            >
                                                                                Tanggal
                                                                                bayar
                                                                            </Label>
                                                                            <Input
                                                                                id={`tanggal_bayar-${p.id}`}
                                                                                name="tanggal_bayar"
                                                                                type="date"
                                                                                defaultValue={hariIni()}
                                                                                required
                                                                            />
                                                                            <InputError
                                                                                message={
                                                                                    errors.tanggal_bayar
                                                                                }
                                                                            />
                                                                        </div>
                                                                        <Button
                                                                            disabled={
                                                                                processing
                                                                            }
                                                                        >
                                                                            Bayar
                                                                            gaji
                                                                        </Button>
                                                                    </>
                                                                )}
                                                            </Form>
                                                        )}
                                                    </AksiDialog>
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={() =>
                                                            setEditingId(p.id)
                                                        }
                                                    >
                                                        Ubah
                                                    </Button>
                                                </>
                                            )}
                                            {p.status === 'dibayar' && (
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    asChild
                                                >
                                                    <a
                                                        href={
                                                            cetakSlip(p.id).url
                                                        }
                                                        target="_blank"
                                                        rel="noreferrer"
                                                    >
                                                        Cetak slip
                                                    </a>
                                                </Button>
                                            )}
                                            {p.status === 'draft' && (
                                                <HapusDialog
                                                    form={PenggajianController.destroy.form(
                                                        p.id,
                                                    )}
                                                    pesan={`Hapus data gaji ${p.nama_pegawai}?`}
                                                />
                                            )}
                                        </div>
                                    </TableCell>
                                </TableRow>
                            );
                        })}
                        {penggajians.length === 0 && (
                            <TableRow>
                                <TableCell
                                    className="p-3 text-muted-foreground"
                                    colSpan={6}
                                >
                                    {filter.cari || filter.status
                                        ? 'Tidak ada data yang cocok dengan filter.'
                                        : 'Belum ada data penggajian.'}
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
            <Pagination links={halaman.links} />
        </div>
    );
}
PenggajianIndex.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
        {
            title: 'Penggajian',
            href: penggajianIndex(),
        },
    ],
};
