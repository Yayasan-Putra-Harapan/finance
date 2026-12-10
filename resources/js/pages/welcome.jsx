import { Head, Link, usePage } from '@inertiajs/react';
import { useState } from 'react';
import AppLogoIcon from '@/components/app-logo-icon';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { dashboard, login } from '@/routes';
import { api as apiDocs } from '@/routes/docs';

// Urutan nyata dari rencana sampai laporan, karena itu diberi nomor.
const ALUR = [
    {
        judul: 'RAB disusun',
        isi: 'Bendahara menyusun anggaran per unit, kategori, dan periode, lalu mengajukannya.',
    },
    {
        judul: 'Pimpinan memutuskan',
        isi: 'Pimpinan Yayasan menyetujui atau menolak RAB yang diajukan.',
    },
    {
        judul: 'Transaksi dicatat',
        isi: 'Pemasukan dan pengeluaran dicatat, saldo kas dan bank ikut diperbarui. Perubahan tersimpan di riwayat.',
    },
    {
        judul: 'Peringatan dini berjalan',
        isi: 'Setiap hari sistem membandingkan realisasi dan proyeksi dengan pagu, lalu memberi tahu saat status naik.',
    },
    {
        judul: 'Laporan dibaca',
        isi: 'Laporan per unit dan rekap antar unit tersusun dari data yang sama.',
    },
];

// Tangkapan layar asli aplikasi (data contoh), disimpan di public/landing.
const FITUR = [
    {
        id: 'rab',
        judul: 'Anggaran per unit',
        isi: 'RAB disusun per unit, kategori, dan periode. Realisasi dan status EWS tampil di baris yang sama.',
    },
    {
        id: 'ews',
        judul: 'Dashboard peringatan dini',
        isi: 'Jumlah anggaran per status dan rasio serapan tiap kategori dalam satu layar.',
    },
    {
        id: 'laporan',
        judul: 'Rekap antar unit',
        isi: 'Pemasukan, pengeluaran, dan saldo kas seluruh unit dirangkum dalam satu halaman.',
    },
];

const NAV = [
    ['#perhitungan', 'Perhitungan'],
    ['#fitur', 'Fitur'],
    ['#alur', 'Alur kerja'],
    ['#peran', 'Peran'],
    ['#tanya', 'Tanya jawab'],
];

// Angka contoh untuk menjelaskan rumus, bukan data yayasan.
const CONTOH = { pagu: 240, realisasi: 180, proyeksi: 21 };

const TANYA = [
    [
        'Bagaimana cara mendapat akun?',
        'Akun dibuat oleh admin yayasan, tidak ada pendaftaran mandiri. Peran dan unit ditetapkan saat akun dibuat. Bila lupa kata sandi, hubungi admin yayasan.',
    ],
    [
        'Apakah bendahara unit bisa melihat unit lain?',
        'Tidak. Bendahara Unit hanya melihat dan mengubah data unitnya sendiri.',
    ],
    [
        'Bagaimana bila transaksi salah dicatat?',
        'Transaksi manual bisa diubah atau dihapus, saldo ikut disesuaikan dan perubahannya tersimpan di riwayat. Transaksi dari pembayaran tagihan, gaji, atau hutang vendor tidak bisa diubah dari menu Transaksi.',
    ],
    [
        'Bagaimana bila unit belum punya riwayat 6 bulan?',
        'Proyeksi belum dihitung. Status ditentukan dari kecepatan serapan, yaitu serapan dibandingkan waktu periode yang sudah berjalan.',
    ],
    [
        'Bagaimana menjaga keamanan akun?',
        'Autentikasi dua faktor bisa diaktifkan di Pengaturan, bagian Keamanan.',
    ],
];

const MODUL = [
    [
        'Tagihan siswa',
        'Tagihan, pembayaran, piutang, dan pengingat harian untuk yang belum lunas.',
    ],
    [
        'Kas dan bank',
        'Rekening per unit dengan saldo yang mengikuti transaksi.',
    ],
    ['Penggajian', 'Gaji pegawai per unit sampai tercatat dibayar.'],
    ['Hutang vendor', 'Kewajiban kepada vendor dan status pelunasannya.'],
    [
        'Proyeksi pengeluaran',
        'Single Exponential Smoothing dari riwayat bulanan, lengkap dengan nilai galat MAPE.',
    ],
];

