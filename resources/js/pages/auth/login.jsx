import { Form, Head } from '@inertiajs/react';
import { Isian, IsianTeks } from '@/components/isian';
import PasswordInput from '@/components/password-input';
import { Pesan } from '@/components/pesan';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { store } from '@/routes/login';
import { request } from '@/routes/password';

export default function Login({ status, canResetPassword, ssoEnabled }) {
    return (
        <>
            <Head title="Masuk" />

            {status && <Pesan>{status}</Pesan>}

            <Form
                {...store.form()}
                resetOnSuccess={['password']}
                className="grid gap-5"
            >
                {({ processing, errors }) => (
                    <>
                        <IsianTeks
                            label="Alamat email"
                            type="email"
                            name="email"
                            autoFocus
                            autoComplete="email"
                            error={errors.email}
                        />
                        <Isian label="Kata sandi" error={errors.password}>
                            {(id) => (
                                <PasswordInput
                                    id={id}
                                    name="password"
                                    required
                                    autoComplete="current-password"
                                />
                            )}
                        </Isian>

                        <div className="flex min-h-10 items-center gap-3">
                            <Checkbox
                                id="remember"
                                name="remember"
                                className="size-6"
                            />
                            <Label htmlFor="remember">
                                Ingat saya di perangkat ini
                            </Label>
                        </div>

                        <Button
                            type="submit"
                            size="lg"
                            className="w-full text-base"
                            disabled={processing}
                            data-test="login-button"
                        >
                            {processing && <Spinner />}
                            Masuk
                        </Button>

                        {ssoEnabled && (
                            <Button asChild size="lg" variant="outline">
                                <a href="/auth/redirect">
                                    Masuk dengan SSO Yayasan
                                </a>
                            </Button>
                        )}

                        {canResetPassword && (
                            <TextLink
                                href={request()}
                                className="mx-auto flex min-h-10 items-center"
                            >
                                Lupa kata sandi?
                            </TextLink>
                        )}
                    </>
                )}
            </Form>
        </>
    );
}

Login.layout = { title: 'Masuk ke akun Anda' };
