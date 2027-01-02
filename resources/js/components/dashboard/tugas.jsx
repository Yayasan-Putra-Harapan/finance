import { Link } from '@inertiajs/react';
import { ChevronRight, CircleCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

/** Daftar hal yang perlu ditindak, satu kalimat dan satu tombol untuk tiap hal. */
export function Tugas({ items }) {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-lg">
                    {items.length > 0
                        ? 'Yang perlu diperhatikan'
                        : 'Tidak ada yang mendesak'}
                </CardTitle>
            </CardHeader>
            <CardContent>
                {items.length === 0 ? (
                    <p className="flex items-center gap-3">
                        <CircleCheck
                            className="size-6 shrink-0 text-green-700 dark:text-green-400"
                            aria-hidden="true"
                        />
                        Semua RAB, tagihan, dan pembayaran sudah tertangani.
                    </p>
                ) : (
                    <ul className="divide-y">
                        {items.map(
                            ({
                                ikon: Ikon,
                                teks,
                                rincian,
                                tombol,
                                href,
                                gawat,
                            }) => (
                                <li
                                    key={teks}
                                    className="relative flex items-center gap-x-4 gap-y-3 py-4 first:pt-0 last:pb-0 max-sm:gap-x-3 max-sm:py-3 sm:flex-wrap"
                                >
                                    <span
                                        className={cn(
                                            'flex size-11 shrink-0 items-center justify-center rounded-lg',
                                            gawat
                                                ? 'bg-bahaya text-white'
                                                : 'bg-waspada text-black',
                                        )}
                                    >
                                        <Ikon
                                            className="size-6"
                                            aria-hidden="true"
                                        />
                                    </span>
                                    <span className="min-w-0 flex-1 sm:min-w-48">
                                        <span className="block font-semibold">
                                            {teks}
                                        </span>
                                        {rincian && (
                                            <span className="block text-sm text-muted-foreground">
                                                {rincian}
                                            </span>
                                        )}
                                    </span>
                                    {href && (
                                        <Button
                                            asChild
                                            variant={
                                                gawat ? 'default' : 'outline'
                                            }
                                            // Di HP seluruh baris bisa ditekan.
                                            className="max-sm:size-9 max-sm:p-0 max-sm:after:absolute max-sm:after:inset-0"
                                        >
                                            <Link href={href}>
                                                <span className="max-sm:sr-only">
                                                    {tombol}
                                                </span>
                                                <ChevronRight className="size-5 sm:hidden" />
                                            </Link>
                                        </Button>
                                    )}
                                </li>
                            ),
                        )}
                    </ul>
                )}
            </CardContent>
        </Card>
    );
}
