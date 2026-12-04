import { Form, Head } from '@inertiajs/react';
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
import TagihanSiswaController from '@/actions/App/Http/Controllers/Keuangan/TagihanSiswaController';
import { UnitFilter } from '@/components/unit-filter';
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
} from '@/components/data-page';
import { dashboard } from '@/routes';
import { index as tagihanIndex } from '@/routes/keuangan/tagihan-siswa';
const JENIS_LABEL = {
    spp: 'SPP',
    uang_pangkal: 'Uang Pangkal',
    boarding_fee: 'Boarding Fee',
    kegiatan: 'Tagihan Kegiatan',
};
export default function TagihanSiswaIndex({
    tagihans,
    units,
    kasBankAccounts,
    metodePembayarans,
    filterUnitId,
    siswas,
}) {
    const [editingId, setEditingId] = useState(null);
    const hari = hariIni();
    const belum = tagihans.filter((t) => t.status !== 'lunas');
    const lewat = belum.filter((t) => t.jatuh_tempo < hari);
    const total = (rows, kolom) =>
        rows.reduce((n, r) => n + Number(r[kolom]), 0);
    return (
        <div className="flex flex-1 flex-col gap-6 p-4">
            <Head title="Tagihan Siswa" />

            <Heading
                title="Tagihan Siswa"
                description="Kelola tagihan SPP, uang pangkal, boarding fee, dan tagihan kegiatan. Tagihan yang belum lunas otomatis menjadi piutang."
            />

            <UnitFilter
                units={units}
                value={filterUnitId}
                action={tagihanIndex().url}
            />

            <Ringkasan
                items={[
                    {
                        label: 'Total piutang',
                        value: formatRupiah(total(belum, 'sisa_tagihan')),
                        keterangan: `${belum.length} tagihan belum lunas`,
                    },
                    {
                        label: 'Lewat jatuh tempo',
                        value: formatRupiah(total(lewat, 'sisa_tagihan')),
                        keterangan: `${lewat.length} tagihan`,
                        bahaya: lewat.length > 0,
                    },
                    {
                        label: 'Sudah dibayar',
                        value: formatRupiah(
                            total(tagihans, 'nominal') -
                                total(tagihans, 'sisa_tagihan'),
                        ),
                        keterangan: `dari ${formatRupiah(total(tagihans, 'nominal'))} ditagihkan`,
                    },
                ]}
            />
            <FormPanel judul="Tambah tagihan">
                <Form
                    {...TagihanSiswaController.store.form()}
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
                                    htmlFor="kode_siswa"
                                >
                                    Kode Siswa
                                </Label>
                                <Input
                                    id="kode_siswa"
                                    name="kode_siswa"
                                    placeholder="S-0001"
                                    list="daftar_siswa"
                                    required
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
                                <InputError message={errors.kode_siswa} />
                            </div>
                            <div className="grid gap-1.5">
                                <Label
                                    className="text-sm font-medium"
                                    htmlFor="nama_siswa"
                                >
                                    Nama Siswa
                                </Label>
                                <Input
                                    id="nama_siswa"
                                    name="nama_siswa"
                                    placeholder={
                                        siswas.length
                                            ? 'otomatis dari master data'
                                            : ''
                                    }
                                    required={siswas.length === 0}
                                />
                                <InputError message={errors.nama_siswa} />
                            </div>
                            <div className="grid gap-1.5">
                                <Label
                                    className="text-sm font-medium"
                                    htmlFor="jenis_tagihan"
                                >
                                    Jenis Tagihan
                                </Label>
                                <NativeSelect
                                    id="jenis_tagihan"
                                    name="jenis_tagihan"
                                    aria-label="Jenis tagihan"
                                    defaultValue="spp"
                                    required
                                >
                                    {Object.entries(JENIS_LABEL).map(
                                        ([value, label]) => (
                                            <option key={value} value={value}>
                                                {label}
                                            </option>
                                        ),
                                    )}
                                </NativeSelect>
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
                                    htmlFor="nominal"
                                >
                                    Nominal
                                </Label>
                                <Input
                                    id="nominal"
                                    name="nominal"
                                    type="number"
                                    min={0}
                                    step="0.01"
                                    required
                                />
                                <InputError message={errors.nominal} />
                            </div>
                            <div className="grid gap-1.5">
                                <Label
                                    className="text-sm font-medium"
                                    htmlFor="jatuh_tempo"
                                >
                                    Jatuh Tempo
                                </Label>
                                <Input
                                    id="jatuh_tempo"
                                    name="jatuh_tempo"
                                    type="date"
                                    required
                                />
                                <InputError message={errors.jatuh_tempo} />
                            </div>
                            <div className="flex items-end">
                                <Button
                                    disabled={processing}
                                    className="w-full"
                                >
                                    Tambah Tagihan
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
                                Siswa
                            </TableHead>
                            <TableHead className="p-3 font-medium">
                                Jenis
                            </TableHead>
                            <TableHead className="p-3 font-medium">
                                Periode
                            </TableHead>
                            <TableHead className="p-3 font-medium">
                                Jatuh tempo
                            </TableHead>
                            <TableHead className="p-3 font-medium">
                                Nominal
                            </TableHead>
                            <TableHead className="p-3 font-medium">
                                Sisa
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
                        {tagihans.map((tagihan) => {
                            const accountsForUnit = kasBankAccounts.filter(
                                (a) => a.unit_id === tagihan.unit_id,
                            );
                            if (editingId === tagihan.id) {
                                return (
                                    <TableRow
                                        key={tagihan.id}
                                        className="border-t bg-muted/30"
                                    >
                                        <TableCell colSpan={9} className="p-3">
                                            <Form
                                                {...TagihanSiswaController.update.form(
                                                    tagihan.id,
                                                )}
                                                onSuccess={() =>
                                                    setEditingId(null)
                                                }
                                                className="grid grid-cols-1 gap-3 md:grid-cols-4"
                                            >
                                                {({ processing }) => (
                                                    <>
                                                        <Input
                                                            name="kode_siswa"
                                                            aria-label="Kode siswa"
                                                            defaultValue={
                                                                tagihan.kode_siswa
                                                            }
                                                            required
                                                        />
                                                        <Input
                                                            name="nama_siswa"
                                                            aria-label="Nama siswa"
                                                            defaultValue={
                                                                tagihan.nama_siswa
                                                            }
                                                            required
                                                        />
                                                        <NativeSelect
                                                            name="jenis_tagihan"
                                                            aria-label="Jenis tagihan"
                                                            defaultValue={
                                                                tagihan.jenis_tagihan
                                                            }
                                                            required
                                                        >
                                                            {Object.entries(
                                                                JENIS_LABEL,
                                                            ).map(
                                                                ([
                                                                    value,
                                                                    label,
                                                                ]) => (
                                                                    <option
                                                                        key={
                                                                            value
                                                                        }
                                                                        value={
                                                                            value
                                                                        }
                                                                    >
                                                                        {label}
                                                                    </option>
                                                                ),
                                                            )}
                                                        </NativeSelect>
                                                        <Input
                                                            name="periode"
                                                            aria-label="Periode"
                                                            defaultValue={
                                                                tagihan.periode
                                                            }
                                                            required
                                                        />
                                                        <Input
                                                            name="nominal"
                                                            type="number"
                                                            min={0}
                                                            step="0.01"
                                                            defaultValue={
                                                                tagihan.nominal
                                                            }
                                                            disabled={
                                                                tagihan.status !==
                                                                'belum_bayar'
                                                            }
                                                            required
                                                        />
                                                        <Input
                                                            name="jatuh_tempo"
                                                            type="date"
                                                            defaultValue={
                                                                tagihan.jatuh_tempo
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
                                                        {tagihan.status !==
                                                            'belum_bayar' && (
                                                            <p className="text-xs text-muted-foreground md:col-span-4">
                                                                Nominal tidak
                                                                bisa diubah
                                                                karena sudah ada
                                                                pembayaran.
                                                            </p>
                                                        )}
                                                    </>
                                                )}
                                            </Form>
                                        </TableCell>
                                    </TableRow>
                                );
                            }
                            return (
                                <TableRow
                                    key={tagihan.id}
                                    className="border-t align-top"
                                >
                                    <TableCell
                                        data-label="Unit"
                                        className="p-3"
                                    >
                                        {tagihan.unit.nama}
                                    </TableCell>
                                    <TableCell
                                        data-label="Siswa"
                                        className="p-3"
                                    >
                                        <div>
                                            {tagihan.nama_siswa}
                                            <div className="text-xs text-muted-foreground">
                                                {tagihan.kode_siswa}
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell
                                        data-label="Jenis"
                                        className="p-3"
                                    >
                                        {JENIS_LABEL[tagihan.jenis_tagihan] ??
                                            tagihan.jenis_tagihan}
                                    </TableCell>
                                    <TableCell
                                        data-label="Periode"
                                        className="p-3"
                                    >
                                        {formatPeriode(tagihan.periode)}
                                    </TableCell>
                                    <TableCell
                                        data-label="Jatuh tempo"
                                        className="p-3"
                                    >
                                        {formatTanggal(tagihan.jatuh_tempo)}
                                    </TableCell>
                                    <TableCell
                                        data-label="Nominal"
                                        className="p-3"
                                    >
                                        {formatRupiah(tagihan.nominal)}
                                    </TableCell>
                                    <TableCell
                                        data-label="Sisa"
                                        className="p-3"
                                    >
                                        {formatRupiah(tagihan.sisa_tagihan)}
                                    </TableCell>
                                    <TableCell
                                        data-label="Status"
                                        className="p-3"
                                    >
                                        {tagihan.status === 'lunas' ? (
                                            <Status nada="baik">Lunas</Status>
                                        ) : tagihan.jatuh_tempo < hari ? (
                                            <Status nada="buruk">
                                                Lewat tempo
                                            </Status>
                                        ) : (
                                            <Status nada="proses">
                                                {tagihan.status === 'sebagian'
                                                    ? 'Dibayar sebagian'
                                                    : 'Belum bayar'}
                                            </Status>
                                        )}
                                    </TableCell>
                                    <TableCell className="p-3">
                                        <div className="flex flex-wrap justify-end gap-2">
                                            {tagihan.status !== 'lunas' && (
                                                <AksiDialog
                                                    tombol="Bayar"
                                                    judul="Catat pembayaran"
                                                    keterangan={`${tagihan.nama_siswa}, sisa ${formatRupiah(tagihan.sisa_tagihan)}`}
                                                >
                                                    {(tutup) => (
                                                        <Form
                                                            {...TagihanSiswaController.bayar.form(
                                                                tagihan.id,
                                                            )}
                                                            onSuccess={tutup}
                                                            className="grid gap-4"
                                                        >
                                                            {({
                                                                processing,
                                                                errors,
                                                            }) => (
                                                                <>
                                                                    <div className="grid gap-1.5">
                                                                        <Label
                                                                            htmlFor={`nominal-${tagihan.id}`}
                                                                        >
                                                                            Nominal
                                                                            dibayar
                                                                        </Label>
                                                                        <Input
                                                                            id={`nominal-${tagihan.id}`}
                                                                            name="nominal"
                                                                            type="number"
                                                                            min={
                                                                                0.01
                                                                            }
                                                                            max={Number(
                                                                                tagihan.sisa_tagihan,
                                                                            )}
                                                                            step="0.01"
                                                                            defaultValue={
                                                                                tagihan.sisa_tagihan
                                                                            }
                                                                            required
                                                                        />
                                                                        <InputError
                                                                            message={
                                                                                errors.nominal
                                                                            }
                                                                        />
                                                                    </div>
                                                                    <div className="grid gap-1.5">
                                                                        <Label
                                                                            htmlFor={`akun-${tagihan.id}`}
                                                                        >
                                                                            Akun
                                                                            kas
                                                                            atau
                                                                            bank
                                                                        </Label>
                                                                        <NativeSelect
                                                                            id={`akun-${tagihan.id}`}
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
                                                                            htmlFor={`metode-${tagihan.id}`}
                                                                        >
                                                                            Metode
                                                                            pembayaran
                                                                            (opsional)
                                                                        </Label>
                                                                        <NativeSelect
                                                                            id={`metode-${tagihan.id}`}
                                                                            name="metode_pembayaran_id"
                                                                            defaultValue=""
                                                                        >
                                                                            <option value="">
                                                                                Tidak
                                                                                dicatat
                                                                            </option>
                                                                            {metodePembayarans.map(
                                                                                (
                                                                                    m,
                                                                                ) => (
                                                                                    <option
                                                                                        key={
                                                                                            m.id
                                                                                        }
                                                                                        value={
                                                                                            m.id
                                                                                        }
                                                                                    >
                                                                                        {
                                                                                            m.nama
                                                                                        }
                                                                                    </option>
                                                                                ),
                                                                            )}
                                                                        </NativeSelect>
                                                                    </div>
                                                                    <div className="grid gap-1.5">
                                                                        <Label
                                                                            htmlFor={`tanggal-${tagihan.id}`}
                                                                        >
                                                                            Tanggal
                                                                            bayar
                                                                        </Label>
                                                                        <Input
                                                                            id={`tanggal-${tagihan.id}`}
                                                                            name="tanggal"
                                                                            type="date"
                                                                            defaultValue={hariIni()}
                                                                            required
                                                                        />
                                                                        <InputError
                                                                            message={
                                                                                errors.tanggal
                                                                            }
                                                                        />
                                                                    </div>
                                                                    <Button
                                                                        disabled={
                                                                            processing
                                                                        }
                                                                    >
                                                                        Simpan
                                                                        pembayaran
                                                                    </Button>
                                                                </>
                                                            )}
                                                        </Form>
                                                    )}
                                                </AksiDialog>
                                            )}
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() =>
                                                    setEditingId(tagihan.id)
                                                }
                                            >
                                                Edit
                                            </Button>
                                            <Form
                                                {...TagihanSiswaController.destroy.form(
                                                    tagihan.id,
                                                )}
                                                onSubmit={(e) => {
                                                    if (
                                                        !confirm(
                                                            `Hapus tagihan ${tagihan.nama_siswa}?`,
                                                        )
                                                    )
                                                        e.preventDefault();
                                                }}
                                            >
                                                {({ processing }) => (
                                                    <Button
                                                        type="submit"
                                                        variant="destructive"
                                                        size="sm"
                                                        disabled={processing}
                                                    >
                                                        Hapus
                                                    </Button>
                                                )}
                                            </Form>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            );
                        })}
                        {tagihans.length === 0 && (
                            <TableRow>
                                <TableCell
                                    className="p-3 text-muted-foreground"
                                    colSpan={9}
                                >
                                    Belum ada tagihan siswa.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}
TagihanSiswaIndex.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
        {
            title: 'Tagihan Siswa',
            href: tagihanIndex(),
        },
    ],
};
