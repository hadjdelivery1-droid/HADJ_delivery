import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Bike,
  Clock,
  Flame,
  MapPin,
  Minus,
  Plus,
  Search,
  ShoppingCart,
  Star,
  Store,
  X,
} from 'lucide-react';
import {
  FALLBACK_IMAGE,
  type ClassItemModel,
  type ItemModel,
  type StoreModel,
} from '../types/models';
import { useCatalogStore } from '../stores/catalogStore';
import { useCartStore } from '../stores/cartStore';
import { useLocationStore } from '../stores/locationStore';
import { useToastStore } from '../stores/toastStore';
import {
  calculateDeliveryPrice,
  formatDeliveryPriceLabel,
} from '../utils/deliveryPrice';
import { platform } from '../services/platform';
import { ItemsListSkeleton, StorePageSkeleton } from '../components/ui/Shimmer';

interface StorePageProps {
  storeId: string;
  onBack: () => void;
  onOpenCart: () => void;
}

export function StorePage({ storeId, onBack, onOpenCart }: StorePageProps) {
  const { fetchStoreDetails, fetchItemsForClass } = useCatalogStore();
  const clientLocation = useLocationStore((s) => s.currentLocation);
  const cartCount = useCartStore((s) => s.getTotalItemsCount());
  const showToast = useToastStore((s) => s.showToast);

  const [store, setStore] = useState<StoreModel | null>(null);
  const [classItems, setClassItems] = useState<ClassItemModel[]>([]);
  const [items, setItems] = useState<ItemModel[]>([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [isLoadingStore, setIsLoadingStore] = useState(true);
  const [isLoadingItems, setIsLoadingItems] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState('');

  useEffect(() => {
    let active = true;
    setIsLoadingStore(true);
    void fetchStoreDetails(storeId).then((res) => {
      if (!active) return;
      setStore(res.store);
      setClassItems(res.classItems);
      setSelectedClassId(res.classItems[0]?.id ?? '');
      setItems(res.items);
      setIsLoadingStore(false);
    });
    return () => {
      active = false;
    };
  }, [storeId, fetchStoreDetails]);

  const handleSelectClass = async (classId: string) => {
    setSelectedClassId(classId);
    setIsLoadingItems(true);
    const next = await fetchItemsForClass(storeId, classId);
    setItems(next);
    setIsLoadingItems(false);
  };

  if (isLoadingStore) {
    return <StorePageSkeleton />;
  }

  if (!store) {
    return (
      <div
        dir="rtl"
        className="flex h-full flex-col items-center justify-center bg-white p-6 text-center"
      >
        <Store className="h-20 w-20 text-gray-400" />
        <p className="mt-4 text-[18px] text-[#757575]">المتجر غير موجود</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-4 rounded-[12px] bg-[#FF7F00] px-6 py-2.5 text-[15px] font-bold text-white"
        >
          العودة
        </button>
      </div>
    );
  }

  const deliveryPrice = calculateDeliveryPrice(clientLocation, store.geolocation);
  const visibleItems = searchText.trim()
    ? items.filter((item) => {
        const q = searchText.trim().toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q)
        );
      })
    : items;

  return (
    <div dir="rtl" className="relative h-full bg-white">
      <div className="scroll-touch h-full overflow-y-auto pb-24">
        {/* Hero Image Header (220px, bottom 30px radius) */}
        <div className="relative h-[220px] w-full overflow-hidden rounded-b-[30px] bg-gray-100">
          <motion.img
            layoutId={`store-image-${store.id}`}
            src={store.imageUrl || FALLBACK_IMAGE}
            alt={store.name}
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE;
            }}
            className="h-full w-full object-cover"
          />

          {/* Floating Back & Search buttons */}
          <button
            type="button"
            onClick={onBack}
            aria-label="رجوع"
            style={{ top: 'calc(16px + var(--safe-top))' }}
            className="absolute right-4 flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-md transition active:scale-95"
          >
            <ArrowRight className="h-5 w-5 text-[#FF7F00]" />
          </button>

          <button
            type="button"
            onClick={() => {
              setSearchOpen((prev) => !prev);
              if (searchOpen) setSearchText('');
            }}
            aria-label="بحث داخل المتجر"
            style={{ top: 'calc(16px + var(--safe-top))' }}
            className="absolute left-4 flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-md transition active:scale-95"
          >
            {searchOpen ? (
              <X className="h-5 w-5 text-[#FF7F00]" />
            ) : (
              <Search className="h-5 w-5 text-[#FF7F00]" />
            )}
          </button>
        </div>

        {/* Inline Store Search (when toggled) */}
        {searchOpen && (
          <div className="mx-4 mt-3">
            <div className="flex h-[46px] items-center gap-2 rounded-[14px] border border-[#FF7F00]/30 bg-[#FFF3E0]/50 px-3">
              <Search className="h-4 w-4 text-[#FF7F00]" />
              <input
                type="text"
                autoFocus
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="ابحث داخل قائمة المتجر..."
                className="flex-1 bg-transparent text-[14px] text-black outline-none placeholder:text-[#757575]"
              />
            </div>
          </div>
        )}

        {/* InformationStore Card */}
        <div className="mx-4 my-2 rounded-[20px] bg-white p-5">
          <h1 className="text-[22px] font-extrabold text-black">{store.name}</h1>

          <div className="mt-2 flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: store.isOpen ? '#4CAF50' : '#F44336' }}
              />
              <span
                className="text-[14px] font-semibold"
                style={{ color: store.isOpen ? '#4CAF50' : '#F44336' }}
              >
                {store.isOpen ? 'مفتوح' : 'مغلق'}
              </span>
            </span>

            <span className="flex items-center gap-1 text-[#757575]">
              <MapPin className="h-4 w-4" />
              <span className="text-[14px] font-semibold">{store.location}</span>
            </span>
          </div>

          {/* 3-stat info row */}
          <div className="mt-5 flex items-center justify-between text-center">
            <InfoStat
              icon={<Clock className="h-[22px] w-[22px] text-[#FF7F00]" />}
              title="توصيل خلال"
              value="20 - 40 د"
            />
            <InfoStat
              icon={<Bike className="h-[22px] w-[22px] text-[#FF7F00]" />}
              title="سعر التوصيل"
              value={formatDeliveryPriceLabel(deliveryPrice)}
            />
            <InfoStat
              icon={<Star className="h-[22px] w-[22px] fill-[#FFC107] text-[#FFC107]" />}
              title="التقييم"
              value={`${store.rating} (${store.orderCount})`}
            />
          </div>
        </div>

        {/* ClassItems Horizontal Chips */}
        {classItems.length > 0 && (
          <div className="no-scrollbar mb-4 flex h-[50px] items-center gap-3 overflow-x-auto px-4">
            {classItems.map((cls) => {
              const isActive = cls.id === selectedClassId;
              return (
                <button
                  key={cls.id}
                  type="button"
                  onClick={() => void handleSelectClass(cls.id)}
                  className="shrink-0 rounded-[25px] px-6 py-2.5 text-[14px] transition-all duration-300"
                  style={{
                    backgroundColor: isActive ? '#FF7F00' : '#F5F5F5',
                    color: isActive ? '#FFFFFF' : '#757575',
                    fontWeight: isActive ? 700 : 600,
                    border: isActive ? 'none' : '1px solid #E0E0E0',
                    boxShadow: isActive
                      ? '0 4px 8px rgba(255,127,0,0.3)'
                      : 'none',
                  }}
                >
                  {cls.name}
                </button>
              );
            })}
          </div>
        )}

        {/* Items List */}
        {isLoadingItems ? (
          <ItemsListSkeleton count={5} />
        ) : visibleItems.length === 0 ? (
          <div className="py-10 text-center text-[16px] text-[#757575]">
            لا توجد عناصر في هذا القسم
          </div>
        ) : (
          <div className="flex flex-col px-4">
            {visibleItems.map((item) => (
              <StoreItemCard
                key={item.id}
                item={item}
                isStoreOpen={store.isOpen}
                onUnavailable={(msg) =>
                  showToast(msg, { variant: 'error', durationMs: 2200 })
                }
              />
            ))}
          </div>
        )}
      </div>

      {/* Floating Cart FAB */}
      <motion.button
        type="button"
        whileTap={{ scale: 0.92 }}
        onClick={onOpenCart}
        aria-label="الذهاب للسلة"
        style={{ bottom: 'calc(20px + var(--safe-bottom))' }}
        className="absolute left-5 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-[#FF7F00] text-white shadow-[0_6px_16px_rgba(255,127,0,0.4)]"
      >
        <div className="relative">
          <ShoppingCart className="h-7 w-7" />
          {cartCount > 0 && (
            <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-red-600 px-1 text-[10px] font-bold text-white">
              {cartCount}
            </span>
          )}
        </div>
      </motion.button>
    </div>
  );
}

