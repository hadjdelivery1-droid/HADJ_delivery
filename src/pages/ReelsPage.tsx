import { useEffect, useMemo, useRef, useState } from 'react';
import { Clapperboard, Volume2, VolumeX } from 'lucide-react';
import {
  type ItemModel,
  type OrderConfirmationResult,
  type OrderModel,
  type StoreModel,
  type VideoReelModel,
} from '../types/models';
import { SEED_ITEMS, SEED_STORES } from '../services/api/mock/seed';
import { useReelsStore } from '../stores/reelsStore';
import { useCatalogStore } from '../stores/catalogStore';
import { useCartStore } from '../stores/cartStore';
import { useLocationStore } from '../stores/locationStore';
import { useAuthStore } from '../stores/authStore';
import { useOrdersStore } from '../stores/ordersStore';
import { useToastStore } from '../stores/toastStore';
import { calculateDeliveryPrice } from '../utils/deliveryPrice';
import { platform } from '../services/platform';
import { ReelSlide } from '../components/reels/ReelSlide';
import { OrderConfirmationDialog } from '../components/orders/OrderConfirmationDialog';

interface ReelsPageProps {
  onOpenStore: (storeId: string) => void;
  onOrderCreated: (order: OrderModel) => void;
}

interface ExpressOrderTarget {
  reel: VideoReelModel;
  store: StoreModel;
  item: ItemModel;
  deliveryPrice: number;
}