const PERAN = [
    ['Bendahara Unit', 'Operasional dan RAB unitnya sendiri', 'Unit sendiri'],
    [
        'Bendahara Yayasan',
        'Operasional, RAB, dan rekap antar unit',
        'Semua unit',
    ],
    ['Pimpinan Yayasan', 'Menyetujui RAB dan membaca laporan', 'Semua unit'],
    [
        'Admin',
        'Pengaturan pengguna, unit, ambang, dan API, serta operasional',
        'Semua unit',
    ],
];

const persen = (v) => `${Math.round(v * 100)}%`;

// Gambar bisa diklik supaya tetap terbaca di layar kecil.
function Layar({ id, alt }) {
    return (
        <a
            href={`/landing/${id}.jpg`}
            className="block overflow-hidden rounded-lg focus-visible:ring-2 focus-visible:ring-sidebar-primary focus-visible:outline-none"
        >
            <img
                src={`/landing/${id}.jpg`}
                alt={alt}
                width="1536"
                height="730"
                className="h-auto w-full"
            />
        </a>
    );
}

export default function Welcome({ ambang }) {
    const { auth, name } = usePage().props;
    const tujuan = auth.user ? dashboard() : login();
    const labelTujuan = auth.user ? 'Buka dashboard' : 'Masuk';
    const [aktif, setAktif] = useState(FITUR[0].id);
    const rasio = (CONTOH.realisasi + CONTOH.proyeksi) / CONTOH.pagu;
    const hasil =
        rasio > ambang.melebihi
            ? 'Melebihi anggaran'
            : rasio > ambang.kritis
              ? 'Kritis'
              : rasio > ambang.waspada
                ? 'Waspada'
                : 'Aman';

    // Warna status sama dengan lencana EWS di dalam aplikasi.
    const status = [
        [
            'Aman',
            `Sampai ${persen(ambang.waspada)}`,
            'bg-green-100 text-green-900 dark:bg-green-950/60 dark:text-green-200',
        ],
        [
            'Waspada',
            `Di atas ${persen(ambang.waspada)}`,
            'bg-yellow-100 text-yellow-900 dark:bg-yellow-950/60 dark:text-yellow-200',
        ],
        [
            'Kritis',
            `Di atas ${persen(ambang.kritis)}`,
            'bg-orange-100 text-orange-900 dark:bg-orange-950/60 dark:text-orange-200',
        ],
        [
            'Melebihi anggaran',
            `Di atas ${persen(ambang.melebihi)}`,
            'bg-red-100 text-red-900 dark:bg-red-950/60 dark:text-red-200',
        ],
    ];

    return (
        <div className="min-h-svh bg-background">
            <Head title="Perencanaan Anggaran dan Laporan Keuangan" />

            <header className="border-b">
                <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 md:px-6">
                    <div className="flex items-center gap-3">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-sidebar">
                            <AppLogoIcon className="size-7 fill-current text-sidebar-primary" />
                        </div>
                        <span className="font-bold tracking-tight">{name}</span>
                    </div>
                    <nav
                        aria-label="Bagian halaman"
                        className="hidden md:block"
                    >
                        <ul className="flex gap-1 text-sm font-medium">
                            {NAV.map(([href, label]) => (
                                <li key={href}>
                                    <a
                                        href={href}
                                        className="flex h-11 items-center rounded-md px-3 text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                    >
                                        {label}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </nav>
                    <Button asChild className="h-11">
                        <Link href={tujuan}>{labelTujuan}</Link>
                    </Button>
                </div>
            </header>

            <main>
                <section className="mx-auto max-w-6xl px-4 pt-12 md:px-6 md:pt-20">
                    <h1 className="max-w-4xl text-4xl leading-[1.1] font-bold tracking-tight text-balance md:text-6xl">
                        Peringatan dini sebelum anggaran sekolah terlampaui.
                    </h1>
                    <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">
                        Perencanaan anggaran dan laporan keuangan untuk yayasan
                        dengan banyak unit sekolah, dari RAB sampai rekap antar
                        unit.
                    </p>
                    <div className="mt-8 flex flex-wrap gap-3">
                        <Button asChild className="h-12 px-6">
                            <Link href={tujuan}>{labelTujuan}</Link>
                        </Button>
                        <Button asChild variant="outline" className="h-12 px-6">
                            <a href="#fitur">Lihat tampilan aplikasi</a>
                        </Button>
                    </div>

                    <figure className="mt-12 rounded-xl bg-sidebar p-2 md:p-6">
                        <Layar
                            id="dashboard"
                            alt="Dashboard aplikasi: total saldo kas dan bank, pemasukan dan pengeluaran bulan ini, serta daftar yang perlu perhatian"
                        />
                        <figcaption className="px-1 pt-3 text-xs text-sidebar-foreground/70">
                            Tampilan asli aplikasi, diisi data contoh.
                        </figcaption>
                    </figure>
                </section>

                <section className="mx-auto max-w-6xl px-4 pt-16 md:px-6">
                    <h2 className="text-2xl font-bold tracking-tight">
                        Empat status, dari proyeksi terhadap pagu
                    </h2>
                    <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                        Ambang diatur oleh admin. Bila riwayat pengeluaran belum
                        6 bulan, status dihitung dari kecepatan serapan.
                    </p>
                    <ul className="mt-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                        {status.map(([label, rentang, warna]) => (
                            <li
                                key={label}
                                className={`rounded-lg px-5 py-4 ${warna}`}
                            >
                                <span className="block text-sm font-semibold">
                                    {label}
                                </span>
                                <span className="tabular mt-1 block text-2xl font-bold tracking-tight">
                                    {rentang}
                                </span>
                            </li>
                        ))}
                    </ul>
                </section>
                <section
                    id="perhitungan"
                    className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 pt-16 md:px-6 lg:grid-cols-2"
                >
                    <div>
                        <h2 className="text-2xl font-bold tracking-tight">
                            Dari mana statusnya datang
                        </h2>
                        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                            Realisasi sejauh ini ditambah perkiraan pengeluaran
                            periode berikutnya, dibagi pagu. Perkiraannya
                            memakai Single Exponential Smoothing dari riwayat
                            bulanan, sehingga peringatan muncul sebelum uangnya
                            keluar.
                        </p>
                        <p className="mt-4 rounded-lg border bg-card p-4 text-sm font-semibold">
                            (realisasi + proyeksi) / pagu
                        </p>
                    </div>
                    <Card>
                        <CardHeader>
                            <CardTitle>Contoh perhitungan</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <dl className="tabular divide-y text-sm">
                                {[
                                    [
                                        'Pagu operasional',
                                        `Rp ${CONTOH.pagu} juta`,
                                    ],
                                    [
                                        'Realisasi sejauh ini',
                                        `Rp ${CONTOH.realisasi} juta`,
                                    ],
                                    [
                                        'Proyeksi bulan depan',
                                        `Rp ${CONTOH.proyeksi} juta`,
                                    ],
                                    [
                                        'Rasio proyeksi',
                                        `${(rasio * 100).toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`,
                                    ],
                                    ['Status', hasil],
                                ].map(([label, nilai]) => (
                                    <div
                                        key={label}
                                        className="flex justify-between gap-4 py-2.5"
                                    >
                                        <dt className="text-muted-foreground">
                                            {label}
                                        </dt>
                                        <dd className="font-semibold">
                                            {nilai}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                            <p className="mt-3 text-xs text-muted-foreground">
                                Angka contoh. Serapan nyata di sini baru{' '}
                                {Math.round(
                                    (CONTOH.realisasi / CONTOH.pagu) * 100,
                                )}
                                %.
                            </p>
                        </CardContent>
                    </Card>
                </section>

                <section
                    id="fitur"
                    className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 pt-16 md:px-6 lg:grid-cols-5 lg:items-start"
                >
                    <div className="lg:col-span-2">
                        <h2 className="text-2xl font-bold tracking-tight">
                            Yang dilihat setiap hari
                        </h2>
                        <ul className="mt-4 divide-y border-y">
                            {FITUR.map((f) => (
                                <li key={f.id}>
                                    <button
                                        type="button"
                                        aria-pressed={aktif === f.id}
                                        onClick={() => setAktif(f.id)}
                                        className="w-full cursor-pointer rounded-sm py-4 text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                    >
                                        <span
                                            className={`block font-semibold ${aktif === f.id ? 'text-primary' : ''}`}
                                        >
                                            {f.judul}
                                        </span>
                                        {aktif === f.id && (
                                            <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">
                                                {f.isi}
                                            </span>
                                        )}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div className="min-w-0 rounded-xl bg-sidebar p-2 md:p-4 lg:col-span-3">
                        <Layar
                            id={aktif}
                            alt={`Tampilan aplikasi: ${FITUR.find((f) => f.id === aktif).judul}`}
                        />
                    </div>
                </section>

                <section
                    id="alur"
                    className="mx-auto max-w-6xl px-4 py-16 md:px-6"
                >
                    <h2 className="text-2xl font-bold tracking-tight">
                        Alur kerjanya
                    </h2>
                    <ol className="mt-8 grid gap-6 md:grid-cols-5">
                        {ALUR.map((a, i) => (
                            <li key={a.judul} className="border-t-2 pt-4">
                                <span className="tabular text-sm font-bold text-primary">
                                    {i + 1}
                                </span>
                                <h3 className="mt-1 font-semibold">
                                    {a.judul}
                                </h3>
                                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                                    {a.isi}
                                </p>
                            </li>
                        ))}
                    </ol>
                </section>

                <section
                    id="peran"
                    className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 pb-16 md:px-6 lg:grid-cols-5"
                >
                    <div className="lg:col-span-2">
                        <h2 className="text-2xl font-bold tracking-tight">
                            Yang juga dikelola
                        </h2>
                        <dl className="mt-4 divide-y">
                            {MODUL.map(([judul, isi]) => (
                                <div key={judul} className="py-3">
                                    <dt className="font-semibold">{judul}</dt>
                                    <dd className="text-sm leading-relaxed text-muted-foreground">
                                        {isi}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    </div>

                    <div className="min-w-0 space-y-6 lg:col-span-3">
                        <Card>
                            <CardHeader>
                                <CardTitle>Siapa melakukan apa</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <Table className="tabel-kartu">
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Peran</TableHead>
                                            <TableHead>Tugas</TableHead>
                                            <TableHead>Cakupan</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {PERAN.map(
                                            ([peran, tugas, cakupan]) => (
                                                <TableRow key={peran}>
                                                    <TableCell
                                                        data-label="Peran"
                                                        className="font-medium"
                                                    >
                                                        {peran}
                                                    </TableCell>
                                                    <TableCell
                                                        data-label="Tugas"
                                                        className="whitespace-normal"
                                                    >
                                                        {tugas}
                                                    </TableCell>
                                                    <TableCell data-label="Cakupan">
                                                        {cakupan}
                                                    </TableCell>
                                                </TableRow>
                                            ),
                                        )}
                                    </TableBody>
                                </Table>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle>
                                    Terhubung dengan sistem lain
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <p className="text-sm leading-relaxed text-muted-foreground">
                                    Data unit, siswa, pegawai, dan vendor dapat
                                    disinkronkan dari Master Data Yayasan.
                                    Sistem lain bisa membaca data keuangan lewat
                                    API dengan token yang diterbitkan admin.
                                </p>
                                <div className="flex flex-wrap gap-2">
                                    <Button
                                        variant="outline"
                                        className="h-11"
                                        asChild
                                    >
                                        <a href={apiDocs().url}>
                                            Baca dokumentasi API
                                        </a>
                                    </Button>
                                    <Button
                                        variant="secondary"
                                        className="h-11"
                                        asChild
                                    >
                                        <Link href="/api-portal">
                                            Portal API Developer
                                        </Link>
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </section>

                <section
                    id="tanya"
                    className="mx-auto max-w-3xl px-4 pb-16 md:px-6"
                >
                    <h2 className="text-2xl font-bold tracking-tight">
                        Tanya jawab
                    </h2>
                    <div className="mt-4 divide-y border-y">
                        {TANYA.map(([tanya, jawab]) => (
                            <details key={tanya} className="group">
                                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 rounded-sm py-3 font-semibold focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                                    {tanya}
                                    <span
                                        aria-hidden="true"
                                        className="text-primary transition-transform group-open:rotate-45"
                                    >
                                        +
                                    </span>
                                </summary>
                                <p className="pb-4 text-sm leading-relaxed text-muted-foreground">
                                    {jawab}
                                </p>
                            </details>
                        ))}
                    </div>
                </section>

                <section className="bg-sidebar text-sidebar-foreground">
                    <div className="mx-auto flex max-w-6xl flex-col items-start gap-5 px-4 py-12 md:flex-row md:items-center md:justify-between md:px-6">
                        <h2 className="text-2xl font-bold tracking-tight text-balance">
                            Periksa status anggaran unit Anda.
                        </h2>
                        <Button
                            asChild
                            className="h-12 bg-sidebar-primary px-6 text-sidebar-primary-foreground hover:bg-sidebar-primary/90"
                        >
                            <Link href={tujuan}>{labelTujuan}</Link>
                        </Button>
                    </div>
                </section>
            </main>

            <footer>
                <div className="mx-auto max-w-6xl px-4 py-6 text-sm text-muted-foreground md:px-6">
                    {name}. Akun dibuat oleh admin yayasan, tidak ada
                    pendaftaran mandiri.
                </div>
            </footer>
        </div>
    );
}
