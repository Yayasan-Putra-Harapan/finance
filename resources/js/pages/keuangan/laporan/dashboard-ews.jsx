import { Head, Link, usePage } from '@inertiajs/react';
import { Download } from 'lucide-react';
import { useState } from 'react';
import { Sel, Tabel } from '@/components/data-page';
import { EwsBadge } from '@/components/ews-badge';
import { Donat, KartuGrafik, Meteran } from '@/components/grafik';
import Heading from '@/components/heading';
import { TombolCetak } from '@/components/lembar-cetak';
import { PilihTahun } from '@/components/pilih-tahun';
import { STATUS_ANGGARAN } from '@/components/status-anggaran';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TableCell, TableRow } from '@/components/ui/table';
import { UnitFilter } from '@/components/unit-filter';
import { cn, formatRupiah } from '@/lib/utils';
import { dashboard } from '@/routes';
import { dashboardEws } from '@/routes/keuangan/laporan';
import { index as transaksiIndex } from '@/routes/keuangan/transaksi';

const gaya = (status) => STATUS_ANGGARAN.find((s) => s.key === status);
const angka = (v, digit = 2) =>
    v.toLocaleString('id-ID', { maximumFractionDigits: digit });

export default function DashboardEws({
    anggarans,
    ringkasan,
    tanpaRab,
    units,
    filterUnitId,
    tahun,
    daftarTahun,
}) {
    const { auth } = usePage().props;
    // ?status= dari dashboard utama membuka halaman ini sudah tersaring.
    const [status, setStatus] = useState(() => {
        const s =
            typeof window === 'undefined'
                ? null
                : new URLSearchParams(window.location.search).get('status');

        return gaya(s) ? s : null;
    });

    const urutan = STATUS_ANGGARAN.map((s) => s.key);
    const baris = anggarans
        .filter((a) => !status || a.status_ews === status)
        .sort(
            (a, b) =>
                urutan.indexOf(a.status_ews) - urutan.indexOf(b.status_ews) ||
                b.rasio_serapan - a.rasio_serapan,
        );
    const jumlah = (k) => anggarans.reduce((n, a) => n + a[k], 0);
    const maks = Math.max(1.2, ...baris.map((a) => a.rasio_serapan));

    return (
        <div className="flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6">
            <Head title="Peringatan Anggaran" />

            <Heading
                title="Peringatan Anggaran (EWS)"
                actions={
                    <div className="flex flex-wrap items-center gap-2">
                        <TombolCetak />
                        <Button asChild variant="outline">
                            <a
                                href={`/keuangan/laporan/dashboard-ews/export?tahun=${tahun}${filterUnitId ? `&unit_id=${filterUnitId}` : ''}`}
                            >
                                <Download />
                                Unduh CSV
                            </a>
                        </Button>
                    </div>
                }
            />

            <div className="tanpa-cetak flex flex-wrap items-center gap-4">
                <UnitFilter units={units} value={filterUnitId} />
                <PilihTahun tahun={tahun} daftar={daftarTahun} />
            </div>

            {anggarans.length > 0 && (
                <div className="@container">
                    <div className="grid gap-6 @3xl:grid-cols-2">
                        <KartuGrafik judul="Status anggaran">
                            <Donat
                                label="Anggaran"
                                format={(v) => v}
                                singkat={(v) => v}
                                dipilih={status}
                                onPilih={setStatus}
                                data={STATUS_ANGGARAN.map((s) => ({
                                    key: s.key,
                                    nama: s.label,
                                    ikon: s.ikon,
                                    warna: s.warna,
                                    nilai: ringkasan[s.key] ?? 0,
                                }))}
                            />
                        </KartuGrafik>
                        <KartuGrafik judul="Pemakaian seluruh pagu">
                            <Meteran
                                nilai={jumlah('realisasi')}
                                batas={jumlah('pagu')}
                                warna={
                                    jumlah('realisasi') > jumlah('pagu')
                                        ? 'var(--viz-bahaya)'
                                        : undefined
                                }
                            />
                        </KartuGrafik>
                    </div>
                </div>
            )}

            {tanpaRab.jumlah > 0 && (
                <div
                    role="alert"
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-waspada/50 bg-waspada/10 p-4"
                >
                    <p className="max-w-prose">
                        {tanpaRab.jumlah} pengeluaran senilai{' '}
                        {formatRupiah(tanpaRab.total)} tanpa RAB, jadi tidak
                        ikut dihitung di sini.
                    </p>
                    {auth.user.role !== 'pimpinan_yayasan' && (
                        <Button asChild variant="outline">
                            <Link
                                href={transaksiIndex({
                                    query: {
                                        rab: 'tanpa',
                                        jenis: 'keluar',
                                        dari: `${tahun}-01-01`,
                                        sampai: `${tahun}-12-31`,
                                        ...(filterUnitId && {
                                            unit_id: filterUnitId,
                                        }),
                                    },
                                })}
                            >
                                Lihat daftarnya
                            </Link>
                        </Button>
                    )}
                </div>
            )}

            <Tabel
                kolom={[
                    'Anggaran',
                    'Pemakaian',
                    'Perkiraan dari pagu',
                    'Status',
                ]}
                kosong={
                    status
                        ? 'Tidak ada anggaran dengan status ini.'
                        : `Belum ada RAB pengeluaran yang disetujui pada ${tahun}.`
                }
            >
                {baris.map((a) => {
                    const persen =
                        a.pagu > 0 ? (a.realisasi / a.pagu) * 100 : 0;

                    return (
                        <TableRow key={a.id} className="align-top">
                            <Sel
                                label="Anggaran"
                                rincian={[units.length > 1 && a.unit]}
                            >
                                {a.kategori}
                            </Sel>
                            <TableCell
                                data-label="Pemakaian"
                                className="sel-batang tabular min-w-60 whitespace-normal"
                            >
                                <div>
                                    <div className="font-semibold">
                                        {formatRupiah(a.realisasi)} (
                                        {Math.round(persen)}%)
                                    </div>
                                    <div
                                        aria-hidden="true"
                                        className="my-1.5 h-2.5 min-w-40 overflow-hidden rounded-full bg-muted"
                                    >
                                        <div
                                            className={cn(
                                                'h-full rounded-full',
                                                gaya(a.status_ews)?.batang,
                                            )}
                                            style={{
                                                width: `${Math.min(persen, 100)}%`,
                                            }}
                                        />
                                    </div>
                                    <div className="text-sm text-muted-foreground">
                                        dari pagu {formatRupiah(a.pagu)}
                                    </div>
                                </div>
                            </TableCell>
                            <Sel
                                label="Perkiraan dari pagu"
                                className="tabular"
                                rincian={[
                                    a.rasio_proyeksi === null
                                        ? 'Riwayat kurang dari 6 bulan'
                                        : null,
                                ]}
                            >
                                {a.rasio_proyeksi === null
                                    ? '-'
                                    : `${angka(a.rasio_proyeksi * 100, 1)}%`}
                            </Sel>
                            <TableCell data-label="Status">
                                <EwsBadge status={a.status_ews} />
                            </TableCell>
                        </TableRow>
                    );
                })}
            </Tabel>

            {baris.length > 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">
                            Kecepatan pemakaian anggaran
                        </CardTitle>
                        <p className="flex items-center gap-2">
                            <span
                                aria-hidden="true"
                                className="h-5 w-0.5 bg-foreground"
                            />
                            Garis ini berarti sesuai jadwal. Batang yang lewat
                            berarti terlalu cepat.
                        </p>
                    </CardHeader>
                    <CardContent>
                        <ul className="space-y-4">
                            {baris.map((a) => (
                                <li key={a.id}>
                                    <p className="flex flex-wrap justify-between gap-x-4">
                                        <span>
                                            <span className="font-semibold">
                                                {a.kategori}
                                            </span>
                                            {units.length > 1 && ` ${a.unit}`}
                                        </span>
                                        <span className="tabular">
                                            {angka(a.rasio_serapan)} kali jadwal
                                        </span>
                                    </p>
                                    <div
                                        aria-hidden="true"
                                        className="relative mt-1.5 h-3 rounded-full bg-muted"
                                    >
                                        <div
                                            className={cn(
                                                'h-full rounded-full',
                                                gaya(a.status_ews)?.batang,
                                            )}
                                            style={{
                                                width: `${(a.rasio_serapan / maks) * 100}%`,
                                            }}
                                        />
                                        <span
                                            className="absolute -inset-y-1 w-0.5 bg-foreground"
                                            style={{ left: `${100 / maks}%` }}
                                        />
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}

DashboardEws.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Peringatan Anggaran', href: dashboardEws() },
    ],
};
