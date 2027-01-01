import { Form, Head } from '@inertiajs/react';
import { Isian, IsianTeks } from '@/components/isian';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { update } from '@/routes/password';

export default function ResetPassword({ token, email, passwordRules }) {
    return (
        <>
            <Head title="Buat kata sandi baru" />

            <Form
                {...update.form()}
                transform={(data) => ({ ...data, token, email })}
                resetOnSuccess={['password', 'password_confirmation']}
                className="grid gap-5"
            >
                {({ processing, errors }) => (
                    <>
                        <IsianTeks
                            label="Alamat email"
                            type="email"
                            name="email"
                            autoComplete="email"
                            value={email}
                            readOnly
                            error={errors.email}
                        />
                        <Isian label="Kata sandi baru" error={errors.password}>
                            {(id) => (
                                <PasswordInput
                                    id={id}
                                    name="password"
                                    autoComplete="new-password"
                                    autoFocus
                                    required
                                    passwordrules={passwordRules}
                                />
                            )}
                        </Isian>
                        <Isian
                            label="Ulangi kata sandi baru"
                            error={errors.password_confirmation}
                        >
                            {(id) => (
                                <PasswordInput
                                    id={id}
                                    name="password_confirmation"
                                    autoComplete="new-password"
                                    required
                                    passwordrules={passwordRules}
                                />
                            )}
                        </Isian>
                        <Button
                            type="submit"
                            size="lg"
                            className="w-full text-base"
                            disabled={processing}
                            data-test="reset-password-button"
                        >
                            {processing && <Spinner />}
                            Simpan kata sandi baru
                        </Button>
                    </>
                )}
            </Form>
        </>
    );
}

ResetPassword.layout = { title: 'Buat kata sandi baru' };
