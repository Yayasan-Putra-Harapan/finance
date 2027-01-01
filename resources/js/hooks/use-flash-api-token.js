import { router } from '@inertiajs/react';
import { useEffect, useState } from 'react';

/** Token API hanya dikirim server satu kali, tepat setelah dibuat. */
export function useFlashApiToken() {
    const [token, setToken] = useState(null);

    useEffect(
        () =>
            router.on('flash', (event) => {
                const value = event.detail?.flash?.apiToken;

                if (value) {
                    setToken(value);
                }
            }),
        [],
    );

    return [token, setToken];
}
