import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bike,
  CheckCircle2,
  Loader2,
  Minus,
  Plus,
  ReceiptText,
  Store,
  Trash2,
} from 'lucide-react';
import {
  FALLBACK_IMAGE,
  type CartItemModel,
  type OrderConfirmationResult,
  type OrderModel,
} from '../types/models';
import { useAuthStore } from '../stores/authStore';
import { useCartStore } from '../stores/cartStore';
import { useOrdersStore } from '../stores/ordersStore';
import { useToastStore } from '../stores/toastStore';
import { LottiePlayer } from '../components/ui/LottiePlayer';
import { OrderConfirmationDialog } from '../components/orders/OrderConfirmationDialog';

interface ShoppingCartPageProps {
  onStartShopping: () => void;
  onOrderCreated: (order: OrderModel) => void;
}

export function ShoppingCartPage({
  onStartShopping,
  onOrderCreated,
}: ShoppingCartPageProps) {
  const client = useAuthStore((s) => s.client);
  const itemsMap = useCartStore((s) => s.items);
  const increment = useCartStore((s) => s.increment);
  const decrement = useCartStore((s) => s.decrement);
  const removeItem = useCartStore((s) => s.removeItem);
  const clearCart = useCartStore((s) => s.clearCart);
  const getProductsPrice = useCartStore((s) => s.getProductsPrice);
  const getDeliveryPrice = useCartStore((s) => s.getDeliveryPrice);
  const getStoreDeliveryPrices = useCartStore((s) => s.getStoreDeliveryPrices);
  const getTotalPrice = useCartStore((s) => s.getTotalPrice);
  const getTotalItemsCount = useCartStore((s) => s.getTotalItemsCount);
  const toOrderItems = useCartStore((s) => s.toOrderItems);

  const placeOrder = useOrdersStore((s) => s.placeOrder);
  const showToast = useToastStore((s) => s.showToast);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(
    null,
  );

  const cartItems = Object.values(itemsMap);
  const totalItemsCount = getTotalItemsCount();
  const productsPrice = getProductsPrice();
  const deliveryPrice = getDeliveryPrice();
  const totalPrice = getTotalPrice();

  const handleConfirmResult = async (result: OrderConfirmationResult) => {
    setConfirmOpen(false);
    if (!result.confirmed) return;

    setIsLoading(true);
    try {
      const order = await placeOrder({
        items: toOrderItems(),
        productsPrice,
        deliveryPrice,
        storeDeliveryPrices: getStoreDeliveryPrices(),
        confirmation: result,
      });

      if (order) {
        clearCart();
        showToast('تم تأكيد الطلب بنجاح!', {
          variant: 'success',
          subtitle:
            result.usedCoins > 0
              ? `تم خصم ${result.usedCoins} عملة HD`
              : undefined,
        });
        onOrderCreated(order);
      } else {
        showToast('رصيد العملات غير كافٍ', { variant: 'error' });
      }
    } catch {
      showToast('حدث خطأ أثناء تأكيد الطلب', { variant: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  if (cartItems.length === 0) {
    return (
      <div
        dir="rtl"
        className="flex h-full flex-col items-center justify-center bg-white p-8 text-center"
      >
        <div className="h-[120px] w-[120px] overflow-hidden rounded-full bg-white">
          <LottiePlayer
            src="/lottie/shoppingcart.json"
            className="h-full w-full"
          />
        </div>
        <h2 className="mt-7 text-[22px] font-bold text-black">
          عربة التسوق فارغة
        </h2>
        <p className="mt-3 text-[15px] leading-[1.6] text-[#757575]">
          لم تقم بإضافة أي منتجات بعد
          <br />
          تصفح المتاجر وأضف منتجاتك المفضلة
        </p>
        <button
          type="button"
          onClick={onStartShopping}
          className="mt-8 flex items-center gap-2.5 rounded-[30px] px-8 py-3.5 text-[16px] font-semibold text-white shadow-[0_4px_12px_rgba(255,127,0,0.3)] transition active:scale-95"
          style={{
            background: 'linear-gradient(135deg, #FF7F00, rgba(255,127,0,0.8))',
          }}
        >
          <Store className="h-5 w-5" />
          <span>تصفح المتاجر</span>
        </button>
      </div>
    );
  }

  return (
    <div dir="rtl" className="relative flex h-full flex-col bg-white">
      <div className="scroll-touch flex-1 overflow-y-auto px-4 pb-6 pt-4">
        {/* Header */}
        <div className="mb-3 flex items-center gap-3">
          <div className="flex h-[42px] w-[42px] items-center justify-center overflow-hidden rounded-full bg-[#FF7F00]/10">
            <LottiePlayer
              src="/lottie/shoppingcart.json"
              className="h-full w-full"
            />
          </div>
          <h2 className="text-[22px] font-bold text-black">المنتجات</h2>
          <div className="flex-1" />
          <span className="rounded-[20px] bg-[#FF7F00]/10 px-3.5 py-1.5 text-[13px] font-semibold text-[#FF7F00]">
            {totalItemsCount} عنصر
          </span>
        </div>

        {/* Cart items */}
        <div className="flex flex-col gap-3">
          <AnimatePresence>
            {cartItems.map((entry) => (
              <CartItemRow
                key={entry.item.id}
                entry={entry}
                onRemove={() =>
                  setDeleteTarget({ id: entry.item.id, name: entry.item.name })
                }
                onIncrement={() => increment(entry.item.id)}
                onDecrement={() => decrement(entry.item.id)}
              />
            ))}
          </AnimatePresence>
        </div>

        {/* OrderSummaryCard */}
        <div className="my-4 rounded-[22px] border border-[#FF7F00]/10 bg-white p-5 shadow-[0_4px_20px_rgba(255,127,0,0.08)]">
          <div className="mb-[18px] flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FF7F00]/10">
              <ReceiptText className="h-[18px] w-[18px] text-[#FF7F00]" />
            </div>
            <h3 className="text-[17px] font-bold text-black">ملخص الطلب</h3>
          </div>

          <SummaryLine label="عدد المنتجات" value={`${totalItemsCount} منتج`} />
          <div className="mt-3">
            <SummaryLine
              label="سعر المنتجات"
              value={`${Math.trunc(productsPrice)} دج`}
            />
          </div>
          <div className="mt-3">
            <SummaryLine
              label="سعر التوصيل"
              value={`${Math.trunc(deliveryPrice)} دج`}
              icon={<Bike className="h-[18px] w-[18px] text-[#757575]" />}
            />
          </div>

          <div
            className="my-4 h-[2px] rounded-full"
            style={{
              background:
                'linear-gradient(90deg, transparent, rgba(255,127,0,0.3), rgba(255,127,0,0.3), transparent)',
            }}
          />

          <SummaryLine
            label="الإجمالي"
            value={`${Math.trunc(totalPrice)} دج`}
            highlighted
          />
        </div>
      </div>

      {/* ConfirmOrderButton sticky bar */}
      <div className="shrink-0 bg-white px-4 py-3 shadow-[0_-4px_20px_rgba(0,0,0,0.08)]">
        <motion.button
          type="button"
          whileTap={{ scale: 0.95 }}
          disabled={isLoading}
          onClick={() => setConfirmOpen(true)}
          className="flex h-[56px] w-full items-center justify-center gap-2.5 rounded-[28px] text-white shadow-[0_6px_16px_rgba(255,127,0,0.35)]"
          style={{
            background:
              'linear-gradient(135deg, #FF7F00, rgba(255,127,0,0.85))',
          }}
        >
          {isLoading ? (
            <Loader2 className="h-6 w-6 animate-spin" />
          ) : (
            <>
              <CheckCircle2 className="h-[22px] w-[22px]" />
              <span className="text-[17px] font-bold">تأكيد الطلب</span>
              <span className="rounded-[20px] px-2.5 py-1 text-[15px] font-extrabold">
                {Math.trunc(totalPrice)} دج
              </span>
            </>
          )}
        </motion.button>
      </div>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-6"
          >
            <motion.div
              dir="rtl"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-[330px] rounded-[20px] bg-white p-6 text-center shadow-xl"
            >
              <h3 className="text-[18px] font-bold text-black">حذف المنتج</h3>
              <p className="mt-3 text-[15px] text-[#757575]">
                هل تريد حذف &quot;{deleteTarget.name}&quot; من السلة؟
              </p>
              <div className="mt-6 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="px-6 py-2.5 text-[15px] font-semibold text-[#757575]"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  onClick={() => {
                    removeItem(deleteTarget.id);
                    setDeleteTarget(null);
                  }}
                  className="rounded-[12px] bg-red-600 px-6 py-2.5 text-[15px] font-semibold text-white"
                >
                  حذف
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <OrderConfirmationDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        productsPrice={productsPrice}
        deliveryPrice={deliveryPrice}
        itemsCount={totalItemsCount}
        defaultPhoneNumber={client?.phoneNumber}
        onResult={(res) => void handleConfirmResult(res)}
      />
    </div>
  );
}

function CartItemRow({
  entry,
  onRemove,
  onIncrement,
  onDecrement,
}: {
  entry: CartItemModel;
  onRemove: () => void;
  onIncrement: () => void;
  onDecrement: () => void;
}) {
  const lineTotal = entry.item.price * entry.quantity;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.94 }}
      className="flex items-center gap-3 rounded-[18px] bg-white p-3 shadow-[0_2px_10px_rgba(0,0,0,0.04)]"
    >
      {/* Delete circle button */}
      <button
        type="button"
        onClick={onRemove}
        aria-label="حذف"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-500/10 text-red-600 transition active:scale-95"
      >
        <Trash2 className="h-5 w-5" />
      </button>

      {/* Info + Stepper */}
      <div className="min-w-0 flex-1">
        <h4 className="truncate text-[15px] font-bold text-black">
          {entry.item.name}
        </h4>
        <p className="mt-1 text-[16px] font-extrabold text-[#FF7F00]">
          {Math.trunc(lineTotal)} دج
        </p>

        <div className="mt-2 inline-flex items-center rounded-[25px] border border-[#FF7F00]/20 bg-white px-1.5 py-1">
          <button
            type="button"
            disabled={entry.quantity <= 1}
            onClick={onDecrement}
            aria-label="إنقاص"
            className="flex h-8 w-8 items-center justify-center rounded-full"
            style={{
              backgroundColor:
                entry.quantity > 1
                  ? 'rgba(255,127,0,0.1)'
                  : 'rgba(158,158,158,0.1)',
              color: entry.quantity > 1 ? '#FF7F00' : '#9E9E9E',
            }}
          >
            <Minus className="h-[18px] w-[18px]" />
          </button>

          <motion.span
            key={entry.quantity}
            initial={{ scale: 0.7 }}
            animate={{ scale: 1 }}
            className="w-10 text-center text-[16px] font-bold text-black"
          >
            {entry.quantity}
          </motion.span>

          <button
            type="button"
            onClick={onIncrement}
            aria-label="زيادة"
            className="flex h-8 w-8 items-center justify-center rounded-full text-white shadow-[0_2px_6px_rgba(255,127,0,0.3)]"
            style={{
              background:
                'linear-gradient(135deg, #FF7F00, rgba(255,127,0,0.8))',
            }}
          >
            <Plus className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>

      {/* Product image */}
      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-[14px] bg-gray-100 shadow-[0_2px_6px_rgba(0,0,0,0.05)]">
        <img
          src={entry.item.image}
          alt={entry.item.name}
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE;
          }}
          className="h-full w-full object-cover"
        />
      </div>
    </motion.div>
  );
}

function SummaryLine({
  label,
  value,
  highlighted = false,
  icon,
}: {
  label: string;
  value: string;
  highlighted?: boolean;
  icon?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between">
      <span
        className={`flex items-center gap-1.5 ${
          highlighted
            ? 'text-[17px] font-bold text-[#FF7F00]'
            : 'text-[15px] font-medium text-[#757575]'
        }`}
      >
        {icon}
        {label}
      </span>
      <motion.span
        key={value}
        initial={{ opacity: 0.4, x: 6 }}
        animate={{ opacity: 1, x: 0 }}
        className={
          highlighted
            ? 'text-[20px] font-extrabold text-[#FF7F00]'
            : 'text-[15px] font-extrabold text-black'
        }
      >
        {value}
      </motion.span>
    </div>
  );
}
