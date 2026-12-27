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
import HutangVendorController from '@/actions/App/Http/Controllers/Keuangan/HutangVendorController';
import { FilterDaftar } from '@/components/filter-daftar';
import { Pagination } from '@/components/pagination';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { formatRupiah, formatTanggal, hariIni } from '@/lib/utils';
import {
    AksiDialog,
    FormPanel,
    Ringkasan,
    Status,
    HapusDialog,
} from '@/components/data-page';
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
    const [editingId, setEditingId] = useState(null);
    const hari = hariIni();
    const hutangs = halaman.data;
    return (
        <div className="flex flex-1 flex-col gap-6 p-4">
            <Head title="Hutang Vendor" />

            <Heading
                title="Hutang Vendor"
                description="Catat dan pantau tagihan vendor yang belum dibayar."
            />

            <FilterDaftar
                units={units}
                unitId={filterUnitId}
                filter={filter}
                status={{
                    belum: 'Belum lunas',
                    lewat: 'Lewat jatuh tempo',
                    lunas: 'Lunas',
                }}
                contoh="Vendor, invoice, atau deskripsi"
            />

            <Ringkasan
                items={[
                    {
                        label: 'Belum lunas',
                        value: formatRupiah(ringkasan.belum.total),
                        keterangan: `${ringkasan.belum.jumlah} tagihan vendor`,
                    },
                    {
                        label: 'Lewat jatuh tempo',
                        value: formatRupiah(ringkasan.lewat.total),
                        keterangan: `${ringkasan.lewat.jumlah} tagihan vendor`,
                        bahaya: ringkasan.lewat.jumlah > 0,
                    },
                    {
                        label: 'Sudah dilunasi',
                        value: formatRupiah(ringkasan.lunas.total),
                        keterangan: `${ringkasan.lunas.jumlah} tagihan vendor`,
                    },
                ]}
            />
            <FormPanel judul="Tambah hutang">
                <Form
                    {...HutangVendorController.store.form()}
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
                                    htmlFor="vendor_id"
                                >
                                    Vendor
                                </Label>
                                <NativeSelect
                                    id="vendor_id"
                                    name="vendor_id"
                                    aria-label="Vendor"
                                    defaultValue=""
                                    required
                                >
                                    <option value="" disabled>
                                        Pilih vendor
                                    </option>
                                    {vendors.map((v) => (
                                        <option key={v.id} value={v.id}>
                                            {v.nama}
                                        </option>
                                    ))}
                                </NativeSelect>
                                <InputError message={errors.vendor_id} />
                            </div>
                            <div className="grid gap-1.5">
                                <Label
                                    className="text-sm font-medium"
                                    htmlFor="nomor_invoice"
                                >
                                    No. Invoice
                                </Label>
                                <Input
                                    id="nomor_invoice"
                                    name="nomor_invoice"
                                    placeholder="opsional"
                                />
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
                                    min={0.01}
                                    step="0.01"
                                    required
                                />
                                <InputError message={errors.nominal} />
                            </div>
                            <div className="grid gap-1.5 md:col-span-2">
                                <Label
                                    className="text-sm font-medium"
                                    htmlFor="deskripsi"
                                >
                                    Deskripsi
                                </Label>
                                <Input
                                    id="deskripsi"
                                    name="deskripsi"
                                    required
                                />
                                <InputError message={errors.deskripsi} />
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
                                Vendor
                            </TableHead>
                            <TableHead className="p-3 font-medium">
                                Deskripsi
                            </TableHead>
                            <TableHead className="p-3 font-medium">
                                Nominal
                            </TableHead>
                            <TableHead className="p-3 font-medium">
                                Jatuh Tempo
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
                        {hutangs.map((h) => {
                            const accountsForUnit = kasBankAccounts.filter(
                                (a) => a.unit_id === h.unit_id,
                            );
                            if (editingId === h.id) {
                                return (
                                    <TableRow
                                        key={h.id}
                                        className="border-t bg-muted/30"
                                    >
                                        <TableCell colSpan={7} className="p-3">
                                            <Form
                                                {...HutangVendorController.update.form(
                                                    h.id,
                                                )}
                                                onSuccess={() =>
                                                    setEditingId(null)
                                                }
                                                className="grid grid-cols-1 gap-3 md:grid-cols-4"
                                            >
                                                {({ processing, errors }) => (
                                                    <>
                                                        <NativeSelect
                                                            name="vendor_id"
                                                            aria-label="Vendor"
                                                            defaultValue={
                                                                h.vendor.id
                                                            }
                                                            required
                                                        >
                                                            {vendors.map(
                                                                (v) => (
                                                                    <option
                                                                        key={
                                                                            v.id
                                                                        }
                                                                        value={
                                                                            v.id
                                                                        }
                                                                    >
                                                                        {v.nama}
                                                                    </option>
                                                                ),
                                                            )}
                                                        </NativeSelect>
                                                        <Input
                                                            name="nomor_invoice"
                                                            aria-label="Nomor invoice"
                                                            defaultValue={
                                                                h.nomor_invoice ??
                                                                ''
                                                            }
                                                            placeholder="opsional"
                                                        />
                                                        <Input
                                                            name="nominal"
                                                            type="number"
                                                            min={0.01}
                                                            step="0.01"
                                                            defaultValue={
                                                                h.nominal
                                                            }
                                                            required
                                                        />
                                                        <Input
                                                            name="jatuh_tempo"
                                                            type="date"
                                                            defaultValue={
                                                                h.jatuh_tempo
                                                            }
                                                            required
                                                        />
                                                        <Input
                                                            name="deskripsi"
                                                            aria-label="Deskripsi"
                                                            defaultValue={
                                                                h.deskripsi
                                                            }
                                                            required
                                                            className="md:col-span-2"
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
                                    key={h.id}
                                    className="border-t align-top"
                                >
                                    <TableCell
                                        data-label="Unit"
                                        className="max-w-40 p-3 whitespace-normal"
                                    >
                                        {h.unit.nama}
                                    </TableCell>
                                    <TableCell
                                        data-label="Vendor"
                                        className="p-3"
                                    >
                                        {h.vendor.nama}
                                    </TableCell>
                                    <TableCell
                                        data-label="Deskripsi"
                                        className="p-3"
                                    >
                                        <div className="whitespace-normal">
                                            {h.deskripsi}
                                            {h.nomor_invoice && (
                                                <div className="text-xs text-muted-foreground">
                                                    #{h.nomor_invoice}
                                                </div>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell
                                        data-label="Nominal"
                                        className="p-3"
                                    >
                                        {formatRupiah(h.nominal)}
                                    </TableCell>
                                    <TableCell
                                        data-label="Jatuh tempo"
                                        className="p-3"
                                    >
                                        {formatTanggal(h.jatuh_tempo)}
                                    </TableCell>
                                    <TableCell
                                        data-label="Status"
                                        className="p-3"
                                    >
                                        {h.status === 'lunas' ? (
                                            <Status nada="baik">
                                                Lunas{' '}
                                                {formatTanggal(h.tanggal_lunas)}
                                            </Status>
                                        ) : h.jatuh_tempo < hari ? (
                                            <Status nada="buruk">
                                                Lewat tempo
                                            </Status>
                                        ) : (
                                            <Status nada="proses">
                                                Belum lunas
                                            </Status>
                                        )}
                                    </TableCell>
                                    <TableCell className="p-3">
                                        <div className="flex flex-wrap justify-end gap-2 md:flex-nowrap">
                                            {h.status !== 'lunas' && (
                                                <>
                                                    <AksiDialog
                                                        tombol="Lunasi"
                                                        judul="Lunasi hutang vendor"
                                                        keterangan={`${h.vendor.nama}, ${formatRupiah(h.nominal)}`}
                                                    >
                                                        {(tutup) => (
                                                            <Form
                                                                {...HutangVendorController.lunas.form(
                                                                    h.id,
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
                                                                                htmlFor={`akun-${h.id}`}
                                                                            >
                                                                                Akun
                                                                                kas
                                                                                atau
                                                                                bank
                                                                            </Label>
                                                                            <NativeSelect
                                                                                id={`akun-${h.id}`}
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
                                                                                htmlFor={`tanggal_lunas-${h.id}`}
                                                                            >
                                                                                Tanggal
                                                                                pelunasan
                                                                            </Label>
                                                                            <Input
                                                                                id={`tanggal_lunas-${h.id}`}
                                                                                name="tanggal_lunas"
                                                                                type="date"
                                                                                defaultValue={hariIni()}
                                                                                required
                                                                            />
                                                                            <InputError
                                                                                message={
                                                                                    errors.tanggal_lunas
                                                                                }
                                                                            />
                                                                        </div>
                                                                        <div className="grid gap-1.5">
                                                                            <Label
                                                                                htmlFor={`anggaran-${h.id}`}
                                                                            >
                                                                                RAB
                                                                                /
                                                                                Anggaran
                                                                                (opsional)
                                                                            </Label>
                                                                            <NativeSelect
                                                                                id={`anggaran-${h.id}`}
                                                                                name="anggaran_id"
                                                                                defaultValue=""
                                                                            >
                                                                                <option value="">
                                                                                    Otomatis
                                                                                    /
                                                                                    tanpa
                                                                                    RAB
                                                                                </option>
                                                                                {anggarans
                                                                                    .filter(
                                                                                        (
                                                                                            a,
                                                                                        ) =>
                                                                                            a.unit_id ===
                                                                                            h.unit_id,
                                                                                    )
                                                                                    .map(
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
                                                                                                    a.kategori
                                                                                                }
                                                                                            </option>
                                                                                        ),
                                                                                    )}
                                                                            </NativeSelect>
                                                                            <InputError
                                                                                message={
                                                                                    errors.anggaran_id
                                                                                }
                                                                            />
                                                                        </div>
                                                                        <Button
                                                                            disabled={
                                                                                processing
                                                                            }
                                                                        >
                                                                            Tandai
                                                                            lunas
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
                                                            setEditingId(h.id)
                                                        }
                                                    >
                                                        Ubah
                                                    </Button>
                                                </>
                                            )}
                                            {h.status !== 'lunas' && (
                                                <HapusDialog
                                                    form={HutangVendorController.destroy.form(
                                                        h.id,
                                                    )}
                                                    pesan={
                                                        'Hapus data hutang ini?'
                                                    }
                                                />
                                            )}
                                        </div>
                                    </TableCell>
                                </TableRow>
                            );
                        })}
                        {hutangs.length === 0 && (
                            <TableRow>
                                <TableCell
                                    className="p-3 text-muted-foreground"
                                    colSpan={7}
                                >
                                    {filter.cari || filter.status
                                        ? 'Tidak ada data yang cocok dengan filter.'
                                        : 'Belum ada hutang vendor.'}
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
HutangVendorIndex.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
        {
            title: 'Hutang Vendor',
            href: hutangIndex(),
        },
    ],
};
