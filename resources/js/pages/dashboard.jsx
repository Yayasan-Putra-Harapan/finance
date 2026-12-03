import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowDownRight, ArrowUpRight, ChevronRight } from 'lucide-react';
import Heading from '@/components/heading';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn, formatRupiah } from '@/lib/utils';
import { dashboard } from '@/routes';
import { index as anggaranIndex } from '@/routes/keuangan/anggaran';
import { dashboardEws } from '@/routes/keuangan/laporan';
import { index as tagihanSiswaIndex } from '@/routes/keuangan/tagihan-siswa';
import { index as unitsIndex } from '@/routes/keuangan/units';

export default function Dashboard({ summary }) {
    const { notifications, auth } = usePage().props;
    const yayasan = summary.scope === 'yayasan';

    // Hal yang butuh tindakan; baris dengan nilai 0 tampil netral.
    const perhatian = yayasan
        ? [
              {
                  label: 'Unit berstatus kritis atau melebihi anggaran',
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

    return (
        <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
            <Head title="Dashboard" />

            <Heading
                title={`Halo, ${auth.user.name}`}
                description={
                    yayasan
                        ? 'Ringkasan keuangan seluruh unit yayasan bulan ini.'
                        : `Ringkasan keuangan ${summary.unit ?? 'unit Anda'} bulan ini.`
                }
            />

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
                    title="Pemasukan bulan ini"
                    value={summary.totalPemasukanBulanIni}
                    icon={ArrowUpRight}
                    tone="masuk"
                />
                <Arus
                    title="Pengeluaran bulan ini"
                    value={summary.totalPengeluaranBulanIni}
                    icon={ArrowDownRight}
                    tone="keluar"
                />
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
        </div>
    );
}

function Arus({ title, value, icon: Icon, tone }) {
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
