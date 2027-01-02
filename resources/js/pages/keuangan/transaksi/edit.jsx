import { Form, Head, Link } from '@inertiajs/react';
import { useState } from 'react';
import TransaksiController from '@/actions/App/Http/Controllers/Keuangan/TransaksiController';
import Heading from '@/components/heading';
import { IsianPilih, IsianRupiah, IsianTeks } from '@/components/isian';
import { RabKategori } from '@/components/rab-kategori';
import { Button } from '@/components/ui/button';
import { dashboard } from '@/routes';
import { index as transaksiIndex } from '@/routes/keuangan/transaksi';

export default function TransaksiEdit({
    transaksi,
    vendors,
    kasBankAccounts,
    metodePembayarans,
    anggarans,
    kategoriOptions,
}) {
    const [tanggal, setTanggal] = useState(
        String(transaksi.tanggal).slice(0, 10),
    );
    const nama = (daftar) => daftar.map((d) => [d.id, d.nama]);

    return (
        <div className="flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6">
            <Head title="Ubah Transaksi" />

            <Heading
                title={`Ubah ${transaksi.jenis === 'masuk' ? 'pemasukan' : 'pengeluaran'} nomor ${transaksi.id}`}
            />

            <div className="@container max-w-4xl">
                <Form
                    {...TransaksiController.update.form(transaksi.id)}
                    className="grid gap-x-5 gap-y-4 rounded-xl border bg-card p-5 @xl:grid-cols-2"
                >
                    {({ processing, errors }) => (
                        <>
                            <IsianTeks
                                label="Tanggal"
                                name="tanggal"
                                type="date"
                                value={tanggal}
                                onChange={(e) => setTanggal(e.target.value)}
                                error={errors.tanggal}
                            />
                            <IsianRupiah
                                label="Jumlah uang"
                                name="nominal"
                                defaultValue={transaksi.nominal}
                                error={errors.nominal}
                            />
                            <RabKategori
                                anggarans={anggarans}
                                kategoriOptions={kategoriOptions}
                                unitId={transaksi.unit_id}
                                jenis={transaksi.jenis}
                                tanggal={tanggal}
                                awal={transaksi}
                                errors={errors}
                            />
                            <IsianPilih
                                label="Kas atau bank"
                                name="kas_bank_account_id"
                                opsional
                                kosong="Tidak dicatat"
                                items={nama(kasBankAccounts)}
                                defaultValue={
                                    transaksi.kas_bank_account_id ?? ''
                                }
                                error={errors.kas_bank_account_id}
                            />
                            <IsianPilih
                                label="Vendor"
                                name="vendor_id"
                                opsional
                                kosong="Tidak ada"
                                items={nama(vendors)}
                                defaultValue={transaksi.vendor_id ?? ''}
                                error={errors.vendor_id}
                            />
                            <IsianPilih
                                label="Cara pembayaran"
                                name="metode_pembayaran_id"
                                opsional
                                kosong="Tidak dicatat"
                                items={nama(metodePembayarans)}
                                defaultValue={
                                    transaksi.metode_pembayaran_id ?? ''
                                }
                                error={errors.metode_pembayaran_id}
                            />
                            <IsianTeks
                                label="Keterangan"
                                name="keterangan"
                                opsional
                                defaultValue={transaksi.keterangan ?? ''}
                                error={errors.keterangan}
                            />
                            <div className="col-span-full flex flex-wrap gap-3 pt-1">
                                <Button size="lg" disabled={processing}>
                                    {processing
                                        ? 'Menyimpan...'
                                        : 'Simpan perubahan'}
                                </Button>
                                <Button size="lg" variant="outline" asChild>
                                    <Link href={transaksiIndex().url}>
                                        Batal
                                    </Link>
                                </Button>
                            </div>
                        </>
                    )}
                </Form>
            </div>
        </div>
    );
}

TransaksiEdit.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Transaksi', href: transaksiIndex() },
        { title: 'Ubah', href: '#' },
    ],
};
