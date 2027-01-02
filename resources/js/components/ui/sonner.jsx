import { useFlashToast } from '@/hooks/use-flash-toast';
import { usePesanGangguan } from '@/hooks/use-pesan-gangguan';
import { useAppearance } from '@/hooks/use-appearance';
import { Toaster as Sonner } from 'sonner';
function Toaster({
  ...props
}) {
  const {
    appearance
  } = useAppearance();
  useFlashToast();
  usePesanGangguan();
  return <Sonner duration={8000} richColors closeButton toastOptions={{
    style: {
      fontSize: "1rem"
    }
  }} theme={appearance} className="toaster group" position="top-center" style={{
    '--normal-bg': 'var(--popover)',
    '--normal-text': 'var(--popover-foreground)',
    '--normal-border': 'var(--border)'
  }} {...props} />;
}
export { Toaster };
