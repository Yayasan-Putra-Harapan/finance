import { useCallback } from 'react';
export function useMobileNavigation() {
    return useCallback(() => {
        // Menu yang ditutup bisa meninggalkan gaya ini dan membuat halaman tidak bisa ditekan.
        document.body.style.removeProperty('pointer-events');
    }, []);
}
