import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Banknote,
  Bike,
  ChevronRight,
  Loader2,
  MapPin,
  PenLine,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import {
  ANYTHING_DELIVERY_PRICE,
  COINS_FOR_FREE_DELIVERY,
  CUSTOM_STORE_ID,
  FALLBACK_IMAGE,
  type OrderConfirmationResult,
  type OrderModel,
} from '../types/models';
import { useAuthStore } from '../stores/authStore';
import { useCartStore } from '../stores/cartStore';
import { useOrdersStore } from '../stores/ordersStore';
import { useToastStore } from '../stores/toastStore';
import { OrderConfirmationDialog } from '../components/orders/OrderConfirmationDialog';

interface AnythingPageProps {
  onBack: () => void;
  onOrderCreated: (order: OrderModel) => void;
}

export function AnythingPage({ onBack, onOrderCreated }: AnythingPageProps) {
  const client = useAuthStore((s) => s.client);
  const addCustomItem = useCartStore((s) => s.addCustomItem);
  const removeItem = useCartStore((s) => s.removeItem);
  const placeOrder = useOrdersStore((s) => s.placeOrder);
  const showToast = useToastStore((s) => s.showToast);

  const [description, setDescription] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingItemId, setPendingItemId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const isInputValid = description.trim().length > 0;
  const canGetFreeDelivery = (client?.hdCoins ?? 0) >= COINS_FOR_FREE_DELIVERY;

  const handleOpenConfirm = () => {
    if (!isInputValid || isLoading) return;
    const customItem = addCustomItem(description.trim());
    setPendingItemId(customItem.id);
    setConfirmOpen(true);
  };

  const handleConfirmResult = async (result: OrderConfirmationResult) => {
    setConfirmOpen(false);
    if (!result.confirmed) {
      if (pendingItemId) removeItem(pendingItemId);
      setPendingItemId(null);
      return;
    }

    setIsLoading(true);
    try {
      const order = await placeOrder({
        items: [
          {
            itemId: pendingItemId ?? `custom_${Date.now()}`,
            itemName: description.trim(),
            itemPrice: 0,
            itemImage: '/images/anything.png',
            storeId: CUSTOM_STORE_ID,
            storeName: 'اطلب أي شيء',
            quantity: 1,
            totalPrice: 0,
          },
        ],
        productsPrice: 0,
        deliveryPrice: ANYTHING_DELIVERY_PRICE,
        storeDeliveryPrices: { [CUSTOM_STORE_ID]: ANYTHING_DELIVERY_PRICE },
        confirmation: result,
        isAnythingOrder: true,
        anythingDescription: description.trim(),
      });

      if (pendingItemId) removeItem(pendingItemId);
      setPendingItemId(null);

      if (order) {
        setDescription('');
        onOrderCreated(order);
      } else {
        showToast('فشل في إنشاء الطلب', { variant: 'error' });
      }
    } catch {
      showToast('حدث خطأ أثناء معالجة الطلب', { variant: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div dir="rtl" className="relative h-full w-full overflow-hidden bg-white">
      {/* Top Hero Image (35vh) */}
      <div className="relative h-[35%] w-full">
        <img
          src={FALLBACK_IMAGE}
          alt="اطلب أي شيء"
          className="h-full w-full object-cover"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.5) 100%)',
          }}
        />

        {/* Back button */}
        <button
          type="button"
          onClick={onBack}
          aria-label="رجوع"
          style={{ top: 'calc(12px + var(--safe-top))' }}
          className="absolute right-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 shadow-md transition active:scale-95"
        >
          <ChevronRight className="h-6 w-6 text-black" />
        </button>
      </div>

      {/* Overlapping rounded-top card */}
      <motion.div
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="scroll-touch absolute bottom-0 left-0 right-0 top-[calc(35%-30px)] overflow-y-auto rounded-t-[30px] bg-white px-5 pb-24 pt-6 shadow-[0_-5px_20px_rgba(0,0,0,0.1)]"
      >
        <h1 className="text-[28px] font-bold text-black">اطلب أي شيء</h1>

        {/* Status & location row */}
        <div className="mt-3 flex items-center">
          <span className="h-2.5 w-2.5 rounded-full bg-[#006103]" />
          <span className="mr-2 text-[14px] font-medium text-[#006103]">
            مفتوح
          </span>
          <div className="flex-1" />
          <MapPin className="h-[18px] w-[18px] text-[#757575]" />
          <span className="mr-1 text-[14px] text-[#757575]">قايس</span>
        </div>

        {/* Delivery Info Card */}
        <div className="mt-6 rounded-[16px] border border-[#FF7F00]/20 bg-[#FFF3E0] p-4">
          <div className="flex items-center">
            <Bike className="h-[22px] w-[22px] text-[#FF7F00]" />
            <span className="mr-2.5 text-[15px] text-black">سعر التوصيل:</span>
            <div className="flex-1" />
            <span className="text-[16px] font-bold text-[#FF7F00]">
              {Math.trunc(ANYTHING_DELIVERY_PRICE)} دج
            </span>
          </div>

          {canGetFreeDelivery && (
            <div className="mt-3 flex items-center gap-2 rounded-[10px] bg-[#FF7F00]/10 px-3 py-2">
              <Sparkles className="h-[18px] w-[18px] shrink-0 text-[#FF7F00]" />
              <span className="text-[12px] text-[#FF7F00]">
                يمكنك الحصول على توصيل مجاني باستخدام {COINS_FOR_FREE_DELIVERY}{' '}
                عملة HD
              </span>
            </div>
          )}

          <div className="mt-3 flex items-center gap-2.5">
            <Banknote className="h-6 w-6 shrink-0 text-[#006103]" />
            <span className="text-[19px] font-semibold text-[#006103]">
              الدفع نقداً عند التوصيل
            </span>
          </div>
        </div>

        {/* Input Field */}
        <div className="mt-6 rounded-[16px] bg-white shadow-[0_2px_10px_rgba(0,0,0,0.05)]">
          <div className="relative flex items-start rounded-[16px] border border-[#757575]/30 p-4 focus-within:border-2 focus-within:border-[#FF7F00]">
            <PenLine className="ml-2 mt-1 h-6 w-6 shrink-0 text-[#757575]" />
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              placeholder={
                'أدخل اسم المنتج أو الخدمة التي تريدها...\n\nمثال: توصيل طرد ، استخراج ورقة'
              }
              className="w-full resize-none bg-transparent text-right text-[16px] text-black outline-none placeholder:text-[14px] placeholder:text-[#757575]"
            />
          </div>
        </div>

        {/* Order Now Button */}
        <button
          type="button"
          disabled={!isInputValid || isLoading}
          onClick={handleOpenConfirm}
          className="mt-5 flex h-[54px] w-full items-center justify-center gap-2.5 rounded-[14px] text-[17px] font-bold transition active:scale-[0.98]"
          style={{
            backgroundColor: isInputValid
              ? '#FF7F00'
              : 'rgba(117,117,117,0.3)',
            color: isInputValid ? '#FFFFFF' : '#757575',
            boxShadow: isInputValid
              ? '0 4px 12px rgba(255,127,0,0.4)'
              : 'none',
          }}
        >
          {isLoading ? (
            <Loader2 className="h-6 w-6 animate-spin text-white" />
          ) : (
            <>
              <ShoppingBag className="h-[22px] w-[22px]" />
              <span>اطلب الآن</span>
            </>
          )}
        </button>
      </motion.div>

      <OrderConfirmationDialog
        open={confirmOpen}
        onOpenChange={(open) => {
          setConfirmOpen(open);
          if (!open && pendingItemId) {
            removeItem(pendingItemId);
            setPendingItemId(null);
          }
        }}
        productsPrice={0}
        deliveryPrice={ANYTHING_DELIVERY_PRICE}
        itemsCount={1}
        defaultPhoneNumber={client?.phoneNumber}
        onResult={(result) => void handleConfirmResult(result)}
      />
    </div>
  );
}
