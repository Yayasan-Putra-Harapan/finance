import { AppContent } from '@/components/app-content';
import { AppShell } from '@/components/app-shell';
import { AppSidebar } from '@/components/app-sidebar';
import { AppSidebarHeader } from '@/components/app-sidebar-header';
import { NavBawah } from '@/components/nav-bawah';
export default function AppSidebarLayout({ children, breadcrumbs = [] }) {
    return (
        <AppShell>
            <a
                href="#isi"
                className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-3 focus:font-semibold focus:text-primary-foreground"
            >
                Langsung ke isi
            </a>
            <AppSidebar />
            <AppContent className="min-w-0 overflow-x-clip">
                <AppSidebarHeader breadcrumbs={breadcrumbs} />
                <div
                    id="isi"
                    tabIndex={-1}
                    className="flex flex-1 scroll-mt-16 flex-col outline-none"
                >
                    {children}
                </div>
                <NavBawah />
            </AppContent>
        </AppShell>
    );
}