export function ReelsPage({ onOpenStore, onOrderCreated }: ReelsPageProps) {
  const {
    reels,
    likedIds,
    isMuted,
    isLoading,
    loadReels,
    toggleMute,
    toggleLike,
    recordShare,
  } = useReelsStore();

  const storesById = useCatalogStore((s) => s.storesById);
  const cartItems = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const clientLocation = useLocationStore((s) => s.currentLocation);
  const client = useAuthStore((s) => s.client);
  const placeOrder = useOrdersStore((s) => s.placeOrder);
  const showToast = useToastStore((s) => s.showToast);

  const feedRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [expressTarget, setExpressTarget] = useState<ExpressOrderTarget | null>(null);

  useEffect(() => {
    void loadReels();
  }, [loadReels]);

  const storeLookup = useMemo(() => {
    const map: Record<string, StoreModel> = {};
    for (const s of SEED_STORES) map[s.id] = s;
    for (const [id, s] of Object.entries(storesById)) map[id] = s;
    return map;
  }, [storesById]);

  const itemLookup = useMemo(() => {
    const map: Record<string, ItemModel> = {};
    for (const it of SEED_ITEMS) map[it.id] = it;
    return map;
  }, []);

  // Track active slide smoothly via IntersectionObserver
  useEffect(() => {
    const container = feedRef.current;
    if (!container || reels.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const idx = Number((entry.target as HTMLElement).dataset.index);
            if (Number.isFinite(idx)) {
              setActiveIndex(idx);
            }
          }
        }
      },
      { root: container, threshold: [0.6] },
    );

    const children = container.querySelectorAll('[data-index]');
    children.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, [reels]);

  // Keyboard navigation for desktop preview
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (expressTarget) return;
      const container = feedRef.current;
      if (!container) return;

      if (e.key === 'ArrowDown' && activeIndex < reels.length - 1) {
        e.preventDefault();
        container
          .querySelector(`[data-index="${activeIndex + 1}"]`)
          ?.scrollIntoView({ behavior: 'smooth' });
      } else if (e.key === 'ArrowUp' && activeIndex > 0) {
        e.preventDefault();
        container
          .querySelector(`[data-index="${activeIndex - 1}"]`)
          ?.scrollIntoView({ behavior: 'smooth' });
      } else if (e.key.toLowerCase() === 'm') {
        toggleMute();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, reels.length, expressTarget, toggleMute]);

  const handleShare = async (reel: VideoReelModel, item: ItemModel, store: StoreModel) => {
    void recordShare(reel.id);
    const shareText = `${item.name} من ${store.name} — فقط بـ ${Math.trunc(item.price)} دج على الحاج ديليفري!`;
    const shareUrl = `${window.location.origin}/?reel=${reel.id}`;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `${item.name} — الحاج ديليفري`,
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }

    const copied = await platform.clipboard.copy(`${shareText}\n${shareUrl}`);
    if (copied) {
      showToast('تم نسخ رابط المنتج لمشاركته!', { variant: 'success' });
    }
  };

  const handleQuickAddCart = (store: StoreModel, item: ItemModel) => {
    if (!store.isOpen) {
      showToast('المتجر مغلق حالياً', { variant: 'error' });
      return;
    }
    if (!item.isAvailable) {
      showToast('هذا المنتج غير متوفر حالياً', { variant: 'error' });
      return;
    }
    platform.haptics.selection();
    addItem(item, 1);
    showToast(`تمت إضافة "${item.name}" إلى السلة`, { variant: 'success', durationMs: 2000 });
  };

  const handleOrderNow = (
    reel: VideoReelModel,
    store: StoreModel,
    item: ItemModel,
    deliveryPrice: number,
  ) => {
    if (!store.isOpen) {
      showToast('المتجر مغلق حالياً', { variant: 'error' });
      return;
    }
    if (!item.isAvailable) {
      showToast('هذا المنتج غير متوفر حالياً', { variant: 'error' });
      return;
    }
    platform.haptics.medium();
    setExpressTarget({ reel, store, item, deliveryPrice });
  };

  const handleConfirmExpressOrder = async (result: OrderConfirmationResult) => {
    const target = expressTarget;
    setExpressTarget(null);
    if (!result.confirmed || !target) return;

    const order = await placeOrder({
      items: [
        {
          itemId: target.item.id,
          itemName: target.item.name,
          itemPrice: target.item.price,
          itemImage: target.reel.posterUrl || target.item.image,
          storeId: target.store.id,
          storeName: target.store.name,
          quantity: 1,
          totalPrice: target.item.price,
        },
      ],
      productsPrice: target.item.price,
      deliveryPrice: target.deliveryPrice,
      storeDeliveryPrices: { [target.store.id]: target.deliveryPrice },
      confirmation: result,
    });

    if (order) {
      showToast('تم تأكيد طلبك السريع بنجاح!', {
        variant: 'success',
        subtitle:
          result.usedCoins > 0 ? `تم خصم ${result.usedCoins} عملة HD` : undefined,
      });
      onOrderCreated(order);
    } else {
      showToast('تعذر إتمام الطلب، تحقق من رصيد العملات', { variant: 'error' });
    }
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0D0B09]">
      {/* Clean transparent top bar: centered "الحاج ديليفري" (no background) + Sound button on left */}
      <header
        dir="ltr"
        style={{
          paddingTop: 'calc(10px + var(--safe-top))',
          minHeight: 'calc(56px + var(--safe-top))',
        }}
        className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center justify-between px-3.5 pb-2"
      >
        <button
          type="button"
          onClick={() => {
            platform.haptics.light();
            toggleMute();
          }}
          aria-label={isMuted ? 'تشغيل الصوت' : 'كتم الصوت'}
          className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-black/45 text-white transition active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF7F00]"
        >
          {isMuted ? (
            <VolumeX className="h-5 w-5" />
          ) : (
            <Volume2 className="h-5 w-5 text-[#FF7F00]" />
          )}
        </button>

        <h1 className="text-[20px] font-bold text-[#FF7F00] drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)]">
          الحاج ديليفري
        </h1>

        {/* Symmetry spacer so title stays dead-center */}
        <div className="h-10 w-10" aria-hidden="true" />
      </header>

      {/* Scroll-Snap Vertical Video Feed */}
      {isLoading && reels.length === 0 ? (
        <div className="flex h-full w-full flex-col items-center justify-center gap-3 text-white/70">
          <Clapperboard className="h-12 w-12 animate-pulse text-[#FF7F00]" />
          <p className="text-[14px] font-semibold">جاري تحميل الفيديوهات...</p>
        </div>
      ) : (
        <div
          ref={feedRef}
          className="no-scrollbar h-full w-full snap-y snap-mandatory overflow-y-auto overscroll-y-contain"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {reels.map((reel, index) => {
            const store = storeLookup[reel.storeId];
            const item = itemLookup[reel.itemId];
            if (!store || !item) return null;

            const deliveryPrice = calculateDeliveryPrice(
              clientLocation,
              store.geolocation,
            );
            const qty = cartItems[item.id]?.quantity ?? 0;

            return (
              <div
                key={reel.id}
                data-index={index}
                className="h-full w-full snap-start snap-always"
              >
                <ReelSlide
                  reel={reel}
                  store={store}
                  item={item}
                  deliveryPrice={deliveryPrice}
                  cartItemQty={qty}
                  isActive={index === activeIndex && !expressTarget}
                  shouldMountVideo={index === activeIndex || index === activeIndex + 1}
                  isLiked={Boolean(likedIds[reel.id])}
                  isMuted={isMuted}
                  onLike={(forceLikeOnly) => void toggleLike(reel.id, forceLikeOnly)}
                  onShare={() => void handleShare(reel, item, store)}
                  onQuickAddCart={() => handleQuickAddCart(store, item)}
                  onOrderNow={() => handleOrderNow(reel, store, item, deliveryPrice)}
                  onOpenStore={() => onOpenStore(store.id)}
                />
              </div>
            );
          })}
        </div>
      )}

      {/* Express 2-Tap Order Confirmation Sheet */}
      <OrderConfirmationDialog
        open={Boolean(expressTarget)}
        onOpenChange={(open) => {
          if (!open) setExpressTarget(null);
        }}
        productsPrice={expressTarget?.item.price ?? 0}
        deliveryPrice={expressTarget?.deliveryPrice ?? 0}
        itemsCount={1}
        defaultPhoneNumber={client?.phoneNumber}
        onResult={(res) => void handleConfirmExpressOrder(res)}
      />
    </div>
  );
}
