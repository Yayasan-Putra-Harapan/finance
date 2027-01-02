import { router } from '@inertiajs/react';
import { NativeSelect } from '@/components/ui/native-select';

/** Memuat ulang halaman ini dengan `?tahun=`; parameter lain (misalnya unit) dipertahankan. */
export function PilihTahun({ tahun, daftar }) {
    const ubah = (e) => {
        const query = Object.fromEntries(
            new URLSearchParams(window.location.search),
        );
        delete query.dari;
        delete query.sampai;
        router.get(
            window.location.pathname,
            { ...query, tahun: e.target.value },
            { preserveScroll: true },
        );
    };

    return (
        <div className="tanpa-cetak isian-saring flex items-center gap-2">
            <label className="text-sm font-medium" htmlFor="filter_tahun">
                Tahun
            </label>
            <NativeSelect
                id="filter_tahun"
                value={tahun}
                onChange={ubah}
                className="sm:w-28"
            >
                {daftar.map((t) => (
                    <option key={t} value={t}>
                        {t}
                    </option>
                ))}
            </NativeSelect>
        </div>
    );
}
