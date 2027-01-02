import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Banknote,
    CalendarClock,
    ChartColumn,
    CreditCard,
    FileClock,
    FilePen,
    FilePlus2,
    FileText,
    FileWarning,
    HandCoins,
    ReceiptText,
    ArrowDownLeft,
    ArrowUpRight,
} from 'lucide-react';
import { ArusKas } from '@/components/dashboard/arus-kas';
import { KondisiAnggaran } from '@/components/dashboard/kondisi-anggaran';
import { Tugas } from '@/components/dashboard/tugas';
import { Ringkasan } from '@/components/data-page';
import { bagian, Donat, KartuGrafik } from '@/components/grafik';
import Heading from '@/components/heading';
import { PilihTahun } from '@/components/pilih-tahun';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn, formatRupiah, formatTanggal, rupiahSingkat } from '@/lib/utils';
import { dashboard } from '@/routes';
import { index as anggaranIndex } from '@/routes/keuangan/anggaran';
import { index as hutangIndex } from '@/routes/keuangan/hutang-vendor';
import {
    dashboardEws,
    konsolidasi,
    pilihUnit,
} from '@/routes/keuangan/laporan';
import { readAll } from '@/routes/keuangan/notifications';
import { index as penggajianIndex } from '@/routes/keuangan/penggajian';
import { index as tagihanSiswaIndex } from '@/routes/keuangan/tagihan-siswa';
import { index as transaksiIndex } from '@/routes/keuangan/transaksi';

const salam = () => {
    const jam = new Date().getHours();

    if (jam < 4 || jam >= 18) {
        return 'Selamat malam';
    }

    return jam < 11
        ? 'Selamat pagi'
        : jam < 15
          ? 'Selamat siang'
          : 'Selamat sore';
};

const tanggalLengkap = () =>
    new Date().toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });

