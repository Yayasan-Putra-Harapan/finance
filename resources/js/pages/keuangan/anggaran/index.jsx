import { Form, Head, usePage } from '@inertiajs/react';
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
import AnggaranController from '@/actions/App/Http/Controllers/Keuangan/AnggaranController';
import { FilterDaftar } from '@/components/filter-daftar';
import { Pagination } from '@/components/pagination';
import { EwsBadge } from '@/components/ews-badge';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { formatRupiah, formatTanggal } from '@/lib/utils';
import {
    AksiDialog,
    FormPanel,
    Ringkasan,
    Status,
    HapusDialog,
} from '@/components/data-page';
import { dashboard } from '@/routes';
import { index as anggaranIndex } from '@/routes/keuangan/anggaran';
const STATUS_LABEL = {
    draft: 'Draft',
    diajukan: 'Diajukan',
    disetujui: 'Disetujui',
    ditolak: 'Ditolak',
};
export default function AnggaranIndex({
    anggarans: halaman,
    ringkasan,
    filter,
    units,
    filterUnitId,
}) {
    const { auth } = usePage().props;
    const role = auth.user.role;
    const [editingId, setEditingId] = useState(null);
    const anggarans = halaman.data;
    const { pagu, realisasi, menunggu } = ringkasan;
    return (
        <div className="flex flex-1 flex-col gap-6 p-4">
            <Head title="RAB / Anggaran" />

            <Heading
                title="Rencana Anggaran Biaya (RAB)"
                description="Susun dan kelola anggaran pemasukan & pengeluaran per unit."
            />

            <FilterDaftar
                units={units}
                unitId={filterUnitId}
                filter={filter}
                status={STATUS_LABEL}
                contoh="Kategori RAB"
            />

            <Ringkasan
                items={[
                    {
                        label: 'Pagu pengeluaran disetujui',
                        value: formatRupiah(pagu),
                    },
                    {
                        label: 'Realisasi',
                        value: formatRupiah(realisasi),
                        keterangan:
                            pagu > 0
                                ? `${Math.round((realisasi / pagu) * 100)}% dari pagu`
                                : undefined,
                    },
                    {
                        label: 'Sisa pagu',
                        value: formatRupiah(pagu - realisasi),
                        bahaya: realisasi > pagu,
                    },
                    {
                        label: 'Menunggu persetujuan',
                        value: menunggu,
                        keterangan: 'RAB berstatus diajukan',
                    },
                ]}
            />

            {(role === 'admin' || role === 'bendahara_unit') && (
                <FormPanel judul="Tambah RAB">
                    <Form
                        {...AnggaranController.store.form()}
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
                                            <option
                                                key={unit.id}
                                                value={unit.id}
                                            >
                                                {unit.nama}
                                            </option>
                                        ))}
                                    </NativeSelect>
                                    <InputError message={errors.unit_id} />
                                </div>
                                <div className="grid gap-1.5">
                                    <Label
                                        className="text-sm font-medium"
                                        htmlFor="jenis"
                                    >
                                        Jenis
                                    </Label>
                                    <NativeSelect
                                        id="jenis"
                                        name="jenis"
                                        defaultValue="pengeluaran"
                                        required
                                    >
                                        <option value="pemasukan">
                                            Pemasukan
                                        </option>
                                        <option value="pengeluaran">
                                            Pengeluaran
                                        </option>
                                    </NativeSelect>
                                </div>
                                <div className="grid gap-1.5">
                                    <Label
                                        className="text-sm font-medium"
                                        htmlFor="kategori"
                                    >
                                        Kategori
                                    </Label>
                                    <Input
                                        id="kategori"
                                        name="kategori"
                                        placeholder="SPP / Operasional / Gaji"
                                        required
                                    />
                                    <InputError message={errors.kategori} />
                                </div>
                                <div className="grid gap-1.5">
                                    <Label
                                        className="text-sm font-medium"
                                        htmlFor="pagu"
                                    >
                                        Pagu
                                    </Label>
                                    <Input
                                        id="pagu"
                                        name="pagu"
                                        type="number"
                                        min={0}
                                        step="0.01"
                                        required
                                    />
                                    <InputError message={errors.pagu} />
                                </div>
                                <div className="grid gap-1.5">
                                    <Label
                                        className="text-sm font-medium"
                                        htmlFor="periode_mulai"
                                    >
                                        Periode Mulai
                                    </Label>
                                    <Input
                                        id="periode_mulai"
                                        name="periode_mulai"
                                        type="date"
                                        required
                                    />
                                    <InputError
                                        message={errors.periode_mulai}
                                    />
                                </div>
                                <div className="grid gap-1.5">
                                    <Label
                                        className="text-sm font-medium"
                                        htmlFor="periode_selesai"
                                    >
                                        Periode Selesai
                                    </Label>
                                    <Input
                                        id="periode_selesai"
                                        name="periode_selesai"
                                        type="date"
                                        required
                                    />
                                    <InputError
                                        message={errors.periode_selesai}
                                    />
                                </div>
                                <div className="grid gap-1.5 md:col-span-2">
                                    <Label
                                        className="text-sm font-medium"
                                        htmlFor="catatan"
                                    >
                                        Catatan
                                    </Label>
                                    <Input
                                        id="catatan"
                                        name="catatan"
                                        placeholder="opsional"
                                    />
                                </div>
                                <div className="flex items-end">
                                    <Button
                                        disabled={processing}
                                        className="w-full"
                                    >
                                        Tambah RAB
                                    </Button>
                                </div>
                            </>
                        )}
                    </Form>
                </FormPanel>
            )}

            <div className="overflow-x-auto rounded-lg border bg-card">
                <Table className="tabel-kartu w-full text-sm">
                    <TableHeader className="bg-muted/50 text-left">
                        <TableRow>
                            <TableHead className="p-3 font-medium">
                                Unit
                            </TableHead>
                            <TableHead className="p-3 font-medium">
                                Kategori
                            </TableHead>
                            <TableHead className="p-3 font-medium">
                                Periode
                            </TableHead>
                            <TableHead className="p-3 font-medium">
                                Pagu
                            </TableHead>
                            <TableHead className="p-3 font-medium">
                                Realisasi
                            </TableHead>
                            <TableHead className="p-3 font-medium">
                                Status RAB
                            </TableHead>
                            <TableHead className="p-3 font-medium">
                                EWS
                            </TableHead>
                            <TableHead className="p-3 font-medium">
                                Aksi
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {anggarans.map((a) =>
                            editingId === a.id ? (
                                <TableRow
                                    key={a.id}
                                    className="border-t bg-muted/30"
                                >
                                    <TableCell colSpan={8} className="p-3">
                                        <Form
                                            {...AnggaranController.update.form(
                                                a.id,
                                            )}
                                            onSuccess={() => setEditingId(null)}
                                            className="grid grid-cols-1 gap-3 md:grid-cols-4"
                                        >
                                            {({ processing, errors }) => (
                                                <>
                                                    <Input
                                                        name="kategori"
                                                        aria-label="Kategori"
                                                        defaultValue={
                                                            a.kategori
                                                        }
                                                        required
                                                    />
                                                    <Input
                                                        name="pagu"
                                                        aria-label="Pagu"
                                                        type="number"
                                                        min={0}
                                                        step="0.01"
                                                        defaultValue={a.pagu}
                                                        required
                                                    />
                                                    <Input
                                                        name="periode_mulai"
                                                        aria-label="Periode mulai"
                                                        type="date"
                                                        defaultValue={
                                                            a.periode_mulai
                                                        }
                                                        required
                                                    />
                                                    <Input
                                                        name="periode_selesai"
                                                        aria-label="Periode selesai"
                                                        type="date"
                                                        defaultValue={
                                                            a.periode_selesai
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
                            ) : (
                                <TableRow
                                    key={a.id}
                                    className="border-t align-top"
                                >
                                    <TableCell
                                        data-label="Unit"
                                        className="max-w-36 p-3 whitespace-normal"
                                    >
                                        {a.unit.nama}
                                    </TableCell>
                                    <TableCell
                                        data-label="Kategori"
                                        className="p-3"
                                    >
                                        <div>
                                            {a.kategori}
                                            <div className="text-xs text-muted-foreground capitalize">
                                                {a.jenis}
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell
                                        data-label="Periode"
                                        className="p-3 text-xs"
                                    >
                                        <div>
                                            {formatTanggal(a.periode_mulai)}
                                            <div className="text-muted-foreground">
                                                s.d.{' '}
                                                {formatTanggal(
                                                    a.periode_selesai,
                                                )}
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell
                                        data-label="Pagu"
                                        className="p-3"
                                    >
                                        {formatRupiah(a.pagu)}
                                    </TableCell>
                                    <TableCell
                                        data-label="Realisasi"
                                        className="p-3"
                                    >
                                        <div>
                                            {formatRupiah(a.realisasi)}
                                            {Number(a.pagu) > 0 && (
                                                <div className="text-xs text-muted-foreground">
                                                    {Math.round(
                                                        (a.realisasi / a.pagu) *
                                                            100,
                                                    )}
                                                    % dari pagu
                                                </div>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell
                                        data-label="Status RAB"
                                        className="p-3"
                                    >
                                        <Status
                                            nada={
                                                {
                                                    disetujui: 'baik',
                                                    diajukan: 'proses',
                                                    ditolak: 'buruk',
                                                }[a.status]
                                            }
                                        >
                                            {STATUS_LABEL[a.status] ?? a.status}
                                        </Status>
                                        {a.alasan_penolakan && (
                                            <div className="mt-1 max-w-48 text-xs whitespace-normal text-muted-foreground">
                                                {a.alasan_penolakan}
                                            </div>
                                        )}
                                    </TableCell>
                                    <TableCell data-label="EWS" className="p-3">
                                        {a.jenis === 'pengeluaran' &&
                                            a.status === 'disetujui' && (
                                                <EwsBadge
                                                    status={a.status_ews}
                                                />
                                            )}
                                    </TableCell>
                                    <TableCell className="p-3">
                                        <div className="flex justify-end gap-2">
                                            {a.status === 'draft' &&
                                                (role === 'admin' ||
                                                    role ===
                                                        'bendahara_unit') && (
                                                    <Form
                                                        {...AnggaranController.ajukan.form(
                                                            a.id,
                                                        )}
                                                    >
                                                        {({ processing }) => (
                                                            <Button
                                                                size="sm"
                                                                disabled={
                                                                    processing
                                                                }
                                                            >
                                                                Ajukan
                                                            </Button>
                                                        )}
                                                    </Form>
                                                )}
                                            {a.status === 'diajukan' &&
                                                role === 'pimpinan_yayasan' && (
                                                    <div className="flex gap-2">
                                                        <Form
                                                            {...AnggaranController.approve.form(
                                                                a.id,
                                                            )}
                                                        >
                                                            {({
                                                                processing,
                                                            }) => (
                                                                <Button
                                                                    size="sm"
                                                                    disabled={
                                                                        processing
                                                                    }
                                                                >
                                                                    Setujui
                                                                </Button>
                                                            )}
                                                        </Form>
                                                        <AksiDialog
                                                            tombol="Tolak"
                                                            variant="outline"
                                                            judul="Tolak RAB"
                                                            keterangan={`${a.kategori}, ${a.unit.nama}. Alasan ini dibaca bendahara untuk merevisi RAB.`}
                                                        >
                                                            {(tutup) => (
                                                                <Form
                                                                    {...AnggaranController.reject.form(
                                                                        a.id,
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
                                                                                    htmlFor={`alasan-${a.id}`}
                                                                                >
                                                                                    Alasan
                                                                                    penolakan
                                                                                </Label>
                                                                                <Input
                                                                                    id={`alasan-${a.id}`}
                                                                                    name="alasan_penolakan"
                                                                                    maxLength={
                                                                                        1000
                                                                                    }
                                                                                    required
                                                                                />
                                                                                <InputError
                                                                                    message={
                                                                                        errors.alasan_penolakan
                                                                                    }
                                                                                />
                                                                            </div>
                                                                            <Button
                                                                                variant="destructive"
                                                                                disabled={
                                                                                    processing
                                                                                }
                                                                            >
                                                                                Tolak
                                                                                RAB
                                                                            </Button>
                                                                        </>
                                                                    )}
                                                                </Form>
                                                            )}
                                                        </AksiDialog>
                                                    </div>
                                                )}
                                            {['draft', 'ditolak'].includes(
                                                a.status,
                                            ) &&
                                                (role === 'admin' ||
                                                    role ===
                                                        'bendahara_unit') && (
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={() =>
                                                            setEditingId(a.id)
                                                        }
                                                    >
                                                        Ubah
                                                    </Button>
                                                )}
                                            {['draft', 'ditolak'].includes(
                                                a.status,
                                            ) &&
                                                (role === 'admin' ||
                                                    role ===
                                                        'bendahara_unit') && (
                                                    <HapusDialog
                                                        form={AnggaranController.destroy.form(
                                                            a.id,
                                                        )}
                                                        pesan={`Hapus RAB ${a.kategori}?`}
                                                    />
                                                )}
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ),
                        )}
                        {anggarans.length === 0 && (
                            <TableRow>
                                <TableCell
                                    className="p-3 text-muted-foreground"
                                    colSpan={8}
                                >
                                    {filter.cari || filter.status
                                        ? 'Tidak ada data yang cocok dengan filter.'
                                        : 'Belum ada RAB.'}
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
AnggaranIndex.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
        {
            title: 'RAB / Anggaran',
            href: anggaranIndex(),
        },
    ],
};
