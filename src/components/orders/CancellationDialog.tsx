import { useEffect, useState } from 'react';
import { Drawer } from 'vaul';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  X,
  XCircle,
} from 'lucide-react';
import {
  CANCELLATION_REASONS,
  type CancellationReason,
  type OrderModel,
} from '../../types/models';
import { useOrdersStore } from '../../stores/ordersStore';
import { useToastStore } from '../../stores/toastStore';
import { getShortOrderId } from '../../utils/dates';

interface CancellationDialogProps {
  order: OrderModel | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CancellationDialog({
  order,
  open,
  onOpenChange,
}: CancellationDialogProps) {
  const cancelOrder = useOrdersStore((s) => s.cancelOrder);
  const showToast = useToastStore((s) => s.showToast);

  const [selectedReason, setSelectedReason] = useState<CancellationReason | null>(null);
  const [note, setNote] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setSelectedReason(null);
      setNote('');
      setIsLoading(false);
    }
  }, [open]);

  if (!order) return null;

  const handleConfirm = async () => {
    if (!selectedReason) {
      showToast('الرجاء اختيار سبب الإلغاء', { variant: 'error' });
      return;
    }
    setIsLoading(true);
    try {
      const ok = await cancelOrder(order.id, selectedReason, note.trim() || undefined);
      onOpenChange(false);
      if (ok) {
        showToast('تم إلغاء الطلب بنجاح', {
          variant: 'success',
          subtitle:
            order.usedCoins > 0
              ? `تم استرداد ${order.usedCoins} عملة HD`
              : undefined,
        });
      }
    } catch {
      showToast('حدث خطأ أثناء إلغاء الطلب', { variant: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-[80] bg-black/50" />
        <Drawer.Content className="fixed bottom-0 z-[90] flex max-h-[75dvh] flex-col rounded-t-[24px] bg-white outline-none">
          <div dir="rtl" className="flex max-h-[75dvh] flex-col">
            <div className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-[#757575]/30" />

            <div className="scroll-touch flex-1 overflow-y-auto p-5">
              {/* Header */}
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#B30000]/12">
                  <XCircle className="h-6 w-6 text-[#B30000]" />
                </div>
                <div className="min-w-0 flex-1">
                  <Drawer.Title className="text-[18px] font-bold text-black">
                    إلغاء الطلب
                  </Drawer.Title>
                  <Drawer.Description dir="ltr" className="text-right text-[13px] text-[#757575]">
                    #{getShortOrderId(order.id, 8)}
                  </Drawer.Description>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  className="p-1.5 text-[#757575]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Warning Banner */}
              <div className="mt-6 flex items-center gap-3 rounded-[12px] border border-[#FFA000]/30 bg-[#FFA000]/10 p-3.5">
                <AlertTriangle className="h-[22px] w-[22px] shrink-0 text-[#FFA000]" />
                <p className="text-[13px] leading-[1.4] text-[#FFA000]">
                  هل أنت متأكد من إلغاء الطلب؟ لا يمكن التراجع عن هذا الإجراء.
                </p>
              </div>

              {/* Reason Chips */}
              <h3 className="mt-6 text-[15px] font-semibold text-black">
                اختر سبب الإلغاء
              </h3>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {CANCELLATION_REASONS.map((reason) => {
                  const isSelected = selectedReason === reason.value;
                  return (
                    <button
                      key={reason.value}
                      type="button"
                      onClick={() => setSelectedReason(reason.value)}
                      className="flex items-center gap-1.5 rounded-[25px] border-[1.5px] px-4 py-2.5 text-[13px] transition"
                      style={{
                        backgroundColor: isSelected
                          ? 'rgba(179,0,0,0.12)'
                          : 'rgba(117,117,117,0.08)',
                        borderColor: isSelected
                          ? 'rgba(179,0,0,0.4)'
                          : 'rgba(117,117,117,0.2)',
                        color: isSelected ? '#B30000' : '#000000',
                        fontWeight: isSelected ? 600 : 500,
                      }}
                    >
                      {isSelected && <CheckCircle2 className="h-4 w-4" />}
                      <span>{reason.arabicName}</span>
                    </button>
                  );
                })}
              </div>

              {/* Note Field (only for "other") */}
              {selectedReason === 'other' && (
                <div className="mt-5">
                  <label className="text-[14px] font-medium text-[#757575]">
                    تفاصيل إضافية (اختياري)
                  </label>
                  <textarea
                    rows={3}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="اكتب تفاصيل سبب الإلغاء..."
                    className="mt-2.5 w-full resize-none rounded-[14px] border border-[#757575]/20 bg-[#757575]/[0.08] p-3.5 text-[14px] text-black outline-none focus:border-[#B30000]/50"
                  />
                </div>
              )}

              {/* Actions */}
              <div className="pb-safe mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  className="flex-1 rounded-[14px] bg-[#757575]/10 py-3.5 text-[15px] font-semibold text-[#757575]"
                >
                  تراجع
                </button>
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => void handleConfirm()}
                  className="flex flex-[2] items-center justify-center gap-2 rounded-[14px] py-3.5 text-[15px] font-semibold text-white shadow-[0_4px_10px_rgba(179,0,0,0.3)]"
                  style={{
                    background:
                      'linear-gradient(135deg, #B30000, rgba(179,0,0,0.8))',
                  }}
                >
                  {isLoading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <>
                      <XCircle className="h-[18px] w-[18px]" />
                      <span>تأكيد الإلغاء</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