export default function Dashboard({
    summary,
    anggaranBerjalan,
    kewajiban,
    transaksiTerbaru,
    arusKas,
    pengeluaranKategori,
    tahun,
    daftarTahun,
    bulanan,
}) {
    const { notifications, auth } = usePage().props;
    const yayasan = summary.scope === 'yayasan';
    const peran = auth.user.role;
    // Pimpinan Yayasan tidak punya akses ke halaman operasional.
    const operasional = peran !== 'pimpinan_yayasan';
    const menyusunRab = ['admin', 'bendahara_unit'].includes(peran);

    const tugas = daftarTugas({
        summary,
        anggaranBerjalan,
        kewajiban,
        tahun,
        bulanan,
        peran,
        operasional,
        menyusunRab,
    });

    return (
        <div className="flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6">
            <Head title="Dashboard" />

            <Heading
                title={`${salam()}, ${auth.user.name}`}
                description={tanggalLengkap()}
                actions={<PilihTahun tahun={tahun} daftar={daftarTahun} />}
            />

            {/* Susunan mengikuti lebar isi dalam rem, jadi ikut menyesuaikan saat tulisan diperbesar. */}
            <div className="@container flex flex-col gap-4 md:gap-6">
                <Keuangan
                    summary={summary}
                    yayasan={yayasan}
                    bulanan={bulanan}
                    tahun={tahun}
                    bulanLalu={bulanan ? arusKas.at(-2) : undefined}
                />

                <JalanPintas
                    operasional={operasional}
                    menyusunRab={menyusunRab}
                    yayasan={yayasan}
                />

                <div className="grid items-start gap-4 md:gap-6 @4xl:grid-cols-5">
                    <div className="grid min-w-0 grid-cols-1 gap-4 md:gap-6 @4xl:col-span-2">
                        <Tugas items={tugas} />
                        {notifications.length > 0 && (
                            <Pemberitahuan data={notifications} />
                        )}
                    </div>
                    <div className="min-w-0 @4xl:col-span-3">
                        <KondisiAnggaran
                            key={tahun}
                            data={anggaranBerjalan}
                            tahun={tahun}
                            banyakUnit={yayasan}
                        />
                    </div>
                </div>

                <div className="grid items-start gap-4 md:gap-6 @4xl:grid-cols-5">
                    <div className="min-w-0 @4xl:col-span-3">
                        <ArusKas data={arusKas} tahun={tahun} />
                    </div>
                    <div className="grid min-w-0 grid-cols-1 gap-4 md:gap-6 @4xl:col-span-2">
                        <Kategori data={pengeluaranKategori} tahun={tahun} />
                        <TransaksiTerakhir
                            data={transaksiTerbaru}
                            tahun={tahun}
                            tautan={operasional}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}

function daftarTugas({
    summary,
    anggaranBerjalan,
    kewajiban,
    tahun,
    bulanan,
    peran,
    operasional,
    menyusunRab,
}) {
    const hitung = (status) =>
        anggaranBerjalan.filter((a) => a.status === status).length;
    const [melebihi, kritis] = [hitung('melebihi_anggaran'), hitung('kritis')];
    const ews = (status) => dashboardEws({ query: { tahun, status } });

    return [
        summary.rabMenungguPersetujuan > 0 && {
            ikon: FileClock,
            teks: `${summary.rabMenungguPersetujuan} RAB menunggu persetujuan`,
            tombol: 'Periksa RAB',
            href: anggaranIndex({ query: { status: 'diajukan' } }),
            gawat: peran === 'pimpinan_yayasan',
        },
        melebihi > 0 && {
            ikon: FileWarning,
            teks: `${melebihi} anggaran melebihi pagu`,
            tombol: 'Lihat anggaran',
            href: ews('melebihi_anggaran'),
            gawat: true,
        },
        kritis > 0 && {
            ikon: FileWarning,
            teks: `${kritis} anggaran hampir habis`,
            tombol: 'Lihat anggaran',
            href: ews('kritis'),
        },
        bulanan &&
            anggaranBerjalan.length === 0 && {
                ikon: FilePlus2,
                teks: `Belum ada RAB pengeluaran yang disetujui untuk ${tahun}`,
                tombol: menyusunRab ? 'Susun RAB' : 'Lihat RAB',
                href: anggaranIndex(
                    menyusunRab ? { query: { tambah: 1 } } : undefined,
                ),
            },
        summary.rabDraft > 0 && {
            ikon: FilePen,
            teks: `${summary.rabDraft} RAB belum diajukan`,
            tombol: 'Lanjutkan',
            href: anggaranIndex({ query: { status: 'draft' } }),
        },
        kewajiban.tagihanLewat.jumlah > 0 && {
            ikon: CalendarClock,
            teks: `${kewajiban.tagihanLewat.jumlah} tagihan siswa lewat jatuh tempo`,
            gawat: true,
            rincian: formatRupiah(kewajiban.tagihanLewat.total),
            tombol: 'Lihat tagihan',
            href: operasional
                ? tagihanSiswaIndex({ query: { status: 'lewat' } })
                : null,
        },
        kewajiban.hutangLewat.jumlah > 0 && {
            ikon: CreditCard,
            teks: `${kewajiban.hutangLewat.jumlah} hutang vendor lewat jatuh tempo`,
            gawat: true,
            rincian: formatRupiah(kewajiban.hutangLewat.total),
            tombol: 'Lihat hutang',
            href: operasional ? hutangIndex() : null,
        },
        kewajiban.gajiBelumDibayar.jumlah > 0 && {
            ikon: Banknote,
            teks: `${kewajiban.gajiBelumDibayar.jumlah} gaji belum dibayar`,
            rincian: formatRupiah(kewajiban.gajiBelumDibayar.total),
            tombol: 'Lihat gaji',
            href: operasional ? penggajianIndex() : null,
        },
    ].filter(Boolean);
}

function Keuangan({ summary, yayasan, bulanan, tahun, bulanLalu }) {
    const waktu = bulanan ? 'bulan ini' : `tahun ${tahun}`;
    const banding = (nilai, lalu) => {
        if (lalu === undefined || nilai === lalu) {
            return undefined;
        }

        return `${nilai > lalu ? 'Naik' : 'Turun'} ${rupiahSingkat(Math.abs(nilai - lalu))} dari bulan lalu`;
    };

    return (
        <Ringkasan
            items={[
                {
                    label: yayasan
                        ? 'Saldo semua kas dan bank'
                        : 'Saldo kas dan bank',
                    value: formatRupiah(summary.totalSaldoKasBank),
                    nada: 'saldo',
                    utama: true,
                },
                {
                    label: `Pemasukan ${waktu}`,
                    value: formatRupiah(summary.totalPemasukanBulanIni),
                    keterangan: banding(
                        summary.totalPemasukanBulanIni,
                        bulanLalu?.masuk,
                    ),
                    nada: 'masuk',
                },
                {
                    label: `Pengeluaran ${waktu}`,
                    value: formatRupiah(summary.totalPengeluaranBulanIni),
                    keterangan: banding(
                        summary.totalPengeluaranBulanIni,
                        bulanLalu?.keluar,
                    ),
                    nada: 'keluar',
                },
            ]}
        />
    );
}

function JalanPintas({ operasional, menyusunRab, yayasan }) {
    const items = [
        ...(operasional
            ? [
                  {
                      label: 'Catat pengeluaran',
                      warna: 'bg-keluar',
                      ikon: ReceiptText,
                      href: transaksiIndex({ query: { tambah: 'keluar' } }),
                  },
                  {
                      label: 'Terima pembayaran siswa',
                      warna: 'bg-masuk',
                      ikon: HandCoins,
                      href: tagihanSiswaIndex({ query: { status: 'belum' } }),
                  },
              ]
            : [
                  {
                      label: 'Periksa RAB',
                      ikon: FileClock,
                      href: anggaranIndex({ query: { status: 'diajukan' } }),
                  },
                  {
                      label: 'Pantau anggaran',
                      ikon: FileWarning,
                      href: dashboardEws(),
                  },
              ]),
        ...(menyusunRab
            ? [
                  {
                      label: 'Susun RAB',
                      ikon: FilePlus2,
                      href: anggaranIndex({ query: { tambah: 1 } }),
                  },
              ]
            : []),
        yayasan
            ? {
                  label: 'Lihat rekap antar unit',
                  ikon: ChartColumn,
                  href: konsolidasi(),
              }
            : {
                  label: 'Lihat laporan unit',
                  ikon: FileText,
                  href: pilihUnit(),
              },
    ];

    return (
        <nav
            aria-label="Jalan pintas"
            className="grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-3 max-sm:gap-2 sm:grid-cols-[repeat(auto-fit,minmax(14rem,1fr))]"
        >
            {items.map(({ label, ikon: Ikon, href, warna = 'bg-saldo' }) => (
                <Link
                    key={label}
                    href={href}
                    className="flex min-h-16 items-center gap-3 rounded-xl border bg-card px-4 py-3 font-semibold outline-none hover:border-primary hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 max-sm:gap-2 max-sm:px-3 max-sm:leading-snug max-sm:odd:last:col-span-full max-sm:odd:last:flex-row max-sm:odd:last:items-center max-sm:@min-[18.5rem]:flex-col max-sm:@min-[18.5rem]:items-start"
                >
                    <span
                        className={cn(
                            'flex size-10 shrink-0 items-center justify-center rounded-lg text-white',
                            warna,
                        )}
                    >
                        <Ikon className="size-5" aria-hidden="true" />
                    </span>
                    {label}
                </Link>
            ))}
        </nav>
    );
}

function Kategori({ data, tahun }) {
    return (
        <KartuGrafik judul={`Pengeluaran per kategori ${tahun}`}>
            {data.length === 0 ? (
                <p className="text-muted-foreground">
                    Belum ada pengeluaran pada tahun {tahun}.
                </p>
            ) : (
                <Donat
                    label="Pengeluaran"
                    format={rupiahSingkat}
                    data={bagian(
                        data.map((d) => ({ nama: d.kategori, nilai: d.total })),
                    )}
                />
            )}
        </KartuGrafik>
    );
}

function TransaksiTerakhir({ data, tahun, tautan }) {
    return (
        <Card>
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-lg">Transaksi terakhir</CardTitle>
                {tautan && (
                    <Button asChild variant="outline">
                        <Link href={transaksiIndex()}>Lihat semua</Link>
                    </Button>
                )}
            </CardHeader>
            <CardContent>
                {data.length === 0 ? (
                    <p className="text-muted-foreground">
                        Belum ada transaksi pada tahun {tahun}.
                    </p>
                ) : (
                    <ul className="divide-y">
                        {data.map((t) => (
                            <li
                                key={t.id}
                                className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                            >
                                <Arah masuk={t.jenis === 'masuk'} />
                                <span className="min-w-0 flex-1">
                                    <span className="flex flex-wrap justify-between gap-x-2 font-semibold">
                                        {t.kategori}
                                        <span
                                            className={cn(
                                                'tabular whitespace-nowrap',
                                                t.jenis === 'masuk'
                                                    ? 'text-green-800 dark:text-green-300'
                                                    : 'text-violet-800 dark:text-violet-300',
                                            )}
                                        >
                                            {t.jenis === 'masuk' ? '+' : '-'}{' '}
                                            {formatRupiah(t.nominal)}
                                        </span>
                                    </span>
                                    <span className="block text-sm text-muted-foreground">
                                        {formatTanggal(t.tanggal)},{' '}
                                        {t.unit.nama}
                                    </span>
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
            </CardContent>
        </Card>
    );
}

function Arah({ masuk }) {
    const Ikon = masuk ? ArrowDownLeft : ArrowUpRight;

    return (
        <span
            className={cn(
                'flex size-9 shrink-0 items-center justify-center rounded-lg text-white',
                masuk ? 'bg-masuk' : 'bg-keluar',
            )}
        >
            <Ikon className="size-5" aria-hidden="true" />
            <span className="sr-only">
                {masuk ? 'Uang masuk' : 'Uang keluar'}
            </span>
        </span>
    );
}

function Pemberitahuan({ data }) {
    return (
        <Card>
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-lg">Pemberitahuan</CardTitle>
                <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                        router.post(readAll().url, {}, { preserveScroll: true })
                    }
                >
                    Tandai sudah dibaca
                </Button>
            </CardHeader>
            <CardContent>
                <ul className="max-h-96 divide-y overflow-y-auto">
                    {data.map((n) => (
                        <li key={n.id} className="py-3 first:pt-0">
                            <p>{n.data.message}</p>
                            <p className="mt-0.5 text-sm text-muted-foreground">
                                {new Date(n.created_at).toLocaleString(
                                    'id-ID',
                                    {
                                        dateStyle: 'long',
                                        timeStyle: 'short',
                                    },
                                )}
                            </p>
                        </li>
                    ))}
                </ul>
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
