import { useFlashToast } from '@/hooks/use-flash-toast';
import { useAppearance } from '@/hooks/use-appearance';
import { Toaster as Sonner } from 'sonner';
function Toaster({
  ...props
}) {
  const {
    appearance
  } = useAppearance();
  useFlashToast();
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
