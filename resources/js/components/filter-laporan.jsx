import { router, usePage } from '@inertiajs/react';
import InputError from '@/components/input-error';
import { PilihTahun } from '@/components/pilih-tahun';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';

/** Pindah unit pada halaman yang alamatnya memuat unit; `?tahun=`, `dari`, dan `sampai` dipertahankan. */
export function PilihUnit({ units, unitId, alamat }) {
    if (units.length === 0) {
        return null;
    }

    return (
        <div className="tanpa-cetak isian-saring flex items-center gap-2">
            <label className="text-sm font-medium" htmlFor="pilih_unit">
                Unit
            </label>
            <NativeSelect
                id="pilih_unit"
                value={unitId}
                className="sm:w-56"
                onChange={(e) => {
                    const query = Object.fromEntries(
                        new URLSearchParams(window.location.search),
                    );
                    delete query.kategori;
                    router.get(alamat(e.target.value).url, query);
                }}
            >
                {units.map((u) => (
                    <option key={u.id} value={u.id}>
                        {u.nama}
                    </option>
                ))}
            </NativeSelect>
        </div>
    );
}

/** Saring laporan per tahun, atau per rentang tanggal (misalnya satu bulan). */
export function FilterPeriode({ tahun, daftarTahun, periode }) {
    const { errors } = usePage().props;

    return (
        <div className="tanpa-cetak filter-periode flex flex-wrap items-end gap-3 max-sm:w-full">
            <PilihTahun tahun={tahun} daftar={daftarTahun} />
            <form
                key={`${periode.dari}-${periode.sampai}`}
                className="flex flex-wrap items-end gap-2 max-sm:w-full"
                onSubmit={(e) => {
                    e.preventDefault();
                    const isi = new FormData(e.currentTarget);
                    router.get(
                        window.location.pathname,
                        {
                            tahun: isi.get('dari').slice(0, 4),
                            dari: isi.get('dari'),
                            sampai: isi.get('sampai'),
                        },
                        { preserveScroll: true },
                    );
                }}
            >
                <div className="isian-saring flex items-center gap-2">
                    <label
                        className="text-sm font-medium"
                        htmlFor="periode_dari"
                    >
                        Dari
                    </label>
                    <Input
                        id="periode_dari"
                        name="dari"
                        type="date"
                        className="sm:w-40"
                        defaultValue={periode.dari}
                        required
                    />
                </div>
                <div className="isian-saring flex items-center gap-2">
                    <label
                        className="text-sm font-medium"
                        htmlFor="periode_sampai"
                    >
                        Sampai
                    </label>
                    <Input
                        id="periode_sampai"
                        name="sampai"
                        type="date"
                        className="sm:w-40"
                        defaultValue={periode.sampai}
                        required
                    />
                </div>
                <Button
                    type="submit"
                    variant="outline"
                    className="max-sm:w-full"
                >
                    Terapkan
                </Button>
                <InputError message={errors?.dari ?? errors?.sampai} />
            </form>
        </div>
    );
}
