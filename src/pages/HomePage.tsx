import { useCallback, useEffect, useState } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
import { motion } from 'framer-motion';
import {
  Bike,
  Images,
  Loader2,
  LocateFixed,
  MapPin,
  RefreshCw,
  Star,
} from 'lucide-react';
import { FALLBACK_IMAGE, type StoreModel } from '../types/models';
import { useCatalogStore } from '../stores/catalogStore';
import { useLocationStore } from '../stores/locationStore';
import { useToastStore } from '../stores/toastStore';
import { getDeliveryInfo } from '../utils/deliveryPrice';
import { platform } from '../services/platform';
import {
  AdsSkeleton,
  CategoriesSkeleton,
  StoresListSkeleton,
} from '../components/ui/Shimmer';
import { LottiePlayer } from '../components/ui/LottiePlayer';
import { InstallMiniBanner } from '../components/pwa/InstallAppPrompt';

interface HomePageProps {
  onOpenStore: (storeId: string) => void;
  onOpenAnything: () => void;
}

export function HomePage({ onOpenStore, onOpenAnything }: HomePageProps) {
  const {
    ads,
    adsLoading,
    categories,
    categoriesLoading,
    stores,
    storesLoading,
    selectedCategoryId,
    searchQuery,
    selectCategory,
    setSearchQuery,
  } = useCatalogStore();

  const {
    currentLocation: clientLocation,
    hasRealLocation,
    isLoading: isLocating,
    addressLabel,
    accuracyMeters,
    requestLocation,
  } = useLocationStore();
  const showToast = useToastStore((s) => s.showToast);

  const handleRefreshGps = async () => {
    platform.haptics.light();
    const ok = await requestLocation(true);
    if (ok) {
      showToast('تم تحديث موقعك عبر GPS بنجاح', { variant: 'success' });
    } else {
      const msg = useLocationStore.getState().errorMessage;
      showToast(msg ?? 'تعذر تفعيل GPS، تأكد من صلاحية الموقع', {
        variant: 'error',
      });
    }
  };

  // Filter stores by search query locally if user types in Searchbar
  const visibleStores = searchQuery.trim()
    ? stores.filter((s) => {
        const q = searchQuery.trim().toLowerCase();
        return (
          s.name.toLowerCase().includes(q) ||
          s.specialty.toLowerCase().includes(q) ||
          s.categories.some((c) => c.toLowerCase().includes(q))
        );
      })
    : stores;

  const selectedCategoryName =
    categories.find((c) => c.id === selectedCategoryId)?.name ?? '';

  return (
    <div dir="rtl" className="scroll-touch h-full overflow-y-auto bg-white pb-6">
      {/* Smart PWA Install Banner (auto-hidden once installed) */}
      <InstallMiniBanner />

      {/* Live GPS Status Bar */}
      <div className="px-5 pt-3">
        <button
          type="button"
          onClick={() => void handleRefreshGps()}
          disabled={isLocating}
          className="flex w-full items-center gap-2.5 rounded-[14px] border border-[#FF7F00]/20 bg-[#FFF3E0]/55 px-3.5 py-2 text-right transition active:scale-[0.99]"
        >
          <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FF7F00]/15">
            {isLocating ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#FF7F00]" />
            ) : (
              <LocateFixed className="h-4 w-4 text-[#FF7F00]" />
            )}
            {hasRealLocation && !isLocating && (
              <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#006103]" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-[13px] font-bold text-black">
                {addressLabel}
              </span>
              {hasRealLocation && accuracyMeters !== null && (
                <span className="shrink-0 rounded-full bg-[#006103]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#006103]">
                  GPS ±{accuracyMeters}م
                </span>
              )}
            </div>
            <p className="truncate text-[11px] text-[#757575]">
              {hasRealLocation
                ? 'موقعك المباشر مفعل • يتم حساب التوصيل بدقة'
                : 'اضغط لتفعيل GPS المباشر وحساب سعر التوصيل بدقة'}
            </p>
          </div>

          <RefreshCw
            className={`h-4 w-4 shrink-0 text-[#FF7F00] ${isLocating ? 'animate-spin' : ''}`}
          />
        </button>
      </div>

      {/* Searchbar */}
      <div className="px-5 pt-3">
        <div className="flex h-[50px] items-center rounded-[15px] bg-white px-2 shadow-[0_2px_20px_rgba(0,0,0,0.1)]">
          {/* Search icon on RIGHT (RTL start) */}
          <div className="flex h-full items-center px-2">
            <span
              className="block h-5 w-5 bg-[#FF9800]"
              style={{
                WebkitMaskImage: 'url(/icons-svg/Search.svg)',
                WebkitMaskRepeat: 'no-repeat',
                WebkitMaskPosition: 'center',
                WebkitMaskSize: 'contain',
                maskImage: 'url(/icons-svg/Search.svg)',
                maskRepeat: 'no-repeat',
                maskPosition: 'center',
                maskSize: 'contain',
              }}
            />
          </div>

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث عن الطعام..."
            className="h-full min-w-0 flex-1 bg-transparent px-1 text-right text-[15px] text-black outline-none placeholder:text-[#9E9E9E]"
          />

          {/* Vertical divider + Filter icon on LEFT (RTL end) */}
          <div className="flex h-full items-center">
            <div className="h-[28px] w-[1px] bg-gray-300" />
            <div className="flex h-full items-center px-3">
              <span
                className="block h-5 w-5 bg-[#FF9800]"
                style={{
                  WebkitMaskImage: 'url(/icons-svg/Filter.svg)',
                  WebkitMaskRepeat: 'no-repeat',
                  WebkitMaskPosition: 'center',
                  WebkitMaskSize: 'contain',
                  maskImage: 'url(/icons-svg/Filter.svg)',
                  maskRepeat: 'no-repeat',
                  maskPosition: 'center',
                  maskSize: 'contain',
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Ads Slider */}
      <div className="mt-4">
        <AdsSliderSection ads={ads} isLoading={adsLoading} />
      </div>

      {/* Categories */}
      <section className="mt-4">
        <h2 className="mb-[15px] pr-5 text-[18px] font-semibold text-[#FF7F00]">
          الفئات
        </h2>

        {categoriesLoading ? (
          <CategoriesSkeleton />
        ) : (
          <div className="no-scrollbar flex h-[120px] gap-[15px] overflow-x-auto px-[15px]">
            {categories.map((category) => {
              const isSelected = category.id === selectedCategoryId;
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => {
                    if (category.isValidForStores) {
                      selectCategory(category.id);
                    } else {
                      onOpenAnything();
                    }
                  }}
                  className="flex w-[90px] shrink-0 flex-col items-center justify-center rounded-[16px] transition-all active:scale-95"
                  style={{
                    backgroundColor: isSelected
                      ? 'rgba(255,127,0,0.1)'
                      : '#FFFFFF',
                    border: `${isSelected ? 2.5 : 2}px solid ${
                      isSelected ? '#FF7F00' : 'rgba(255,127,0,0.8)'
                    }`,
                  }}
                >
                  <div
                    className="flex h-[50px] w-[50px] items-center justify-center rounded-full p-2"
                    style={{
                      backgroundColor: isSelected
                        ? 'rgba(255,127,0,0.05)'
                        : 'rgba(255,255,255,0.1)',
                    }}
                  >
                    <img
                      src={category.iconPath}
                      alt={category.name}
                      className="h-full w-full object-contain"
                      style={{
                        filter: isSelected
                          ? 'invert(54%) sepia(87%) saturate(2697%) hue-rotate(359deg) brightness(102%) contrast(106%)'
                          : 'none',
                      }}
                    />
                  </div>
                  <span
                    className="mt-2 px-1 text-center text-[12px] font-semibold leading-tight"
                    style={{ color: isSelected ? '#FF7F00' : '#000000' }}
                  >
                    {category.name}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Stores Horizontal List */}
      <section className="mt-4">
        <h2 className="mb-3 px-4 text-[18px] font-semibold text-[#FF7F00]">
          {selectedCategoryId
            ? `المتاجر في قسم "${selectedCategoryName}"`
            : 'جميع المتاجر'}
        </h2>

        {storesLoading ? (
          <StoresListSkeleton count={3} />
        ) : visibleStores.length === 0 ? (
          <div className="flex h-[300px] w-full flex-col items-center justify-center p-5 text-center">
            <LottiePlayer
              src="/lottie/Close.json"
              className="h-[190px] w-[190px]"
            />
            <p className="text-[16px] font-semibold text-[#757575]">
              {selectedCategoryId
                ? 'لا توجد متاجر في هذه الفئة'
                : 'لا توجد متاجر متاحة حالياً'}
            </p>
          </div>
        ) : (
          <div className="no-scrollbar flex h-[300px] snap-x snap-mandatory gap-4 overflow-x-auto px-4">
            {visibleStores.map((store) => {
              const deliveryInfo = getDeliveryInfo(
                clientLocation,
                store.geolocation,
              );
              return (
                <StoreCard
                  key={store.id}
                  store={store}
                  deliveryPrice={deliveryInfo.price}
                  distanceLabel={hasRealLocation ? deliveryInfo.formattedDistance : undefined}
                  onClick={() => onOpenStore(store.id)}
                />
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

interface AdsSliderSectionProps {
  ads: Array<{ id: string; imageUrl: string }>;
  isLoading: boolean;
}

function AdsSliderSection({ ads, isLoading }: AdsSliderSectionProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [emblaRef, emblaApi] = useEmblaCarousel(
    { loop: true, direction: 'rtl', align: 'center' },
    [Autoplay({ delay: 3000, stopOnInteraction: false })],
  );

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    emblaApi.on('select', onSelect);
    onSelect();
    return () => {
      emblaApi.off('select', onSelect);
    };
  }, [emblaApi, onSelect]);

  if (isLoading) return <AdsSkeleton />;

  if (ads.length === 0) {
    return (
      <div className="mx-4 flex h-[180px] flex-col items-center justify-center rounded-[12px] bg-gray-100 text-[#757575]">
        <Images className="h-10 w-10 text-gray-400" />
        <p className="mt-2 text-[14px]">لا توجد إعلانات حالياً</p>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div ref={emblaRef} className="overflow-hidden">
        <div className="flex">
          {ads.map((ad, idx) => {
            const active = idx === selectedIndex;
            return (
              <div
                key={ad.id}
                className="min-w-0 flex-[0_0_90%] px-1.5"
              >
                <motion.div
                  animate={{ scale: active ? 1 : 0.94 }}
                  transition={{ duration: 0.35, ease: 'easeOut' }}
                  className="h-[180px] w-full overflow-hidden rounded-[12px] shadow-[0_3px_6px_rgba(0,0,0,0.1)]"
                >
                  <img
                    src={ad.imageUrl}
                    alt="عرض الحاج ديليفري"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = '/images/H2.png';
                    }}
                    className="h-full w-full object-cover"
                  />
                </motion.div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Worm smooth page indicator */}
      <div className="mt-3 flex items-center justify-center gap-2">
        {ads.map((ad, idx) => {
          const active = idx === selectedIndex;
          return (
            <button
              key={ad.id}
              type="button"
              aria-label={`Ad ${idx + 1}`}
              onClick={() => emblaApi?.scrollTo(idx)}
              className="h-2 rounded-full transition-all duration-300"
              style={{
                width: active ? 18 : 8,
                backgroundColor: active ? '#FF7F00' : '#E0E0E0',
              }}
            />
          );
        })}
      </div>
    </div>
  );
}

interface StoreCardProps {
  store: StoreModel;
  deliveryPrice: number;
  distanceLabel?: string;
  onClick: () => void;
}

function StoreCard({ store, deliveryPrice, distanceLabel, onClick }: StoreCardProps) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileTap={{ scale: 0.985 }}
      className="my-[10px] flex h-[280px] w-[calc(100%-16px)] min-w-[300px] shrink-0 snap-center flex-col overflow-hidden rounded-[20px] bg-white text-right shadow-[0_2px_12px_rgba(0,0,0,0.06)]"
    >
      {/* Store image + badges */}
      <div className="relative h-[140px] w-full shrink-0 overflow-hidden rounded-[20px]">
        <motion.img
          layoutId={`store-image-${store.id}`}
          src={store.imageUrl || FALLBACK_IMAGE}
          alt={store.name}
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE;
          }}
          className="h-full w-full object-cover"
        />

        {/* Promoted / Exclusive badges */}
        <div className="absolute right-3 top-3 flex flex-col items-end gap-1.5">
          {store.isPromoted && (
            <span className="rounded-[12px] bg-[#FFC107] px-2.5 py-1 text-[12px] font-semibold text-white shadow-sm">
              ⭐️ مروج
            </span>
          )}
          {store.isExclusive && (
            <span className="rounded-[12px] bg-[#2196F3] px-2.5 py-1 text-[12px] font-semibold text-white shadow-sm">
              💎 حصري
            </span>
          )}
        </div>
      </div>

      {/* Store info */}
      <div className="flex flex-1 flex-col justify-between p-3">
        <h3 className="truncate text-[17px] font-bold text-black">
          {store.name}
        </h3>

        {/* Open/Closed pill + categories */}
        <div className="flex flex-wrap items-center gap-1.5 overflow-hidden">
          <span
            className="rounded-[8px] border-2 px-2.5 py-0.5 text-[14px] font-bold leading-tight"
            style={{
              backgroundColor: store.isOpen ? '#E8F5E9' : '#FFEBEE',
              borderColor: store.isOpen ? '#4CAF50' : '#F44336',
              color: store.isOpen ? '#2E7D32' : '#D32F2F',
            }}
          >
            {store.isOpen ? 'مفتوح' : 'مغلق'}
          </span>
          <span className="text-[#757575]">•</span>
          {store.categories.slice(0, 3).map((cat, idx) => (
            <span key={cat} className="flex items-center gap-1.5">
              <span className="text-[13px] font-bold text-[#757575]">
                {cat}
              </span>
              {idx < Math.min(store.categories.length, 3) - 1 && (
                <span className="text-[#757575]">•</span>
              )}
            </span>
          ))}
        </div>

        {/* Delivery price & Rating */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 text-[#757575]">
            <Bike className="h-[18px] w-[18px]" />
            <span className="text-[14px] font-bold">
              سعر التوصيل: {Math.trunc(deliveryPrice)}دج
              {distanceLabel ? ` • ${distanceLabel}` : ''}
            </span>
          </div>

          <div className="flex items-center gap-1 rounded-[10px] bg-[#FFC107] px-2 py-1 text-white">
            <Star className="h-4 w-4 fill-white text-white" />
            <span className="text-[13px] font-bold">
              {store.rating} ({store.orderCount})
            </span>
          </div>
        </div>

        {/* Location */}
        <div className="flex items-center gap-1 text-[#757575]">
          <MapPin className="h-4 w-4 shrink-0" />
          <span className="truncate text-[14px] font-bold">
            {store.location}
          </span>
        </div>
      </div>
    </motion.button>
  );
}
