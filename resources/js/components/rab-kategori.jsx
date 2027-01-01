import { useState } from 'react';
import { IsianPilih, IsianTeks } from '@/components/isian';
import { formatTanggal } from '@/lib/utils';

/**
 * Pilihan RAB dan kategori transaksi. Hanya RAB dengan unit, jenis, dan periode yang cocok yang
 * ditampilkan; kategori mengikuti RAB yang dipilih supaya keduanya tidak berbeda.
 */
export function RabKategori({
    anggarans,
    kategoriOptions,
    unitId,
    jenis,
    tanggal,
    awal = {},
    errors,
}) {
    const [rabId, setRabId] = useState(String(awal.anggaran_id ?? ''));
    const [kategori, setKategori] = useState(awal.kategori ?? '');

    const cocok = anggarans.filter(
        (a) =>
            String(a.unit_id) === String(unitId) &&
            a.jenis === (jenis === 'masuk' ? 'pemasukan' : 'pengeluaran') &&
            (!tanggal ||
                (a.periode_mulai <= tanggal && a.periode_selesai >= tanggal)),
    );
    // RAB yang tidak lagi cocok setelah unit, jenis, atau tanggal diganti dianggap tidak dipilih.
    const rab = cocok.find((a) => String(a.id) === rabId);

    return (
        <>
            <IsianPilih
                label="RAB yang dipakai"
                name="anggaran_id"
                opsional
                kosong="Tanpa RAB"
                items={cocok.map((a) => [
                    a.id,
                    `${a.kategori} (${formatTanggal(a.periode_mulai)} - ${formatTanggal(a.periode_selesai)})`,
                ])}
                value={rab ? rabId : ''}
                onChange={(e) => {
                    setRabId(e.target.value);
                    const baru = cocok.find(
                        (a) => String(a.id) === e.target.value,
                    );

                    if (baru) {
                        setKategori(baru.kategori);
                    }
                }}
                error={errors.anggaran_id}
                bantuan={
                    !rab && jenis === 'keluar' ? (
                        <span className="text-amber-800 dark:text-amber-300">
                            {!unitId
                                ? 'Pilih unit dulu untuk melihat RAB-nya.'
                                : cocok.length > 0
                                  ? 'Tanpa RAB, pengeluaran ini tidak dihitung dalam peringatan anggaran.'
                                  : 'Belum ada RAB disetujui untuk unit dan tanggal ini, jadi tidak dihitung dalam peringatan anggaran.'}
                        </span>
                    ) : undefined
                }
            />
            <IsianTeks
                label="Kategori"
                name="kategori"
                list="kategori-list"
                placeholder="Contoh: Operasional"
                value={rab ? rab.kategori : kategori}
                onChange={(e) => setKategori(e.target.value)}
                readOnly={Boolean(rab)}
                error={errors.kategori}
                bantuan={rab ? 'Mengikuti RAB yang dipilih.' : undefined}
            />
            <datalist id="kategori-list">
                {kategoriOptions.map((k) => (
                    <option key={k} value={k} />
                ))}
            </datalist>
        </>
    );
}
