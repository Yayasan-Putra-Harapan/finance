import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

const NADA = {
    masuk: 'bg-primary/10 text-primary',
    keluar: 'bg-destructive/10 text-destructive',
    netral: 'bg-muted text-muted-foreground',
};

export function KartuAngka({
    label,
    value,
    keterangan,
    icon: Icon,
    nada = 'netral',
}) {
    return (
        <Card className="gap-3">
            <CardHeader className="flex-row items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                    {label}
                </CardTitle>
                {Icon && (
                    <span
                        className={cn(
                            'flex size-7 items-center justify-center rounded-full',
                            NADA[nada],
                        )}
                    >
                        <Icon className="size-4" />
                    </span>
                )}
            </CardHeader>
            <CardContent>
                <div className="tabular text-2xl font-bold tracking-tight">
                    {value}
                </div>
                {keterangan && (
                    <p className="mt-1 text-xs text-muted-foreground">
                        {keterangan}
                    </p>
                )}
            </CardContent>
        </Card>
    );
}
