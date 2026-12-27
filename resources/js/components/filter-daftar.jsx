import { router } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';

/** Pencarian dan filter di server. `status` berbentuk { nilai: label }. */
export function FilterDaftar({ units, unitId, filter, status, contoh }) {
    const terapkan = (e) => {
        e?.preventDefault();
        const form = document.getElementById('filter-daftar');
        const isi = Object.fromEntries(
            [...new FormData(form)].filter(([, v]) => v !== ''),
        );
        router.get(window.location.pathname, isi, { preserveState: true });
    };

    return (
        <form
            id="filter-daftar"
            role="search"
            onSubmit={terapkan}
            className="flex flex-wrap items-end gap-3"
        >
            <div className="grid min-w-48 flex-1 gap-1.5 sm:max-w-xs">
                <Label htmlFor="cari">Cari</Label>
                <Input
                    id="cari"
                    name="cari"
                    type="search"
                    defaultValue={filter.cari}
                    placeholder={contoh}
                />
            </div>
            <div className="grid gap-1.5">
                <Label htmlFor="filter_unit">Unit</Label>
                <NativeSelect
                    id="filter_unit"
                    name="unit_id"
                    defaultValue={unitId ?? ''}
                    onChange={terapkan}
                >
                    <option value="">Semua unit</option>
                    {units.map((unit) => (
                        <option key={unit.id} value={unit.id}>
                            {unit.nama}
                        </option>
                    ))}
                </NativeSelect>
            </div>
            <div className="grid gap-1.5">
                <Label htmlFor="filter_status">Status</Label>
                <NativeSelect
                    id="filter_status"
                    name="status"
                    defaultValue={filter.status}
                    onChange={terapkan}
                >
                    <option value="">Semua status</option>
                    {Object.entries(status).map(([nilai, label]) => (
                        <option key={nilai} value={nilai}>
                            {label}
                        </option>
                    ))}
                </NativeSelect>
            </div>
            <Button variant="outline">
                <Search /> Cari
            </Button>
        </form>
    );
}
