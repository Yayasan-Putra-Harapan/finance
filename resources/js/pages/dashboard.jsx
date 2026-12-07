import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowDownRight, ArrowUpRight, ChevronRight } from 'lucide-react';
import {
    ArusKasChart,
    KategoriChart,
    StatusEwsChart,
} from '@/components/dashboard-charts';
import Heading from '@/components/heading';
import { PilihTahun } from '@/components/pilih-tahun';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn, formatRupiah, formatTanggal } from '@/lib/utils';
import { dashboard } from '@/routes';
import { index as anggaranIndex } from '@/routes/keuangan/anggaran';
import { index as hutangIndex } from '@/routes/keuangan/hutang-vendor';
import { index as penggajianIndex } from '@/routes/keuangan/penggajian';
import { index as transaksiIndex } from '@/routes/keuangan/transaksi';
import { dashboardEws } from '@/routes/keuangan/laporan';
import { index as tagihanSiswaIndex } from '@/routes/keuangan/tagihan-siswa';
import { index as unitsIndex } from '@/routes/keuangan/units';

export default function Dashboard({
    summary,
    serapan,
    kewajiban,
    transaksiTerbaru,
    arusKas,
    pengeluaranKategori,
    statusEws,
    tahun,
    daftarTahun,
    bulanan,
}) {
    const { notifications, auth } = usePage().props;
    const yayasan = summary.scope === 'yayasan';

    // Hal yang butuh tindakan; baris dengan nilai 0 tampil netral.
    const perhatian = yayasan
        ? [
              {
                  label: 'RAB berstatus kritis atau melebihi anggaran',
                  value: summary.unitKritisAtauMelebihi,
                  href: dashboardEws(),
                  urgent: true,
              },
              {
                  label: 'RAB menunggu persetujuan',
                  value: summary.rabMenungguPersetujuan,
                  href: anggaranIndex(),
              },
              {
                  label: 'Unit terdaftar',
                  value: summary.totalUnit,
                  href: auth.user.role === 'admin' ? unitsIndex() : null,
              },
          ]
        : [
              {
                  label: 'Kategori berstatus kritis atau melebihi anggaran',
                  value: summary.unitKritisAtauMelebihi,
                  href: dashboardEws(),
                  urgent: true,
              },
              {
                  label: 'Tagihan siswa belum lunas',
                  value: summary.tagihanBelumLunas,
                  href: tagihanSiswaIndex(),
              },
              {
                  label: 'RAB masih draft',
                  value: summary.rabDraft,
                  href: anggaranIndex(),
              },
          ];

    // Pimpinan Yayasan tidak punya akses ke halaman operasional, jadi barisnya tanpa tautan.
    const operasional = auth.user.role !== 'pimpinan_yayasan';
    const tagihan = [
        [
            'Tagihan siswa lewat jatuh tempo',
            kewajiban.tagihanLewat,
            tagihanSiswaIndex(),
        ],
        [
            'Hutang vendor lewat jatuh tempo',
            kewajiban.hutangLewat,
            hutangIndex(),
        ],
        ['Gaji belum dibayar', kewajiban.gajiBelumDibayar, penggajianIndex()],
    ];

    return (
        <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
            <Head title="Dashboard" />

            <div className="flex flex-wrap items-end justify-between gap-3">
                <Heading
                    title={`Halo, ${auth.user.name}`}
                    description={`Ringkasan keuangan ${yayasan ? 'seluruh unit yayasan' : (summary.unit ?? 'unit Anda')} ${bulanan ? 'bulan ini' : `tahun ${tahun}`}.`}
                />
                <PilihTahun tahun={tahun} daftar={daftarTahun} />
            </div>

            <div className="grid gap-4 lg:grid-cols-4">
                <Card className="gap-3 border-0 bg-sidebar text-sidebar-foreground lg:col-span-2">
                    <CardHeader>
                        <CardTitle className="text-sm font-medium text-sidebar-foreground/70">
                            {yayasan
                                ? 'Total saldo kas & bank'
                                : 'Saldo kas & bank unit'}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="tabular text-3xl font-bold tracking-tight md:text-4xl">
                        {formatRupiah(summary.totalSaldoKasBank)}
                    </CardContent>
                </Card>

                <Arus
                    title={
                        bulanan ? 'Pemasukan bulan ini' : `Pemasukan ${tahun}`
                    }
                    value={summary.totalPemasukanBulanIni}
                    sebelumnya={bulanan ? arusKas.at(-2)?.masuk : undefined}
                    icon={ArrowUpRight}
                    tone="masuk"
                />
                <Arus
                    title={
                        bulanan
                            ? 'Pengeluaran bulan ini'
                            : `Pengeluaran ${tahun}`
                    }
                    value={summary.totalPengeluaranBulanIni}
                    sebelumnya={bulanan ? arusKas.at(-2)?.keluar : undefined}
                    icon={ArrowDownRight}
                    tone="keluar"
                />
            </div>
            <div className="grid gap-4 lg:grid-cols-5">
                <Card className="min-w-0 lg:col-span-3">
                    <CardHeader>
                        <CardTitle>Arus kas {tahun}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ArusKasChart data={arusKas} />
                    </CardContent>
                </Card>
                <Card className="lg:col-span-2">
                    <CardHeader>
                        <CardTitle>Status anggaran (EWS)</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <StatusEwsChart jumlah={statusEws} />
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-4 lg:grid-cols-5">
                <Card className="lg:col-span-3">
                    <CardHeader>
                        <CardTitle>Perlu perhatian</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ul className="divide-y">
                            {perhatian.map((p) => {
                                const aktif = p.urgent && p.value > 0;
                                const isi = (
                                    <>
                                        <span className="text-sm">
                                            {p.label}
                                        </span>
                                        <span
                                            className={cn(
                                                'tabular ml-auto text-lg font-semibold',
                                                aktif
                                                    ? 'text-destructive'
                                                    : p.value === 0
                                                      ? 'text-muted-foreground'
                                                      : '',
                                            )}
                                        >
                                            {p.value}
                                        </span>
                                        {p.href && (
                                            <ChevronRight className="size-4 text-muted-foreground" />
                                        )}
                                    </>
                                );

                                return (
                                    <li key={p.label}>
                                        {p.href ? (
                                            <Link
                                                href={p.href}
                                                className="-mx-2 flex items-center gap-3 rounded-md px-2 py-3 hover:bg-muted"
                                            >
                                                {isi}
                                            </Link>
                                        ) : (
                                            <div className="flex items-center gap-3 py-3">
                                                {isi}
                                            </div>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    </CardContent>
                </Card>

                <Card className="lg:col-span-2">
                    <CardHeader>
                        <CardTitle>Notifikasi terbaru</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {notifications.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                Belum ada notifikasi. Peringatan anggaran dan
                                pengingat tagihan akan muncul di sini.
                            </p>
                        ) : (
                            <ul className="space-y-3">
                                {notifications.map((n) => (
                                    <li key={n.id} className="text-sm">
                                        <p>{n.data.message}</p>
                                        <p className="text-xs text-muted-foreground">
                                            {new Date(
                                                n.created_at,
                                            ).toLocaleString('id-ID')}
                                        </p>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-4 lg:grid-cols-5">
                <Card className="lg:col-span-3">
                    <CardHeader>
                        <CardTitle>
                            {yayasan
                                ? 'Serapan anggaran per unit'
                                : 'Serapan anggaran per kategori'}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {serapan.length === 0 && (
                            <p className="text-sm text-muted-foreground">
                                Belum ada RAB pengeluaran disetujui untuk
                                periode berjalan.
                            </p>
                        )}
                        {serapan.map((s) => {
                            const persen =
                                s.pagu > 0
                                    ? Math.round((s.realisasi / s.pagu) * 100)
                                    : 0;

                            return (
                                <div key={s.label}>
                                    <div className="flex items-baseline justify-between gap-3 text-sm">
                                        <span className="font-medium">
                                            {s.label}
                                        </span>
                                        <span
                                            className={cn(
                                                'tabular font-semibold',
                                                persen > 100 &&
                                                    'text-destructive',
                                            )}
                                        >
                                            {persen}%
                                        </span>
                                    </div>
                                    <div
                                        aria-hidden="true"
                                        className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted"
                                    >
                                        <div
                                            className={cn(
                                                'h-full',
                                                persen > 100
                                                    ? 'bg-destructive'
                                                    : 'bg-primary',
                                            )}
                                            style={{
                                                width: `${Math.min(persen, 100)}%`,
                                            }}
                                        />
                                    </div>
                                    <p className="tabular mt-1 text-xs text-muted-foreground">
                                        {formatRupiah(s.realisasi)} dari{' '}
                                        {formatRupiah(s.pagu)}
                                    </p>
                                </div>
                            );
                        })}
                    </CardContent>
                </Card>

                <Card className="lg:col-span-2">
                    <CardHeader>
                        <CardTitle>Tagihan dan kewajiban</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ul className="divide-y">
                            {tagihan.map(([label, data, href]) => {
                                const isi = (
                                    <>
                                        <span className="text-sm">
                                            {label}
                                            <span className="block text-xs text-muted-foreground">
                                                {data.jumlah} data
                                            </span>
                                        </span>
                                        <span className="tabular ml-auto text-sm font-semibold whitespace-nowrap">
                                            {formatRupiah(data.total)}
                                        </span>
                                    </>
                                );

                                return (
                                    <li key={label}>
                                        {operasional ? (
                                            <Link
                                                href={href}
                                                className="-mx-2 flex items-center gap-3 rounded-md px-2 py-3 hover:bg-muted"
                                            >
                                                {isi}
                                            </Link>
                                        ) : (
                                            <div className="flex items-center gap-3 py-3">
                                                {isi}
                                            </div>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-4 lg:grid-cols-5">
                <Card className="lg:col-span-2">
                    <CardHeader>
                        <CardTitle>Pengeluaran per kategori {tahun}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <KategoriChart data={pengeluaranKategori} />
                    </CardContent>
                </Card>
                <Card className="lg:col-span-3">
                    <CardHeader className="flex-row items-center justify-between">
                        <CardTitle>Transaksi terakhir</CardTitle>
                        {operasional && (
                            <Link
                                href={transaksiIndex()}
                                className="text-sm font-medium text-primary hover:underline"
                            >
                                Lihat semua
                            </Link>
                        )}
                    </CardHeader>
                    <CardContent>
                        {transaksiTerbaru.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                Belum ada transaksi.
                            </p>
                        ) : (
                            <ul className="divide-y">
                                {transaksiTerbaru.map((t) => (
                                    <li
                                        key={t.id}
                                        className="flex items-center justify-between gap-3 py-2.5 text-sm"
                                    >
                                        <span className="min-w-0">
                                            <span className="font-medium">
                                                {t.kategori}
                                            </span>
                                            <span className="block text-xs text-muted-foreground">
                                                {formatTanggal(t.tanggal)},{' '}
                                                {t.unit.nama}
                                            </span>
                                        </span>
                                        <span
                                            className={cn(
                                                'tabular font-semibold whitespace-nowrap',
                                                t.jenis === 'masuk'
                                                    ? 'text-emerald-700 dark:text-emerald-400'
                                                    : 'text-destructive',
                                            )}
                                        >
                                            {t.jenis === 'masuk' ? '+' : '-'}{' '}
                                            {formatRupiah(t.nominal)}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

function Arus({ title, value, sebelumnya, icon: Icon, tone }) {
    const masuk = tone === 'masuk';

    return (
        <Card className="gap-3 lg:col-span-1">
            <CardHeader className="flex-row items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                    {title}
                </CardTitle>
                <span
                    className={cn(
                        'flex size-7 items-center justify-center rounded-full',
                        masuk
                            ? 'bg-primary/10 text-primary'
                            : 'bg-destructive/10 text-destructive',
                    )}
                >
                    <Icon className="size-4" />
                </span>
            </CardHeader>
            <CardContent className="tabular text-2xl font-bold tracking-tight">
                {formatRupiah(value)}
                {sebelumnya !== undefined && (
                    <p className="mt-1 text-xs font-normal tracking-normal text-muted-foreground">
                        Bulan lalu {formatRupiah(sebelumnya)}
                        {sebelumnya > 0 &&
                            ` (${value >= sebelumnya ? '+' : '-'}${Math.round((Math.abs(value - sebelumnya) / sebelumnya) * 100)}%)`}
                    </p>
                )}
            </CardContent>
        </Card>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
    ],
};
