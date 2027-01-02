import { SidebarInset } from '@/components/ui/sidebar';
export function AppContent({ children, ...props }) {
    return <SidebarInset {...props}>{children}</SidebarInset>;
}