function InfoStat({
  icon,
  title,
  value,
}: {
  icon: React.ReactNode;
  title: string;
  value: string;
}) {
  return (
    <div className="flex flex-col items-center">
      {icon}
      <span className="mt-2 text-[12px] text-[#757575]">{title}</span>
      <span className="mt-1 text-[16px] font-bold text-black">{value}</span>
    </div>
  );
}

function StoreItemCard({
  item,
  isStoreOpen,
  onUnavailable,
}: {
  item: ItemModel;
  isStoreOpen: boolean;
  onUnavailable: (message: string) => void;
}) {
  const count = useCartStore((s) => s.items[item.id]?.quantity ?? 0);
  const addItem = useCartStore((s) => s.addItem);
  const increment = useCartStore((s) => s.increment);
  const decrement = useCartStore((s) => s.decrement);

  const canAdd = isStoreOpen && item.isAvailable;

  const handleUnavailable = () => {
    if (!isStoreOpen) onUnavailable('المتجر مغلق حالياً');
    else if (!item.isAvailable) onUnavailable('هذا المنتج غير متوفر حالياً');
  };

  const handleIncrement = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!canAdd) {
      handleUnavailable();
      return;
    }
    platform.haptics.selection();
    if (count > 0) increment(item.id);
    else addItem(item);
  };

  const handleDecrement = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (count > 0) {
      platform.haptics.selection();
      decrement(item.id);
    }
  };

  return (
    <div
      onClick={() => (canAdd ? handleIncrement() : handleUnavailable())}
      className="mb-4 flex cursor-pointer items-start gap-4 rounded-[18px] bg-white p-4 shadow-[0_0_8px_1px_rgba(0,0,0,0.05)] transition active:scale-[0.99]"
      style={{ opacity: canAdd ? 1 : 0.5 }}
    >
      {/* Info */}
      <div className="min-w-0 flex-1">
        <h3 className="text-[17px] font-bold text-black">{item.name}</h3>
        <p className="mt-2 line-clamp-2 text-[13px] leading-[1.4] text-[#757575]">
          {item.description}
        </p>

        <div className="mt-3 flex items-center gap-2">
          {item.isPopular && (
            <span className="flex items-center gap-1 rounded-[8px] border border-red-500/30 bg-red-500/10 px-2 py-1 text-[11px] font-semibold text-red-600">
              <Flame className="h-3.5 w-3.5" />
              شائع
            </span>
          )}
          <span className="text-[18px] font-extrabold text-[#FF7F00]">
            {Math.trunc(item.price)} دج
          </span>
        </div>
      </div>

      {/* Image + Stepper */}
      <div className="flex shrink-0 flex-col items-center gap-1">
        <div className="h-[100px] w-[100px] overflow-hidden rounded-[14px] bg-gray-100">
          <img
            src={item.image}
            alt={item.name}
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE;
            }}
            className="h-full w-full object-cover"
          />
        </div>

        <div
          onClick={(e) => e.stopPropagation()}
          className="flex items-center rounded-[25px] bg-white px-1 py-1 shadow-[0_2px_10px_rgba(0,0,0,0.1)]"
        >
          <button
            type="button"
            onClick={handleDecrement}
            aria-label="إنقاص الكمية"
            className="flex h-[30px] w-[30px] items-center justify-center rounded-full"
            style={{
              backgroundColor:
                count > 0 ? 'rgba(255,127,0,0.1)' : 'rgba(158,158,158,0.1)',
              color: count > 0 ? '#FF7F00' : '#9E9E9E',
            }}
          >
            <Minus className="h-4 w-4" />
          </button>

          <span className="w-8 text-center text-[16px] font-bold text-black">
            {count}
          </span>

          <button
            type="button"
            onClick={handleIncrement}
            aria-label="زيادة الكمية"
            className="flex h-[30px] w-[30px] items-center justify-center rounded-full"
            style={
              canAdd
                ? {
                    background:
                      'linear-gradient(135deg, #FF7F00, rgba(255,127,0,0.8))',
                    boxShadow: '0 2px 6px rgba(255,127,0,0.3)',
                    color: '#FFFFFF',
                  }
                : {
                    backgroundColor: 'rgba(158,158,158,0.3)',
                    color: '#9E9E9E',
                  }
            }
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
