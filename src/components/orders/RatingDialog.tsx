import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Drawer } from 'vaul';
import {
  ArrowLeft,
  ArrowRight,
  Bike,
  CheckCircle2,
  Loader2,
  Star,
  Store,
  X,
} from 'lucide-react';
import {
  COINS_EARNED_ON_RATING,
  PLACEHOLDER_DELIVERY_PERSON,
  type OrderModel,
} from '../../types/models';
import { useOrdersStore } from '../../stores/ordersStore';
import { useToastStore } from '../../stores/toastStore';

interface RatingDialogProps {
  order: OrderModel | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function RatingDialog({ order, open, onOpenChange }: RatingDialogProps) {
  const submitOrderRatings = useOrdersStore((s) => s.submitOrderRatings);
  const getStoreName = useOrdersStore((s) => s.getStoreName);
  const showToast = useToastStore((s) => s.showToast);

  const [step, setStep] = useState(0);
  const [deliveryRating, setDeliveryRating] = useState(0);
  const [deliveryComment, setDeliveryComment] = useState('');
  const [storeRatings, setStoreRatings] = useState<
    Record<string, { rating: number; comment: string }>
  >({});
  const [isLoading, setIsLoading] = useState(false);
  const [showCoinsReward, setShowCoinsReward] = useState(false);

  const storeIds = order ? Object.keys(order.storeDeliveryPrices) : [];
  const totalSteps = 1 + storeIds.length;
  const isLastStep = step >= totalSteps - 1;

  useEffect(() => {
    if (open && order) {
      setStep(0);
      setDeliveryRating(0);
      setDeliveryComment('');
      const initialStores: Record<string, { rating: number; comment: string }> = {};
      for (const sid of Object.keys(order.storeDeliveryPrices)) {
        initialStores[sid] = { rating: 0, comment: '' };
      }
      setStoreRatings(initialStores);
      setIsLoading(false);
    }
  }, [open, order]);

  const handleSubmit = async () => {
    if (!order) return;
    setIsLoading(true);
    try {
      const { success, coinsEarned } = await submitOrderRatings({
        orderId: order.id,
        deliveryRating,
        deliveryComment: deliveryComment.trim() || undefined,
        storeRatings: Object.fromEntries(
          Object.entries(storeRatings).map(([id, val]) => [
            id,
            { rating: val.rating, comment: val.comment.trim() || undefined },
          ]),
        ),
      });

      onOpenChange(false);
      if (success && coinsEarned) {
        setShowCoinsReward(true);
      } else if (success) {
        showToast('شكراً لتقييمك!', { variant: 'success' });
      }
    } catch {
      showToast('حدث خطأ أثناء إرسال التقييم', { variant: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  const activeStoreId = step > 0 ? storeIds[step - 1] : null;

  return (
    <>
      <Drawer.Root open={open} onOpenChange={onOpenChange}>
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-[80] bg-black/50" />
          <Drawer.Content className="fixed bottom-0 z-[90] flex max-h-[82dvh] flex-col rounded-t-[24px] bg-white outline-none">
            <div dir="rtl" className="flex max-h-[82dvh] flex-col">
              <div className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-[#757575]/30" />

              <div className="scroll-touch flex-1 overflow-y-auto p-5">
                {/* Header */}
                <div className="flex items-center gap-3.5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full">
                    <Star className="h-6 w-6 fill-[#FFA000] text-[#FFA000]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <Drawer.Title className="text-[18px] font-bold text-black">
                      تقييم الطلب
                    </Drawer.Title>
                    <Drawer.Description className="text-[13px] text-[#757575]">
                      ساعدنا في تحسين الخدمة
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

                {/* Progress Indicator */}
                {totalSteps > 1 && (
                  <div className="mt-5 flex gap-1.5">
                    {Array.from({ length: totalSteps }).map((_, idx) => (
                      <div
                        key={idx}
                        className="h-1 flex-1 rounded-full transition-all"
                        style={{
                          backgroundColor:
                            idx <= step ? '#FF7F00' : 'rgba(117,117,117,0.2)',
                          boxShadow:
                            idx === step ? '0 0 4px rgba(255,127,0,0.35)' : 'none',
                        }}
                      />
                    ))}
                  </div>
                )}

                {/* Step Content */}
                <AnimatePresence mode="wait">
                  {step === 0 ? (
                    <motion.div
                      key="delivery"
                      initial={{ opacity: 0, x: -16 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 16 }}
                      transition={{ duration: 0.22 }}
                      className="mt-6 flex flex-col items-center text-center"
                    >
                      <div className="flex h-20 w-20 items-center justify-center rounded-full border-[3px] border-[#0084FF]/20 bg-[#0084FF]/10">
                        <Bike className="h-12 w-12 text-[#0084FF]" />
                      </div>
                      <h3 className="mt-4 text-[17px] font-semibold text-black">
                        كيف كانت خدمة التوصيل؟
                      </h3>
                      <p className="mt-1 text-[14px] text-[#757575]">
                        {PLACEHOLDER_DELIVERY_PERSON.name}
                      </p>
                      <StarPicker
                        rating={deliveryRating}
                        onChange={setDeliveryRating}
                      />
                      <textarea
                        rows={3}
                        value={deliveryComment}
                        onChange={(e) => setDeliveryComment(e.target.value)}
                        placeholder="أضف تعليق (اختياري)..."
                        className="mt-6 w-full resize-none rounded-[14px] border border-[#757575]/15 bg-[#757575]/[0.06] p-3.5 text-[14px] text-black outline-none focus:border-[#FF7F00]/50"
                      />
                    </motion.div>
                  ) : activeStoreId ? (
                    <motion.div
                      key={activeStoreId}
                      initial={{ opacity: 0, x: -16 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 16 }}
                      transition={{ duration: 0.22 }}
                      className="mt-6 flex flex-col items-center text-center"
                    >
                      <div className="flex h-20 w-20 items-center justify-center rounded-full border-[3px] border-[#FF7F00]/20 bg-[#FF7F00]/10">
                        <Store className="h-10 w-10 text-[#FF7F00]" />
                      </div>
                      <h3 className="mt-4 text-[17px] font-semibold text-black">
                        كيف كانت تجربتك مع المتجر؟
                      </h3>
                      <p className="mt-1 text-[14px] text-[#757575]">
                        {getStoreName(activeStoreId)}
                      </p>
                      <StarPicker
                        rating={storeRatings[activeStoreId]?.rating ?? 0}
                        onChange={(rating) =>
                          setStoreRatings((prev) => ({
                            ...prev,
                            [activeStoreId]: {
                              rating,
                              comment: prev[activeStoreId]?.comment ?? '',
                            },
                          }))
                        }
                      />
                      <textarea
                        rows={3}
                        value={storeRatings[activeStoreId]?.comment ?? ''}
                        onChange={(e) =>
                          setStoreRatings((prev) => ({
                            ...prev,
                            [activeStoreId]: {
                              rating: prev[activeStoreId]?.rating ?? 0,
                              comment: e.target.value,
                            },
                          }))
                        }
                        placeholder="أضف تعليق (اختياري)..."
                        className="mt-6 w-full resize-none rounded-[14px] border border-[#757575]/15 bg-[#757575]/[0.06] p-3.5 text-[14px] text-black outline-none focus:border-[#FF7F00]/50"
                      />
                    </motion.div>
                  ) : null}
                </AnimatePresence>

                {/* Actions */}
                <div className="pb-safe mt-6 flex gap-3">
                  {step > 0 && (
                    <button
                      type="button"
                      onClick={() => setStep((s) => s - 1)}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-[14px] bg-[#757575]/10 py-3.5 text-[15px] font-semibold text-[#757575]"
                    >
                      <ArrowRight className="h-[18px] w-[18px]" />
                      <span>السابق</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() =>
                      isLastStep ? void handleSubmit() : setStep((s) => s + 1)
                    }
                    className="flex flex-[2] items-center justify-center gap-2 rounded-[14px] py-3.5 text-[15px] font-semibold text-white shadow-[0_4px_10px_rgba(255,127,0,0.3)]"
                    style={{
                      background:
                        'linear-gradient(135deg, #FF7F00, rgba(255,127,0,0.85))',
                    }}
                  >
                    {isLoading ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <>
                        {isLastStep ? (
                          <CheckCircle2 className="h-[18px] w-[18px]" />
                        ) : (
                          <ArrowLeft className="h-[18px] w-[18px]" />
                        )}
                        <span>{isLastStep ? 'إرسال التقييم' : 'التالي'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>

      {/* Glowing +10 HD Coins Earned Dialog */}
      <AnimatePresence>
        {showCoinsReward && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 p-6"
          >
            <motion.div
              dir="rtl"
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.85, opacity: 0 }}
              className="flex w-full max-w-[340px] flex-col items-center rounded-[24px] bg-white p-6 text-center shadow-[0_0_30px_5px_rgba(255,127,0,0.3)]"
            >
              <div
                className="flex h-[100px] w-[100px] items-center justify-center rounded-full"
                style={{
                  background:
                    'radial-gradient(circle, rgba(255,127,0,0.2) 30%, rgba(255,127,0,0.05) 70%, transparent 100%)',
                }}
              >
                <div className="h-[70px] w-[70px] overflow-hidden rounded-full border-[3px] border-[#FF7F00] shadow-[0_0_15px_2px_rgba(255,127,0,0.4)]">
                  <img
                    src="/images/H2.png"
                    alt="HD Coins"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>

              <h2 className="mt-5 text-[26px] font-bold text-black">تهانينا!</h2>
              <p className="mt-3 text-[16px] text-[#757575]">لقد ربحت</p>

              <div
                className="mt-2 flex items-center gap-2 rounded-[16px] border-[1.5px] border-[#FF7F00]/30 px-6 py-3"
                style={{
                  background:
                    'linear-gradient(225deg, rgba(255,127,0,0.15), rgba(255,127,0,0.08))',
                }}
              >
                <span className="text-[32px] font-extrabold text-[#FF7F00]">
                  +{COINS_EARNED_ON_RATING}
                </span>
                <span className="text-[18px] font-semibold text-[#FF7F00]">
                  HD Coins
                </span>
              </div>

              <p className="mt-4 text-[15px] text-[#757575]">
                شكراً لتقييمك الخدمة!
              </p>
              <p className="mt-0.5 text-[13px] text-[#757575]/70">
                تم إضافة العملات إلى رصيدك
              </p>

              <button
                type="button"
                onClick={() => setShowCoinsReward(false)}
                className="mt-6 w-full rounded-[14px] bg-[#FF7F00] py-3.5 text-[16px] font-semibold text-white"
              >
                رائع!
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function StarPicker({
  rating,
  onChange,
}: {
  rating: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="mt-6 flex items-center justify-center gap-2">
      {[1, 2, 3, 4, 5].map((star) => {
        const active = star <= rating;
        return (
          <motion.button
            key={star}
            type="button"
            whileTap={{ scale: 0.85 }}
            onClick={() => onChange(star)}
            className="p-0.5"
            aria-label={`${star} نجوم`}
          >
            <Star
              className="h-11 w-11 transition-colors"
              style={{
                color: active ? '#FFA000' : 'rgba(117,117,117,0.3)',
                fill: active ? '#FFA000' : 'transparent',
              }}
            />
          </motion.button>
        );
      })}
    </div>
  );
}
