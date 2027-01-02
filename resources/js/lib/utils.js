import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
export function cn(...inputs) {
    return twMerge(clsx(inputs));
}
export function toUrl(url) {
    return typeof url === 'string' ? url : url.url;
}
export function formatRupiah(value) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(Number(value));
}

/** 58646000 => "Rp 58,6 juta"; untuk ringkasan, angka lengkapnya tetap ada di laporan. */
export function rupiahSingkat(value) {
    return `Rp ${new Intl.NumberFormat('id-ID', {
        notation: 'compact',
        compactDisplay: 'long',
        maximumFractionDigits: 1,
    }).format(Number(value))}`.replace(/\s/g, '\u00a0'); // Angka tidak terpotong ke baris baru.
}

/** Seperti rupiahSingkat, tetapi miliaran ditulis lengkap: "4,8 miliar dari 4,8 miliar" menyembunyikan selisihnya. */
export function rupiahPas(value) {
    return Math.abs(Number(value)) < 1e9
        ? rupiahSingkat(value)
        : formatRupiah(value);
}

// Tanggal lokal "YYYY-MM-DD"; toISOString() memakai UTC dan mundur sehari sebelum jam 07.00 WIB.
export function hariIni() {
    return new Date().toLocaleDateString('sv-SE');
}

export function formatTanggal(value) {
    if (!value) {
        return '-';
    }

    return new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString(
        'id-ID',
        {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
        },
    );
}

export function formatPeriode(value) {
    return /^\d{4}-\d{2}$/.test(value)
        ? new Date(`${value}-01T00:00:00`).toLocaleDateString('id-ID', {
              month: 'short',
              year: 'numeric',
          })
        : value;
}

const SATUAN =
    'nol satu dua tiga empat lima enam tujuh delapan sembilan sepuluh sebelas'.split(
        ' ',
    );

/** 1250000 => "satu juta dua ratus lima puluh ribu"; sen dibulatkan seperti formatRupiah. */
export function terbilang(nilai) {
    const n = Math.round(Number(nilai));
    const sisa = (r) => (r ? ` ${terbilang(r)}` : '');

    if (n < 0) {
        return `minus ${terbilang(-n)}`;
    }

    if (n < 12) {
        return SATUAN[n];
    }

    if (n < 20) {
        return `${SATUAN[n - 10]} belas`;
    }

    if (n < 100) {
        return `${SATUAN[Math.floor(n / 10)]} puluh${sisa(n % 10)}`;
    }

    if (n < 200) {
        return `seratus${sisa(n - 100)}`;
    }

    if (n < 1000) {
        return `${SATUAN[Math.floor(n / 100)]} ratus${sisa(n % 100)}`;
    }

    if (n < 2000) {
        return `seribu${sisa(n - 1000)}`;
    }

    for (const [besar, nama] of [
        [1e12, 'triliun'],
        [1e9, 'miliar'],
        [1e6, 'juta'],
        [1e3, 'ribu'],
    ]) {
        if (n >= besar) {
            return `${terbilang(Math.floor(n / besar))} ${nama}${sisa(n % besar)}`;
        }
    }
}
