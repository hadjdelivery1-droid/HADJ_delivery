import { useEffect, useMemo, useRef, useState } from 'react';
import { Clapperboard, Volume2, VolumeX } from 'lucide-react';
import {
  type ItemModel,
  type OrderConfirmationResult,
  type OrderModel,
  type StoreModel,
  type VideoReelModel,
} from '../types/models';
import { SEED_CATEGORIES, SEED_ITEMS, SEED_STORES } from '../services/api/mock/seed';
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
    selectedCategoryId,
    isMuted,
    isLoading,
    loadReels,
    selectCategory,
    toggleMute,
    toggleLike,
    recordShare,
  } = useReelsStore();

  const storesById = useCatalogStore((s) => s.storesById);
  const categories = useCatalogStore((s) => s.categories);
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

  // Build lookup tables combining catalog store with seed fallbacks so cards always resolve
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

  // Only show filter pills for categories that actually appear in reels
  const filterCategories = useMemo(() => {
    const sourceCats = categories.length > 0 ? categories : SEED_CATEGORIES;
    const presentIds = new Set(reels.map((r) => r.categoryId));
    return sourceCats.filter((c) => presentIds.has(c.id));
  }, [categories, reels]);

  const filteredReels = useMemo(() => {
    if (!selectedCategoryId) return reels;
    return reels.filter((r) => r.categoryId === selectedCategoryId);
  }, [reels, selectedCategoryId]);

  // Reset scroll to first slide when changing category filter
  useEffect(() => {
    setActiveIndex(0);
    feedRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }, [selectedCategoryId]);

  // IntersectionObserver for smooth active-reel tracking during momentum scroll
  useEffect(() => {
    const container = feedRef.current;
    if (!container || filteredReels.length === 0) return;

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
  }, [filteredReels]);

  // Keyboard support for desktop preview (ArrowDown / ArrowUp / M)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (expressTarget) return;
      const container = feedRef.current;
      if (!container) return;

      if (e.key === 'ArrowDown' && activeIndex < filteredReels.length - 1) {
        e.preventDefault();
        const nextEl = container.querySelector(
          `[data-index="${activeIndex + 1}"]`,
        );
        nextEl?.scrollIntoView({ behavior: 'smooth' });
      } else if (e.key === 'ArrowUp' && activeIndex > 0) {
        e.preventDefault();
        const prevEl = container.querySelector(
          `[data-index="${activeIndex - 1}"]`,
        );
        prevEl?.scrollIntoView({ behavior: 'smooth' });
      } else if (e.key.toLowerCase() === 'm') {
        toggleMute();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, filteredReels.length, expressTarget, toggleMute]);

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
        // User canceled share sheet — do not show error toast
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
      {/* Top Floating Overlay: Category Filter Pills (RTL) + Sound Toggle (Left) */}
      <div
        dir="rtl"
        style={{ paddingTop: 'calc(12px + var(--safe-top))' }}
        className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center gap-2.5 px-3.5 pb-2"
      >
        <div className="no-scrollbar pointer-events-auto flex flex-1 items-center gap-2 overflow-x-auto">
          <FilterPill
            label="الكل"
            active={selectedCategoryId === null}
            onClick={() => selectCategory(null)}
          />
          {filterCategories.map((cat) => (
            <FilterPill
              key={cat.id}
              label={cat.name}
              active={selectedCategoryId === cat.id}
              onClick={() => selectCategory(cat.id)}
            />
          ))}
        </div>

        {/* Sound Mute/Unmute Toggle */}
        <button
          type="button"
          onClick={() => {
            platform.haptics.light();
            toggleMute();
          }}
          aria-label={isMuted ? 'تشغيل الصوت' : 'كتم الصوت'}
          className="pointer-events-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/25 bg-[#1E1A16]/60 text-white backdrop-blur-md transition active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF7F00]"
        >
          {isMuted ? (
            <VolumeX className="h-5 w-5" />
          ) : (
            <Volume2 className="h-5 w-5 text-[#FF7F00]" />
          )}
        </button>
      </div>

      {/* Scroll-Snap Vertical Video Feed */}
      {isLoading && filteredReels.length === 0 ? (
        <div className="flex h-full w-full flex-col items-center justify-center gap-3 text-white/70">
          <Clapperboard className="h-12 w-12 animate-pulse text-[#FF7F00]" />
          <p className="text-[14px] font-semibold">جاري تحميل الفيديوهات...</p>
        </div>
      ) : filteredReels.length === 0 ? (
        <div
          dir="rtl"
          className="flex h-full w-full flex-col items-center justify-center px-6 text-center text-white"
        >
          <Clapperboard className="h-14 w-14 text-[#FF7F00]/80" />
          <p className="mt-4 text-[18px] font-bold">لا توجد فيديوهات في هذا القسم</p>
          <button
            type="button"
            onClick={() => selectCategory(null)}
            className="mt-4 rounded-full bg-[#FF7F00] px-6 py-2.5 text-[14px] font-bold text-white"
          >
            عرض كل الفيديوهات
          </button>
        </div>
      ) : (
        <div
          ref={feedRef}
          className="no-scrollbar h-full w-full snap-y snap-mandatory overflow-y-auto overscroll-y-contain"
        >
          {filteredReels.map((reel, index) => {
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
                  shouldPreload={Math.abs(index - activeIndex) <= 1}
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

function FilterPill({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="shrink-0 rounded-full px-4 py-1.5 text-[14px] font-bold transition active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF7F00]"
      style={
        active
          ? {
              backgroundColor: '#FF7F00',
              color: '#FFFFFF',
              boxShadow: '0 4px 12px rgba(255,127,0,0.4)',
            }
          : {
              backgroundColor: 'rgba(30,26,22,0.58)',
              color: '#FFFFFF',
              border: '1px solid rgba(255,255,255,0.24)',
              backdropFilter: 'blur(12px)',
            }
      }
    >
      {label}
    </button>
  );
}
