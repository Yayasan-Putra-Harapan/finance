import { Head, Link, usePage } from '@inertiajs/react';
import {
    Banknote,
    CreditCard,
    GraduationCap,
    History,
    Landmark,
    TrendingUp,
} from 'lucide-react';
import { useState } from 'react';
import { Meteran } from '@/components/grafik';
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
        isi: 'Bendahara menyusun dan mengajukan.',
    },
    {
        judul: 'Pimpinan memutuskan',
        isi: 'Setujui atau tolak.',
    },
    {
        judul: 'Transaksi dicatat',
        isi: 'Saldo ikut berubah sendiri.',
    },
    {
        judul: 'Peringatan dini berjalan',
        isi: 'Sistem memeriksa setiap hari.',
    },
    {
        judul: 'Laporan dibaca',
        isi: 'Per unit dan antar unit.',
    },
];

// Tangkapan layar asli aplikasi (data contoh), disimpan di public/landing.
const FITUR = [
    {
        id: 'rab',
        judul: 'Anggaran per unit',
    },
    {
        id: 'ews',
        judul: 'Dashboard peringatan dini',
    },
    {
        id: 'laporan',
        judul: 'Rekap antar unit',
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
    ['Tagihan siswa', GraduationCap, 'bg-masuk'],
    ['Kas dan bank', Landmark, 'bg-saldo'],
    ['Penggajian', Banknote, 'bg-keluar'],
    ['Hutang vendor', CreditCard, 'bg-waspada text-black'],
    ['Proyeksi pengeluaran', TrendingUp, 'bg-keluar'],
    ['Riwayat perubahan', History, 'bg-slate-600'],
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
function Layar({ id, alt, utama }) {
    return (
        <a
            href={`/landing/${id}.jpg`}
            className="block overflow-hidden rounded-lg focus-visible:ring-2 focus-visible:ring-sidebar-primary focus-visible:outline-none"
        >
            <picture>
                <source
                    media="(width < 40rem)"
                    srcSet={`/landing/${id}-hp.jpg`}
                    width="780"
                    height="1200"
                />
                <img
                    src={`/landing/${id}.jpg`}
                    alt={alt}
                    width="1536"
                    height="730"
                    loading={utama ? 'eager' : 'lazy'}
                    fetchPriority={utama ? 'high' : undefined}
                    className="h-auto w-full"
                />
            </picture>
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
            : rasio >= ambang.kritis
              ? 'Kritis'
              : rasio >= ambang.waspada
                ? 'Waspada'
                : 'Aman';

    // Warna status sama dengan lencana EWS di dalam aplikasi.
    const status = [
        [
            'Aman',
            `Di bawah ${persen(ambang.waspada)}`,
            'bg-masuk text-white dark:text-black',
        ],
        ['Waspada', `Mulai ${persen(ambang.waspada)}`, 'bg-waspada text-black'],
        ['Kritis', `Mulai ${persen(ambang.kritis)}`, 'bg-kritis text-black'],
        [
            'Melebihi anggaran',
            `Di atas ${persen(ambang.melebihi)}`,
            'bg-red-600 text-white',
        ],
    ];

    return (
        <div className="min-h-svh bg-background">
            <Head title="Perencanaan Anggaran dan Laporan Keuangan" />

            <header className="border-b">
                <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 md:gap-4 md:px-6">
                    <div className="flex items-center gap-3">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-sidebar">
                            <AppLogoIcon className="size-7 fill-current text-sidebar-primary" />
                        </div>
                        <span className="text-[min(1rem,4vw)] leading-tight font-bold tracking-tight">
                            {name}
                        </span>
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
                    <Button asChild className="h-11 max-sm:px-3">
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
                        dengan banyak unit sekolah.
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
                            utama
                            alt="Dashboard aplikasi: total saldo kas dan bank, pemasukan dan pengeluaran bulan ini, serta daftar yang perlu perhatian"
                        />
                    </figure>
                </section>

                <section className="mx-auto max-w-6xl px-4 pt-16 md:px-6">
                    <h2 className="text-2xl font-bold tracking-tight">
                        Empat warna yang mudah dibaca
                    </h2>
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
                        <p className="mt-3 text-lg">
                            Belanja sejauh ini ditambah perkiraan bulan
                            berikutnya, dibagi pagu.
                        </p>
                    </div>
                    <Card>
                        <CardHeader>
                            <CardTitle>Contoh</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Meteran
                                nilai={
                                    (CONTOH.realisasi + CONTOH.proyeksi) * 1e6
                                }
                                batas={CONTOH.pagu * 1e6}
                                warna="var(--viz-waspada)"
                                kata="Diperkirakan terpakai"
                            />
                            <dl className="tabular mt-4 divide-y">
                                {[
                                    ['Pagu', `Rp ${CONTOH.pagu} juta`],
                                    [
                                        'Belanja sejauh ini',
                                        `Rp ${CONTOH.realisasi} juta`,
                                    ],
                                    [
                                        'Perkiraan bulan depan',
                                        `Rp ${CONTOH.proyeksi} juta`,
                                    ],
                                    ['Status', hasil],
                                ].map(([label, nilai]) => (
                                    <div
                                        key={label}
                                        className="flex justify-between gap-4 py-2.5"
                                    >
                                        <dt>{label}</dt>
                                        <dd className="font-semibold whitespace-nowrap">
                                            {nilai}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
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
                                <p className="mt-1">{a.isi}</p>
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
                        <ul className="mt-4 grid gap-3">
                            {MODUL.map(([judul, Ikon, warna]) => (
                                <li
                                    key={judul}
                                    className="flex items-center gap-4 rounded-xl border bg-card p-3 font-semibold"
                                >
                                    <span
                                        className={`flex size-10 items-center justify-center rounded-lg text-white ${warna}`}
                                    >
                                        <Ikon
                                            className="size-5"
                                            aria-hidden="true"
                                        />
                                    </span>
                                    {judul}
                                </li>
                            ))}
                        </ul>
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
                                <p>
                                    Data unit, siswa, pegawai, dan vendor bisa
                                    diambil dari Master Data Yayasan.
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
                                <p className="pb-4 leading-relaxed">{jawab}</p>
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
                    {name}
                </div>
            </footer>
        </div>
    );
}
