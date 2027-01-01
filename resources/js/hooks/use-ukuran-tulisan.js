import { useState } from 'react';

// Seluruh jarak dan tulisan memakai rem, jadi mengubah ukuran dasar memperbesar semuanya sekaligus.
// Nilai yang sama dibaca oleh skrip kecil di app.blade.php supaya halaman tidak berkedip saat dimuat.
export const UKURAN = [
    { key: 'normal', label: 'Tulisan normal', persen: '106.25%' },
    { key: 'besar', label: 'Tulisan besar', persen: '118.75%' },
    { key: 'sangat-besar', label: 'Tulisan sangat besar', persen: '131.25%' },
];

const KUNCI = 'ukuran_tulisan';

export function useUkuranTulisan() {
    const [ukuran, setUkuran] = useState(() => {
        try {
            return localStorage.getItem(KUNCI) ?? 'normal';
        } catch {
            return 'normal';
        }
    });

    const ubah = (key) => {
        const pilihan = UKURAN.find((u) => u.key === key);

        if (!pilihan) {
            return;
        }

        document.documentElement.style.setProperty(
            '--ukuran-dasar',
            pilihan.persen,
        );
        setUkuran(key);

        try {
            localStorage.setItem(KUNCI, key);
        } catch {
            // Penyimpanan diblokir browser: ukuran tetap berlaku sampai halaman ditutup.
        }
    };

    return [ukuran, ubah];
}
