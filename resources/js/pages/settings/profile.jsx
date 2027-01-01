import { Form, Head, usePage } from '@inertiajs/react';
import { Link } from '@inertiajs/react';
import ProfileController from '@/actions/App/Http/Controllers/Settings/ProfileController';
import DeleteUser from '@/components/delete-user';
import Heading from '@/components/heading';
import { IsianTeks } from '@/components/isian';
import { Button } from '@/components/ui/button';
import { edit } from '@/routes/profile';
import { send } from '@/routes/verification';

export default function Profile({ mustVerifyEmail, status }) {
    const { auth } = usePage().props;
    return (
        <>
            <Head title="Pengaturan profil" />

            <h1 className="sr-only">Pengaturan profil</h1>

            <div className="space-y-6">
                <Heading variant="small" title="Profil" />

                <Form
                    {...ProfileController.update.form()}
                    options={{
                        preserveScroll: true,
                    }}
                    className="grid gap-5"
                >
                    {({ processing, errors }) => (
                        <>
                            <IsianTeks
                                label="Nama"
                                name="name"
                                defaultValue={auth.user.name}
                                autoComplete="name"
                                error={errors.name}
                            />
                            <IsianTeks
                                label="Alamat email"
                                name="email"
                                type="email"
                                defaultValue={auth.user.email}
                                autoComplete="username"
                                error={errors.email}
                            />

                            {mustVerifyEmail &&
                                auth.user.email_verified_at === null && (
                                    <div>
                                        <p>
                                            Alamat email Anda belum
                                            diverifikasi.{' '}
                                            <Link
                                                href={send()}
                                                as="button"
                                                className="text-foreground underline decoration-neutral-300 underline-offset-4 transition-colors duration-300 ease-out hover:decoration-current! dark:decoration-neutral-500"
                                            >
                                                Kirim ulang email verifikasi.
                                            </Link>
                                        </p>

                                        {status ===
                                            'verification-link-sent' && (
                                            <div className="mt-2 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                                                Tautan verifikasi baru sudah
                                                dikirim ke email Anda.
                                            </div>
                                        )}
                                    </div>
                                )}

                            <div className="flex items-center gap-4">
                                <Button
                                    disabled={processing}
                                    data-test="update-profile-button"
                                >
                                    Simpan
                                </Button>
                            </div>
                        </>
                    )}
                </Form>
            </div>

            <DeleteUser />
        </>
    );
}
Profile.layout = {
    breadcrumbs: [
        {
            title: 'Pengaturan profil',
            href: edit(),
        },
    ],
};
