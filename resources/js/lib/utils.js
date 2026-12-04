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
