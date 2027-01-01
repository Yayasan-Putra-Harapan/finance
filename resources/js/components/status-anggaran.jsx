import {
    CircleAlert,
    CircleCheck,
    OctagonAlert,
    TriangleAlert,
} from 'lucide-react';

// Status selalu dibedakan dengan ikon dan tulisan, tidak hanya warna.
export const STATUS_ANGGARAN = [
    {
        key: 'melebihi_anggaran',
        label: 'Melebihi anggaran',
        ikon: OctagonAlert,
        teks: 'text-red-700 dark:text-red-300',
        batang: 'bg-bahaya',
        warna: 'var(--viz-bahaya)',
    },
    {
        key: 'kritis',
        label: 'Kritis',
        ikon: CircleAlert,
        teks: 'text-orange-800 dark:text-orange-300',
        batang: 'bg-kritis',
        warna: 'var(--viz-kritis)',
    },
    {
        key: 'waspada',
        label: 'Waspada',
        ikon: TriangleAlert,
        teks: 'text-yellow-800 dark:text-yellow-300',
        batang: 'bg-waspada',
        warna: 'var(--viz-waspada)',
    },
    {
        key: 'aman',
        label: 'Aman',
        ikon: CircleCheck,
        teks: 'text-green-800 dark:text-green-300',
        batang: 'bg-masuk',
        warna: 'var(--viz-masuk)',
    },
];
