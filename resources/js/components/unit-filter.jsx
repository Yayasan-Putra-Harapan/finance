import { saring } from '@/components/filter-daftar';
import { NativeSelect } from '@/components/ui/native-select';

/** Saringan `?unit_id=`; parameter lain di alamat dipertahankan. Tidak tampil bila hanya ada satu unit. */
export function UnitFilter({ units, value }) {
    if (units.length <= 1) {
        return null;
    }

    const ubah = (e) => {
        const query = Object.fromEntries(
            new URLSearchParams(window.location.search),
        );
        delete query.page;
        saring({ ...query, unit_id: e.target.value });
    };

    return (
        <div className="tanpa-cetak isian-saring flex items-center gap-2">
            <label className="text-sm font-medium" htmlFor="filter_unit">
                Unit
            </label>
            <NativeSelect
                id="filter_unit"
                value={value ?? ''}
                className="sm:w-56"
                onChange={ubah}
            >
                <option value="">Semua unit</option>
                {units.map((unit) => (
                    <option key={unit.id} value={unit.id}>
                        {unit.nama}
                    </option>
                ))}
            </NativeSelect>
        </div>
    );
}
