import { router } from '@inertiajs/react';
import { useEffect } from 'react';
import { toast } from 'sonner';

const PESAN = {
    403: 'Anda tidak punya akses untuk ini.',
    404: 'Halaman atau datanya tidak ditemukan. Mungkin sudah dihapus.',
    419: 'Sesi Anda sudah berakhir. Muat ulang halaman, lalu masuk lagi.',
    429: 'Terlalu banyak percobaan. Tunggu sebentar, lalu coba lagi.',
    503: 'Sistem sedang dalam perbaikan. Coba lagi beberapa menit lagi.',
};

/** Jaringan putus atau server bermasalah diberi pesan, bukan halaman yang diam atau jendela error mentah. */
export function usePesanGangguan() {
    useEffect(() => {
        let menyimpan = false;
        const tampil = (pesan) => {
            // Permintaan simpan bisa saja sudah sampai di server sebelum terputus.
            const periksa = menyimpan
                ? ' Periksa dulu apakah datanya sudah tersimpan sebelum mengulang.'
                : '';
            toast.error(pesan + periksa, { id: 'gangguan', duration: 15000 });
        };
        const lepas = [
            router.on('start', (e) => {
                menyimpan = e.detail.visit.method !== 'get';
            }),
            router.on('networkError', () => {
                tampil('Sambungan internet terputus. Periksa jaringan Anda.');

                return false;
            }),
            router.on('httpException', (e) => {
                const { status } = e.detail.response;

                // Saat pengembangan, halaman error Laravel lebih berguna.
                if (import.meta.env.DEV && status === 500) {
                    return;
                }

                // Permintaan yang ditolak pasti belum tersimpan.
                menyimpan = menyimpan && status >= 500;
                tampil(
                    PESAN[status] ??
                        'Sistem sedang bermasalah. Coba lagi beberapa saat lagi.',
                );

                return false;
            }),
        ];

        return () => lepas.forEach((f) => f());
    }, []);
}
