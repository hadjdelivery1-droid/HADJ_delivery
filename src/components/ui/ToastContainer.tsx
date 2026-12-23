import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, XCircle } from 'lucide-react';
import { useToastStore } from '../../stores/toastStore';

export function ToastContainer() {
  const { toasts, dismissToast } = useToastStore();

  return (
    <div className="pointer-events-none fixed bottom-22 left-1/2 z-[120] flex w-full max-w-[440px] -translate-x-1/2 flex-col gap-2 px-4">
      <AnimatePresence>
        {toasts.map((toast) => {
          const bgClass =
            toast.variant === 'success'
              ? 'bg-[#006103]'
              : toast.variant === 'error'
                ? 'bg-[#B30000]'
                : 'bg-[#212121]';

          const Icon =
            toast.variant === 'success'
              ? CheckCircle2
              : toast.variant === 'error'
                ? XCircle
                : Info;

          return (
            <motion.div
              key={toast.id}
              dir="rtl"
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.22 }}
              onClick={() => dismissToast(toast.id)}
              className={`pointer-events-auto flex items-center gap-3 rounded-[12px] px-4 py-3 text-white shadow-lg ${bgClass}`}
            >
              <Icon className="h-5 w-5 shrink-0 text-white" />
              <div className="min-w-0 flex-1 text-right">
                <p className="text-[14px] font-semibold leading-snug">
                  {toast.message}
                </p>
                {toast.subtitle && (
                  <p className="text-[12px] text-white/90">{toast.subtitle}</p>
                )}
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
