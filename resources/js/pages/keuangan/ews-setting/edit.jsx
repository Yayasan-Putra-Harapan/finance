import { Form, Head } from '@inertiajs/react';
import { useState } from 'react';
import EwsSettingController from '@/actions/App/Http/Controllers/Keuangan/EwsSettingController';
import Heading from '@/components/heading';
import { Isian, IsianTeks } from '@/components/isian';
import { STATUS_ANGGARAN } from '@/components/status-anggaran';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { dashboard } from '@/routes';
import { edit as ewsSettingEdit } from '@/routes/keuangan/ews-setting';

const LABEL = {
    waspada: 'Mulai Waspada',
    kritis: 'Mulai Kritis',
    melebihi: 'Melebihi anggaran di atas',
};

const keRasio = (persen) => Number((Number(persen) / 100).toFixed(4));

export default function EwsSettingEdit({ setting }) {
    return (
        <div className="flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6">
            <Head title="Batas Peringatan" />

            <Heading title="Batas Peringatan Anggaran" />

            <Form
                {...EwsSettingController.update.form()}
                className="@container grid max-w-4xl gap-6"
            >
                {({ processing, errors }) => (
                    <>
                        <Batas
                            judul="Batas utama"
                            penjelasan="Perkiraan belanja dibanding pagu, untuk anggaran dengan riwayat 6 bulan atau lebih."
                            awalan="proyeksi"
                            setting={setting}
                            errors={errors}
                        />
                        <Batas
                            judul="Batas cadangan"
                            penjelasan="Pemakaian dibanding waktu berjalan, untuk riwayat kurang dari 6 bulan. 100% berarti sesuai jadwal."
                            awalan="batas"
                            setting={setting}
                            errors={errors}
                        />
                        <section className="rounded-xl border bg-card p-5">
                            <h2 className="text-lg font-semibold">
                                Alpha untuk proyeksi SES
                            </h2>
                            <IsianTeks
                                label="Nilai alpha"
                                name="alpha_ses"
                                type="number"
                                min="0.01"
                                max="0.99"
                                step="0.01"
                                opsional
                                className="mt-4 max-w-sm"
                                defaultValue={setting.alpha_ses ?? ''}
                                bantuan="Kosongkan supaya dipilih otomatis."
                                error={errors.alpha_ses}
                            />
                        </section>
                        <div>
                            <Button size="lg" disabled={processing}>
                                {processing ? 'Menyimpan...' : 'Simpan batas'}
                            </Button>
                        </div>
                    </>
                )}
            </Form>
        </div>
    );
}

/** Tiga batas dalam persen (tersimpan sebagai rasio) beserta gambaran rentang tiap status. */
function Batas({ judul, penjelasan, awalan, setting, errors }) {
    const [isi, setIsi] = useState(() =>
        Object.fromEntries(
            Object.keys(LABEL).map((k) => [
                k,
                String(Number((setting[`${awalan}_${k}`] * 100).toFixed(2))),
            ]),
        ),
    );
    const { waspada, kritis, melebihi } = isi;
    // Cadangan: batas termasuk status di bawahnya; utama: batas sudah termasuk status berikutnya.
    const rentang =
        awalan === 'proyeksi'
            ? {
                  aman: `di bawah ${waspada}%`,
                  waspada: `${waspada}% sampai di bawah ${kritis}%`,
                  kritis: `${kritis}% sampai ${melebihi}%`,
                  melebihi_anggaran: `di atas ${melebihi}%`,
              }
            : {
                  aman: `sampai ${waspada}%`,
                  waspada: `di atas ${waspada}% sampai ${kritis}%`,
                  kritis: `di atas ${kritis}% sampai ${melebihi}%`,
                  melebihi_anggaran: `di atas ${melebihi}%`,
              };

    return (
        <section className="rounded-xl border bg-card p-5">
            <h2 className="text-lg font-semibold">{judul}</h2>
            <p className="mt-1">{penjelasan}</p>
            <div className="mt-4 grid gap-4 @xl:grid-cols-3">
                {Object.entries(LABEL).map(([k, label]) => (
                    <Isian
                        key={k}
                        label={label}
                        error={errors[`${awalan}_${k}`]}
                    >
                        {(id) => (
                            <div className="relative">
                                <Input
                                    id={id}
                                    type="number"
                                    min="1"
                                    step="1"
                                    className="pr-10"
                                    value={isi[k]}
                                    onChange={(e) =>
                                        setIsi({ ...isi, [k]: e.target.value })
                                    }
                                    required
                                />
                                <span
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-muted-foreground"
                                >
                                    %
                                </span>
                                <input
                                    type="hidden"
                                    name={`${awalan}_${k}`}
                                    value={isi[k] === '' ? '' : keRasio(isi[k])}
                                />
                            </div>
                        )}
                    </Isian>
                ))}
            </div>
            <ul className="mt-5 grid gap-2 @md:grid-cols-2 @3xl:grid-cols-4">
                {STATUS_ANGGARAN.toReversed().map((s) => (
                    <li
                        key={s.key}
                        className="overflow-hidden rounded-lg border"
                    >
                        <div className={cn('h-2', s.batang)} />
                        <div className="p-3">
                            <p
                                className={cn(
                                    'flex items-center gap-1.5 font-semibold',
                                    s.teks,
                                )}
                            >
                                <s.ikon className="size-4" aria-hidden="true" />
                                {s.label}
                            </p>
                            <p className="text-sm">{rentang[s.key]}</p>
                        </div>
                    </li>
                ))}
            </ul>
        </section>
    );
}

EwsSettingEdit.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Batas Peringatan', href: ewsSettingEdit() },
    ],
};
