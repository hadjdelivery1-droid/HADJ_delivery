import { useEffect, useState } from 'react';
import { Drawer } from 'vaul';
import {
  Check,
  CheckCircle2,
  CreditCard,
  Loader2,
  LocateFixed,
  Phone,
  ShoppingBag,
  X,
} from 'lucide-react';
import {
  COINS_FOR_FREE_DELIVERY,
  PAYMENT_METHOD_META,
  type OrderConfirmationResult,
} from '../../types/models';
import { useAuthStore } from '../../stores/authStore';
import { useLocationStore } from '../../stores/locationStore';
import {
  calculateOrderPayment,
  dzdToHdCoins,
  formatDzd,
  formatHdCoins,
  formatHdCoinsShort,
  hdCoinsToDzd,
} from '../../utils/currency';
import { validateConfirmationPhone } from '../../utils/validators';
import { platform } from '../../services/platform';

interface OrderConfirmationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  productsPrice: number;
  deliveryPrice: number;
  itemsCount: number;
  defaultPhoneNumber?: string;
  onResult: (result: OrderConfirmationResult) => void;
}

export function OrderConfirmationDialog({
  open,
  onOpenChange,
  productsPrice,
  deliveryPrice,
  itemsCount,
  defaultPhoneNumber,
  onResult,
}: OrderConfirmationDialogProps) {
  const client = useAuthStore((s) => s.client);
  const {
    currentLocation,
    hasRealLocation,
    addressLabel,
    isLoading: isLocating,
    requestLocation,
  } = useLocationStore();
  const availableCoins = client?.hdCoins ?? 0;

  const [useFreeDelivery, setUseFreeDelivery] = useState(false);
  const [coinsToUse, setCoinsToUse] = useState(0);
  const [phone, setPhone] = useState(defaultPhoneNumber ?? client?.phoneNumber ?? '');
  const [notes, setNotes] = useState('');
  const [phoneError, setPhoneError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setUseFreeDelivery(false);
      setCoinsToUse(0);
      setPhone(defaultPhoneNumber ?? client?.phoneNumber ?? '');
      setNotes('');
      setPhoneError(null);
    }
  }, [open, defaultPhoneNumber, client?.phoneNumber]);

  const canUseFreeDelivery = availableCoins >= COINS_FOR_FREE_DELIVERY;
  const coinsAfterFreeDelivery =
    useFreeDelivery && canUseFreeDelivery
      ? availableCoins - COINS_FOR_FREE_DELIVERY
      : availableCoins;
  const effectiveDelivery =
    useFreeDelivery && canUseFreeDelivery ? 0 : deliveryPrice;
  const maxCoinsForPayment = Math.min(
    coinsAfterFreeDelivery,
    dzdToHdCoins(productsPrice + effectiveDelivery),
  );

  const details = calculateOrderPayment({
    productsPrice,
    deliveryPrice,
    availableCoins,
    useFreeDelivery,
    coinsForProducts: coinsToUse,
  });

  const sliderProgress =
    maxCoinsForPayment > 0 ? (details.coinsUsedForPayment / maxCoinsForPayment) * 100 : 0;

  const handleToggleFreeDelivery = () => {
    platform.haptics.selection();
    const nextFree = !useFreeDelivery;
    const nextEffectiveDelivery = nextFree && canUseFreeDelivery ? 0 : deliveryPrice;
    const nextRemaining =
      nextFree && canUseFreeDelivery
        ? availableCoins - COINS_FOR_FREE_DELIVERY
        : availableCoins;
    const nextMax = Math.min(
      nextRemaining,
      dzdToHdCoins(productsPrice + nextEffectiveDelivery),
    );
    setUseFreeDelivery(nextFree);
    setCoinsToUse((prev) => Math.max(0, Math.min(prev, nextMax)));
  };

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateConfirmationPhone(phone);
    if (err) {
      setPhoneError(err);
      return;
    }
    setPhoneError(null);
    platform.haptics.medium();
    onResult({
      confirmed: true,
      paymentMethod: details.paymentMethod,
      usedCoins: details.totalCoinsUsed,
      usedCoinsValueDzd: details.coinsValueDzd,
      freeDeliveryUsed: details.freeDeliveryUsed,
      phoneNumber: phone.trim(),
      notes: notes.trim() || undefined,
      cashRequired: details.cashRequired,
      coinsForProducts: details.coinsUsedForPayment,
    });
  };

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-[80] bg-black/50" />
        <Drawer.Content className="fixed bottom-0 z-[90] flex max-h-[90dvh] flex-col rounded-t-[24px] bg-white outline-none">
          <div dir="rtl" className="flex max-h-[90dvh] flex-col">
            {/* Handle bar */}
            <div className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-[#757575]/30" />

            {/* Header */}
            <div className="flex shrink-0 items-center gap-3.5 p-5">
              <div className="flex h-12 w-12 items-center justify-center rounded-[14px] bg-[#FF7F00]/10">
                <ShoppingBag className="h-6 w-6 text-[#FF7F00]" />
              </div>
              <div className="min-w-0 flex-1">
                <Drawer.Title className="text-[20px] font-bold text-black">
                  تأكيد الطلب
                </Drawer.Title>
                <Drawer.Description className="text-[14px] text-[#757575]">
                  {itemsCount} منتج
                </Drawer.Description>
              </div>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="rounded-full p-2 text-[#757575] transition hover:bg-gray-100"
                aria-label="إغلاق"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable form */}
            <form
              onSubmit={handleConfirm}
              className="scroll-touch flex-1 overflow-y-auto px-5 pb-6"
            >
              {/* Order Summary */}
              <div className="rounded-[16px] bg-[#FFF3E0] p-4">
                <SummaryRow label="سعر المنتجات" value={formatDzd(productsPrice)} />
                <div className="mt-2">
                  <SummaryRow label="التوصيل" value={formatDzd(deliveryPrice)} />
                </div>
                <div className="my-3 h-[1px] bg-black/10" />
                <SummaryRow
                  label="الإجمالي"
                  value={formatDzd(productsPrice + deliveryPrice)}
                  bold
                />
              </div>

              {/* Coins Balance */}
              {availableCoins > 0 && (
                <div
                  className="mt-4 flex items-center gap-3.5 rounded-[16px] border-[1.5px] border-[#FF7F00]/20 p-4"
                  style={{
                    background:
                      'linear-gradient(225deg, rgba(255,127,0,0.1), rgba(255,127,0,0.05))',
                  }}
                >
                  <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full border-2 border-[#FF7F00]/30 bg-[#FF7F00]/15">
                    <img
                      src="/images/H2.png"
                      alt="HD Coin"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] text-[#757575]">رصيد عملات HD</p>
                    <p className="text-[18px] font-bold text-[#FF7F00]">
                      {formatHdCoins(availableCoins)}
                    </p>
                  </div>
                  <span className="text-[12px] text-[#757575]">
                    ≈ {formatDzd(hdCoinsToDzd(availableCoins))}
                  </span>
                </div>
              )}

              {/* Free Delivery Toggle */}
              {canUseFreeDelivery && (
                <button
                  type="button"
                  onClick={handleToggleFreeDelivery}
                  className="mt-4 flex w-full items-center gap-3.5 rounded-[16px] border-[1.5px] p-4 text-right transition"
                  style={{
                    backgroundColor: useFreeDelivery
                      ? 'rgba(0,97,3,0.1)'
                      : '#FFFFFF',
                    borderColor: useFreeDelivery
                      ? '#006103'
                      : 'rgba(117,117,117,0.2)',
                  }}
                >
                  <div
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] border-2"
                    style={{
                      backgroundColor: useFreeDelivery ? '#006103' : 'transparent',
                      borderColor: useFreeDelivery ? '#006103' : '#757575',
                    }}
                  >
                    {useFreeDelivery && <Check className="h-4 w-4 text-white" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p
                      className="text-[15px] font-semibold"
                      style={{ color: useFreeDelivery ? '#006103' : '#FF7F00' }}
                    >
                      توصيل مجاني
                    </p>
                    <p className="text-[12px] text-[#757575]">
                      استخدم {COINS_FOR_FREE_DELIVERY} عملة HD للتوصيل المجاني
                    </p>
                  </div>
                  {useFreeDelivery && (
                    <span className="rounded-[12px] bg-[#006103] px-2.5 py-1 text-[12px] font-semibold text-white">
                      -{formatDzd(deliveryPrice)}
                    </span>
                  )}
                </button>
              )}

              {/* Coins Payment Slider */}
              {coinsAfterFreeDelivery > 0 && (
                <div className="mt-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[15px] font-semibold text-black">
                      استخدام العملات للدفع
                    </span>
                    <span className="text-[13px] font-semibold text-[#FF7F00]">
                      {formatHdCoinsShort(details.coinsUsedForPayment)} ={' '}
                      {formatDzd(details.coinsValueDzd)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(1, maxCoinsForPayment)}
                    step={1}
                    value={details.coinsUsedForPayment}
                    disabled={maxCoinsForPayment <= 0}
                    onChange={(e) => {
                      platform.haptics.selection();
                      setCoinsToUse(Number(e.target.value));
                    }}
                    className="hd-slider mt-3 w-full"
                    style={{
                      background: `linear-gradient(to left, #FF7F00 ${sliderProgress}%, rgba(255,127,0,0.2) ${sliderProgress}%)`,
                    }}
                  />
                  <div className="mt-1.5 flex items-center justify-between text-[12px] text-[#757575]">
                    <span>0</span>
                    <span>متاح: {formatHdCoinsShort(coinsAfterFreeDelivery)}</span>
                  </div>
                </div>
              )}

              {/* Payment Summary */}
              <div className="mt-5 rounded-[16px] border-[1.5px] border-[#FF7F00]/20 bg-[#FF7F00]/5 p-4">
                <div className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-[#FF7F00]" />
                  <span className="text-[14px] text-[#757575]">طريقة الدفع:</span>
                  <div className="flex-1" />
                  <span className="rounded-[8px] bg-[#FF7F00]/10 px-2.5 py-1 text-[13px] font-semibold text-[#FF7F00]">
                    {PAYMENT_METHOD_META[details.paymentMethod].arabicName}
                  </span>
                </div>

                {details.totalCoinsUsed > 0 && (
                  <div className="mt-3 flex items-center justify-between text-[14px]">
                    <span className="text-[#757575]">العملات المستخدمة</span>
                    <span className="font-semibold text-[#006103]">
                      -{formatHdCoinsShort(details.totalCoinsUsed)}
                    </span>
                  </div>
                )}

                {details.freeDeliveryUsed && (
                  <div className="mt-2 flex items-center justify-between text-[14px]">
                    <span className="text-[#757575]">خصم التوصيل</span>
                    <span className="font-semibold text-[#006103]">
                      -{formatDzd(deliveryPrice)}
                    </span>
                  </div>
                )}

                <div className="my-3 h-[1px] bg-black/10" />
                <div className="flex items-center justify-between">
                  <span className="text-[16px] font-bold text-black">
                    المبلغ النقدي
                  </span>
                  <span className="text-[20px] font-extrabold text-[#FF7F00]">
                    {formatDzd(details.cashRequired)}
                  </span>
                </div>
              </div>

              {/* Delivery GPS Location Strip */}
              <div className="mt-5">
                <label className="text-[15px] font-semibold text-black">
                  موقع التوصيل (GPS)
                </label>
                <div className="mt-2 flex items-center gap-3 rounded-[14px] border border-[#FF7F00]/20 bg-[#FFF3E0] px-3.5 py-3">
                  <LocateFixed className="h-5 w-5 shrink-0 text-[#FF7F00]" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-semibold text-black">
                      {addressLabel}
                    </p>
                    <p dir="ltr" className="text-right text-[11px] text-[#757575]">
                      {currentLocation.latitude.toFixed(5)}, {currentLocation.longitude.toFixed(5)}
                      {hasRealLocation ? ' • GPS' : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isLocating}
                    onClick={() => void requestLocation(true)}
                    className="shrink-0 rounded-[10px] bg-[#FF7F00] px-3 py-1.5 text-[12px] font-bold text-white transition active:scale-95 disabled:opacity-70"
                  >
                    {isLocating ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : hasRealLocation ? (
                      'تحديث'
                    ) : (
                      'تفعيل GPS'
                    )}
                  </button>
                </div>
              </div>

              {/* Phone Field */}
              <div className="mt-5">
                <label className="text-[15px] font-semibold text-black">
                  رقم الهاتف للتوصيل
                </label>
                <div
                  dir="ltr"
                  className={`mt-2 flex h-[54px] items-center gap-3 rounded-[14px] bg-[#FFF3E0] px-4 ${
                    phoneError
                      ? 'border-[1.5px] border-[#B30000]'
                      : 'focus-within:ring-2 focus-within:ring-[#FF7F00]'
                  }`}
                >
                  <Phone className="h-5 w-5 text-[#FF7F00]" />
                  <input
                    type="tel"
                    dir="ltr"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (phoneError) setPhoneError(null);
                    }}
                    placeholder="05XXXXXXXX"
                    className="h-full w-full bg-transparent text-center text-[18px] font-semibold text-black outline-none placeholder:text-[#757575]/50"
                  />
                </div>
                {phoneError && (
                  <p className="mt-1 text-[12px] font-semibold text-[#B30000]">
                    {phoneError}
                  </p>
                )}
              </div>

              {/* Notes Field */}
              <div className="mt-4">
                <label className="text-[15px] font-semibold text-black">
                  ملاحظات (اختياري)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="أي تعليمات خاصة للتوصيل..."
                  className="mt-2 w-full resize-none rounded-[14px] bg-[#FFF3E0] p-3.5 text-[14px] text-black outline-none placeholder:text-[#757575]/50 focus:ring-2 focus:ring-[#FF7F00]"
                />
              </div>

              {/* Confirm Button */}
              <button
                type="submit"
                className="pb-safe mt-6 flex w-full items-center justify-center gap-2.5 rounded-[16px] bg-[#FF7F00] py-4 text-white transition active:scale-[0.98]"
              >
                <CheckCircle2 className="h-[22px] w-[22px]" />
                <span className="text-[18px] font-bold">تأكيد الطلب</span>
                <span className="rounded-[8px] bg-white/20 px-2.5 py-1 text-[14px] font-semibold">
                  {formatDzd(details.cashRequired)}
                </span>
              </button>
            </form>
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

function SummaryRow({
  label,
  value,
  bold = false,
}: {
  label: string;
  value: string;
  bold?: boolean;
}) {
  return (
    <div className="flex items-center justify-between">
      <span
        className={
          bold
            ? 'text-[16px] font-bold text-black'
            : 'text-[14px] font-medium text-[#757575]'
        }
      >
        {label}
      </span>
      <span
        className={
          bold
            ? 'text-[18px] font-bold text-[#FF7F00]'
            : 'text-[14px] font-semibold text-black'
        }
      >
        {value}
      </span>
    </div>
  );
}
