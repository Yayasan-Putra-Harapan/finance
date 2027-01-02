import { Head, usePage } from '@inertiajs/react';
import { Clock, FileCheck2 } from 'lucide-react';
import AnggaranController from '@/actions/App/Http/Controllers/Keuangan/AnggaranController';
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
import { EwsBadge } from '@/components/ews-badge';
import { FilterDaftar } from '@/components/filter-daftar';
import { Meteran } from '@/components/grafik';
import Heading from '@/components/heading';
import {
    IsianPilih,
    IsianRupiah,
    IsianTeks,
    IsianUnit,
} from '@/components/isian';
import { Pagination } from '@/components/pagination';
import { STATUS_ANGGARAN } from '@/components/status-anggaran';
import { TableCell, TableRow } from '@/components/ui/table';
import { cn, formatRupiah, formatTanggal, hariIni } from '@/lib/utils';
import { dashboard } from '@/routes';
import { index as anggaranIndex } from '@/routes/keuangan/anggaran';

const STATUS_RAB = {
    draft: ['Draft', 'netral'],
    diajukan: ['Menunggu persetujuan', 'proses'],
    disetujui: ['Disetujui', 'baik'],
    ditolak: ['Ditolak', 'buruk'],
};

export default function AnggaranIndex({
    anggarans: halaman,
    ringkasan,
    filter,
    units,
    filterUnitId,
    daftarTahun,
}) {
    const { auth } = usePage().props;
    const menyusun = ['admin', 'bendahara_unit'].includes(auth.user.role);
    const memutuskan = auth.user.role === 'pimpinan_yayasan';
    const tahun = hariIni().slice(0, 4);
    const { pagu, realisasi, menunggu } = ringkasan;

    return (
        <div className="flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6">
            <Head title="RAB / Anggaran" />

            <Heading title="Rencana Anggaran Biaya (RAB)" />

            {menyusun && (
                <BarisTambah>
                    <FormTambah
                        judul="Susun RAB"
                        tombol="Simpan RAB"
                        form={AnggaranController.store.form()}
                    >
                        {({ errors }) => (
                            <>
                                <IsianUnit
                                    units={units}
                                    defaultValue={filterUnitId ?? ''}
                                    error={errors.unit_id}
                                />
                                <IsianPilih
                                    label="Jenis"
                                    name="jenis"
                                    defaultValue="pengeluaran"
                                    items={[
                                        ['pengeluaran', 'Pengeluaran'],
                                        ['pemasukan', 'Pemasukan'],
                                    ]}
                                    error={errors.jenis}
                                />
                                <IsianRab errors={errors} tahun={tahun} />
                            </>
                        )}
                    </FormTambah>
                </BarisTambah>
            )}

            <FilterDaftar
                units={units}
                unitId={filterUnitId}
                filter={filter}
                status={Object.fromEntries(
                    Object.entries(STATUS_RAB).map(([k, [l]]) => [k, l]),
                )}
                contoh="Cari kategori RAB"
                daftarTahun={daftarTahun}
            />

            <section className="@container grid gap-3">
                <h2 className="text-lg font-semibold">
                    Ringkasan{' '}
                    {filter.tahun ? `tahun ${filter.tahun}` : 'semua tahun'}
                </h2>
                <div className="grid items-stretch gap-3 @3xl:grid-cols-[20rem_1fr]">
                    {pagu > 0 && (
                        <div className="flex items-center justify-center rounded-xl border bg-card p-5">
                            <Meteran
                                nilai={realisasi}
                                batas={pagu}
                                rinci={false}
                                warna={
                                    realisasi > pagu
                                        ? 'var(--viz-bahaya)'
                                        : undefined
                                }
                            />
                        </div>
                    )}
                    <Ringkasan
                        items={[
                            {
                                label: 'Pagu pengeluaran disetujui',
                                value: formatRupiah(pagu),
                                nada: 'saldo',
                                ikon: FileCheck2,
                            },
                            {
                                label: 'Sudah terpakai',
                                value: formatRupiah(realisasi),
                                nada: 'keluar',
                            },
                            {
                                label:
                                    realisasi > pagu ? 'Melewati pagu' : 'Sisa',
                                value: formatRupiah(Math.abs(pagu - realisasi)),
                                nada: realisasi > pagu ? 'bahaya' : 'beres',
                            },
                            {
                                label: 'Menunggu persetujuan',
                                value: menunggu,
                                nada: menunggu > 0 ? 'waspada' : 'netral',
                                ikon: Clock,
                            },
                        ]}
                    />
                </div>
            </section>

            <Tabel
                kolom={['Anggaran', 'Pagu dan pemakaian', 'Status', 'Aksi']}
                kosong={
                    filter.cari || filter.status || filter.tahun
                        ? 'Tidak ada RAB yang cocok dengan saringan.'
                        : 'Belum ada RAB.'
                }
            >
                {halaman.data.map((a) => (
                    <TableRow key={a.id} className="align-top">
                        <Sel
                            label="Anggaran"
                            className="min-w-56"
                            rincian={[
                                units.length > 1 && a.unit.nama,
                                `${formatTanggal(a.periode_mulai)} - ${formatTanggal(a.periode_selesai)}`,
                                a.jenis === 'pemasukan' && 'Target pemasukan',
                                a.catatan,
                            ]}
                        >
                            {a.kategori}
                        </Sel>
                        <Pemakaian data={a} />
                        <TableCell
                            data-label="Status"
                            className="whitespace-normal"
                        >
                            <div className="flex flex-col items-start gap-1.5">
                                <Status nada={STATUS_RAB[a.status]?.[1]}>
                                    {STATUS_RAB[a.status]?.[0] ?? a.status}
                                </Status>
                                {a.jenis === 'pengeluaran' &&
                                    a.status === 'disetujui' && (
                                        <EwsBadge status={a.status_ews} />
                                    )}
                                {a.status === 'ditolak' &&
                                    a.alasan_penolakan && (
                                        <p className="max-w-60 text-sm">
                                            Alasan: {a.alasan_penolakan}
                                        </p>
                                    )}
                            </div>
                        </TableCell>
                        <SelAksi>
                            {a.status === 'draft' && menyusun && (
                                <FormDialog
                                    tombol="Ajukan"
                                    variant="default"
                                    judul={`Ajukan RAB ${a.kategori}?`}
                                    keterangan={`Pagu ${formatRupiah(a.pagu)}. Setelah diajukan, RAB tidak bisa diubah sampai diputuskan Pimpinan Yayasan.`}
                                    form={AnggaranController.ajukan.form(a.id)}
                                    simpan="Ya, ajukan"
                                />
                            )}
                            {a.status === 'diajukan' && memutuskan && (
                                <>
                                    <FormDialog
                                        tombol="Setujui"
                                        variant="default"
                                        judul={`Setujui RAB ${a.kategori}?`}
                                        keterangan={`${a.unit.nama}, pagu ${formatRupiah(a.pagu)}.`}
                                        form={AnggaranController.approve.form(
                                            a.id,
                                        )}
                                        simpan="Ya, setujui"
                                    />
                                    <FormDialog
                                        tombol="Tolak"
                                        judul={`Tolak RAB ${a.kategori}`}
                                        keterangan={`${a.unit.nama}, pagu ${formatRupiah(a.pagu)}. Alasan ini dibaca bendahara untuk memperbaiki RAB.`}
                                        form={AnggaranController.reject.form(
                                            a.id,
                                        )}
                                        simpan="Tolak RAB"
                                        bahaya
                                    >
                                        {({ errors }) => (
                                            <IsianTeks
                                                label="Alasan penolakan"
                                                name="alasan_penolakan"
                                                maxLength={1000}
                                                error={errors.alasan_penolakan}
                                            />
                                        )}
                                    </FormDialog>
                                </>
                            )}
                            {['draft', 'ditolak'].includes(a.status) &&
                                menyusun && (
                                    <>
                                        <FormDialog
                                            tombol="Ubah"
                                            judul={`Ubah RAB ${a.kategori}`}
                                            keterangan={
                                                a.status === 'ditolak'
                                                    ? 'Setelah disimpan, RAB kembali menjadi draft dan bisa diajukan lagi.'
                                                    : undefined
                                            }
                                            form={AnggaranController.update.form(
                                                a.id,
                                            )}
                                        >
                                            {({ errors }) => (
                                                <IsianRab
                                                    errors={errors}
                                                    awal={a}
                                                />
                                            )}
                                        </FormDialog>
                                        <HapusDialog
                                            form={AnggaranController.destroy.form(
                                                a.id,
                                            )}
                                            pesan={`Hapus RAB ${a.kategori}?`}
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

/** Isian yang sama untuk menyusun dan mengubah RAB; periode awalnya satu tahun berjalan. */
function IsianRab({ errors, awal, tahun }) {
    return (
        <>
            <IsianTeks
                label="Kategori"
                name="kategori"
                placeholder="Contoh: Operasional"
                defaultValue={awal?.kategori}
                error={errors.kategori}
            />
            <IsianRupiah
                label="Pagu (batas anggaran)"
                name="pagu"
                defaultValue={awal?.pagu}
                error={errors.pagu}
            />
            <IsianTeks
                label="Mulai berlaku"
                name="periode_mulai"
                type="date"
                defaultValue={
                    awal?.periode_mulai.slice(0, 10) ?? `${tahun}-01-01`
                }
                error={errors.periode_mulai}
            />
            <IsianTeks
                label="Sampai"
                name="periode_selesai"
                type="date"
                defaultValue={
                    awal?.periode_selesai.slice(0, 10) ?? `${tahun}-12-31`
                }
                error={errors.periode_selesai}
            />
            <IsianTeks
                label="Catatan"
                name="catatan"
                opsional
                defaultValue={awal?.catatan ?? ''}
                error={errors.catatan}
            />
        </>
    );
}

function Pemakaian({ data: a }) {
    const persen = Number(a.pagu) > 0 ? (a.realisasi / a.pagu) * 100 : 0;
    const warna =
        a.jenis === 'pengeluaran'
            ? STATUS_ANGGARAN.find((s) => s.key === a.status_ews)?.batang
            : undefined;

    return (
        <TableCell
            data-label="Pagu"
            className="sel-batang tabular min-w-56 whitespace-normal"
        >
            <div>
                <div className="font-semibold">{formatRupiah(a.pagu)}</div>
                {a.status === 'disetujui' && (
                    <>
                        <div
                            aria-hidden="true"
                            className="my-1.5 h-2.5 min-w-40 overflow-hidden rounded-full bg-muted"
                        >
                            <div
                                className={cn(
                                    'h-full rounded-full',
                                    warna ?? 'bg-primary',
                                )}
                                style={{ width: `${Math.min(persen, 100)}%` }}
                            />
                        </div>
                        <div className="text-sm text-muted-foreground">
                            {a.jenis === 'pengeluaran'
                                ? 'Terpakai'
                                : 'Tercapai'}{' '}
                            {formatRupiah(a.realisasi)} ({Math.round(persen)}%)
                        </div>
                    </>
                )}
            </div>
        </TableCell>
    );
}

AnggaranIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'RAB / Anggaran', href: anggaranIndex() },
    ],
};
