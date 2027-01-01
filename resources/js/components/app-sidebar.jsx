import { Link, usePage } from '@inertiajs/react';
import {
    Banknote,
    Building2,
    ChartColumn,
    CreditCard,
    FileText,
    FileWarning,
    HandCoins,
    KeyRound,
    LayoutGrid,
    Receipt,
    ReceiptText,
    Settings,
    Settings2,
    SlidersHorizontal,
    Store,
    TrendingUp,
    Users,
    Wallet,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavLipat, NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { dashboard } from '@/routes';
import { index as anggaranIndex } from '@/routes/keuangan/anggaran';
import { index as apiClientsIndex } from '@/routes/keuangan/api-clients';
import { edit as ewsSettingEdit } from '@/routes/keuangan/ews-setting';
import { index as hutangVendorIndex } from '@/routes/keuangan/hutang-vendor';
import { index as kasBankIndex } from '@/routes/keuangan/kas-bank';
import {
    dashboardEws,
    konsolidasi,
    pilihProyeksi,
    pilihUnit,
} from '@/routes/keuangan/laporan';
import { index as metodePembayaranIndex } from '@/routes/keuangan/metode-pembayaran';
import { index as penggajianIndex } from '@/routes/keuangan/penggajian';
import { index as tagihanSiswaIndex } from '@/routes/keuangan/tagihan-siswa';
import { index as transaksiIndex } from '@/routes/keuangan/transaksi';
import { index as unitsIndex } from '@/routes/keuangan/units';
import { index as usersIndex } from '@/routes/keuangan/users';
import { index as vendorsIndex } from '@/routes/keuangan/vendors';
export function AppSidebar() {
    const { auth } = usePage().props;
    const role = auth.user.role;
    const isOperasional =
        role === 'admin' ||
        role === 'bendahara_yayasan' ||
        role === 'bendahara_unit';
    const isYayasan =
        role === 'admin' ||
        role === 'pimpinan_yayasan' ||
        role === 'bendahara_yayasan';
    // Dua modul utama sesuai judul dan Bab 3 laporan.
    const perencanaan = [
        { title: 'RAB / Anggaran', href: anggaranIndex(), icon: ReceiptText },
        {
            title: 'Peringatan Anggaran',
            href: dashboardEws(),
            icon: FileWarning,
        },
        ...(isOperasional
            ? [
                  {
                      title: 'Proyeksi SES',
                      href: pilihProyeksi(),
                      icon: TrendingUp,
                  },
              ]
            : []),
    ];
    const laporan = [
        ...(isOperasional
            ? [
                  { title: 'Transaksi', href: transaksiIndex(), icon: Receipt },
                  {
                      title: 'Tagihan Siswa',
                      href: tagihanSiswaIndex(),
                      icon: HandCoins,
                  },
                  {
                      title: 'Penggajian',
                      href: penggajianIndex(),
                      icon: Banknote,
                  },
                  {
                      title: 'Hutang Vendor',
                      href: hutangVendorIndex(),
                      icon: CreditCard,
                  },
                  { title: 'Kas & Bank', href: kasBankIndex(), icon: Wallet },
                  {
                      title: 'Laporan per Unit',
                      href: pilihUnit(),
                      icon: FileText,
                  },
              ]
            : []),
        ...(isYayasan
            ? [
                  {
                      title: 'Rekap Antar Unit',
                      href: konsolidasi(),
                      icon: ChartColumn,
                  },
              ]
            : []),
    ];
    // Jarang dibuka, jadi dilipat supaya menu harian tidak tenggelam.
    const pengaturan = [
        ...(isOperasional
            ? [
                  { title: 'Vendor', href: vendorsIndex(), icon: Store },
                  {
                      title: 'Metode Pembayaran',
                      href: metodePembayaranIndex(),
                      icon: Settings2,
                  },
              ]
            : []),
        ...(role === 'admin'
            ? [
                  {
                      title: 'Unit Sekolah',
                      href: unitsIndex(),
                      icon: Building2,
                  },
                  { title: 'Pengguna', href: usersIndex(), icon: Users },
                  {
                      title: 'Batas Peringatan',
                      href: ewsSettingEdit(),
                      icon: SlidersHorizontal,
                  },
                  {
                      title: 'Klien API',
                      href: apiClientsIndex(),
                      icon: KeyRound,
                  },
              ]
            : []),
    ];
    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain
                    items={[
                        {
                            title: 'Dashboard',
                            href: dashboard(),
                            icon: LayoutGrid,
                        },
                    ]}
                />
                <NavMain items={perencanaan} label="Perencanaan Anggaran" />
                <NavMain items={laporan} label="Laporan Keuangan" />
                {pengaturan.length > 0 && (
                    <NavLipat
                        items={pengaturan}
                        label="Pengaturan"
                        icon={Settings}
                    />
                )}
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
