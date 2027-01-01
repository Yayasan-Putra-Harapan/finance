import { Form, Head } from '@inertiajs/react';
import { IsianTeks } from '@/components/isian';
import { Pesan } from '@/components/pesan';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { login } from '@/routes';
import { email } from '@/routes/password';

export default function ForgotPassword({ status }) {
    return (
        <>
            <Head title="Lupa kata sandi" />

            {status && <Pesan>{status}</Pesan>}

            <Form {...email.form()} className="grid gap-5">
                {({ processing, errors }) => (
                    <>
                        <IsianTeks
                            label="Alamat email"
                            type="email"
                            name="email"
                            autoComplete="email"
                            autoFocus
                            error={errors.email}
                        />
                        <Button
                            type="submit"
                            size="lg"
                            className="w-full text-base"
                            disabled={processing}
                            data-test="email-password-reset-link-button"
                        >
                            {processing && <Spinner />}
                            Kirim tautan ke email
                        </Button>
                        <TextLink
                            href={login()}
                            className="mx-auto flex min-h-10 items-center"
                        >
                            Kembali ke halaman masuk
                        </TextLink>
                    </>
                )}
            </Form>
        </>
    );
}

ForgotPassword.layout = {
    title: 'Lupa kata sandi',
    description: 'Kami kirim tautan untuk membuat kata sandi baru.',
};
