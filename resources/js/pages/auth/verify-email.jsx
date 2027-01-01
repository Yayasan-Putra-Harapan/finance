// Components
import { Form, Head } from '@inertiajs/react';
import { Pesan } from '@/components/pesan';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { logout } from '@/routes';
import { send } from '@/routes/verification';
export default function VerifyEmail({ status }) {
    return (
        <>
            <Head title="Verifikasi email" />

            {status === 'verification-link-sent' && (
                <Pesan>
                    Tautan verifikasi baru sudah dikirim ke email Anda.
                </Pesan>
            )}

            <Form {...send.form()} className="space-y-6 text-center">
                {({ processing }) => (
                    <>
                        <Button
                            size="lg"
                            className="w-full text-base"
                            disabled={processing}
                        >
                            {processing && <Spinner />}
                            Kirim ulang email verifikasi
                        </Button>

                        <TextLink
                            href={logout()}
                            className="mx-auto flex min-h-10 w-fit items-center"
                        >
                            Keluar
                        </TextLink>
                    </>
                )}
            </Form>
        </>
    );
}
VerifyEmail.layout = {
    title: 'Verifikasi email',
    description: 'Buka email Anda lalu tekan tautan yang kami kirim.',
};
