import { Link } from '@inertiajs/react';
import { ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
    SidebarGroup,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { useCurrentUrl } from '@/hooks/use-current-url';

// Tulisan 16px dan tinggi 44px supaya mudah dibaca dan ditekan.
const TOMBOL = 'h-11 gap-3 text-base [&>svg]:size-5';

function DaftarMenu({ items }) {
    const { isCurrentOrParentUrl } = useCurrentUrl();

    return (
        <SidebarMenu className="gap-0.5">
            {items.map((item) => (
                <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                        asChild
                        className={TOMBOL}
                        isActive={isCurrentOrParentUrl(item.href)}
                        tooltip={{ children: item.title }}
                    >
                        <Link href={item.href} prefetch>
                            <item.icon />
                            <span>{item.title}</span>
                        </Link>
                    </SidebarMenuButton>
                </SidebarMenuItem>
            ))}
        </SidebarMenu>
    );
}

export function NavMain({ items, label }) {
    return (
        <SidebarGroup className="px-2 py-0">
            {label && (
                <SidebarGroupLabel className="text-sm">
                    {label}
                </SidebarGroupLabel>
            )}
            <DaftarMenu items={items} />
        </SidebarGroup>
    );
}

/** Kelompok menu yang dilipat; terbuka sendiri bila halaman di dalamnya sedang dibuka. */
export function NavLipat({ items, label, icon: Icon }) {
    const { isCurrentOrParentUrl } = useCurrentUrl();
    const [pilihan, setPilihan] = useState(null);
    const terbuka =
        pilihan ?? items.some((item) => isCurrentOrParentUrl(item.href));

    const ref = useRef(null);

    // Isi yang baru dibuka digulirkan ke layar supaya tidak tersembunyi di bawah.
    useEffect(() => {
        if (terbuka) {
            ref.current?.scrollIntoView({ block: 'nearest' });
        }
    }, [terbuka]);

    return (
        <Collapsible ref={ref} open={terbuka} onOpenChange={setPilihan}>
            <SidebarGroup className="px-2 py-0">
                <CollapsibleTrigger asChild>
                    <SidebarMenuButton
                        className={`${TOMBOL} group/lipat`}
                        tooltip={{ children: label }}
                    >
                        <Icon />
                        <span>{label}</span>
                        <ChevronDown className="ml-auto transition-transform group-data-[collapsible=icon]:hidden group-data-[state=open]/lipat:rotate-180" />
                    </SidebarMenuButton>
                </CollapsibleTrigger>
                <CollapsibleContent className="pt-0.5 pl-4 group-data-[collapsible=icon]:pl-0">
                    <DaftarMenu items={items} />
                </CollapsibleContent>
            </SidebarGroup>
        </Collapsible>
    );
}
