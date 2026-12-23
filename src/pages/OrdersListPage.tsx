import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Drawer } from 'vaul';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  Clock,
  Loader2,
  ReceiptText,
  RefreshCw,
  Search,
  Star,
  Store,
  TrendingDown,
  TrendingUp,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import {
  ORDER_STATUS_META,
  getOrderItemsCount,
  type OrderModel,
  type OrderSortOption,
} from '../types/models';
import { useOrdersStore } from '../stores/ordersStore';
import {
  formatOrderCountArabic,
  formatRelativeDate,
  getShortOrderId,
} from '../utils/dates';
import { platform } from '../services/platform';
import { LottiePlayer } from '../components/ui/LottiePlayer';
import { OrderDetailsDialog } from '../components/orders/OrderDetailsDialog';
import { CancellationDialog } from '../components/orders/CancellationDialog';
import { RatingDialog } from '../components/orders/RatingDialog';

type OrdersTab = 'active' | 'completed' | 'canceled';

const SORT_OPTIONS: Array<{
  value: OrderSortOption;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { value: 'newest', label: 'الأحدث أولاً', icon: ArrowDown },
  { value: 'oldest', label: 'الأقدم أولاً', icon: ArrowUp },
  { value: 'priceHigh', label: 'السعر: من الأعلى', icon: TrendingUp },
  { value: 'priceLow', label: 'السعر: من الأقل', icon: TrendingDown },
];

interface OrdersListPageProps {
  initialOrderToShow?: OrderModel | null;
  onClearInitialOrder?: () => void;
}

export function OrdersListPage({
  initialOrderToShow,
  onClearInitialOrder,
}: OrdersListPageProps) {
  const { orders, isLoading, loadOrders, getMainStoreName } = useOrdersStore();

  const [tab, setTab] = useState<OrdersTab>('active');
  const [isSearching, setIsSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOption, setSortOption] = useState<OrderSortOption>('newest');
  const [sortSheetOpen, setSortSheetOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [detailsOrderId, setDetailsOrderId] = useState<string | null>(null);
  const [cancelOrder, setCancelOrder] = useState<OrderModel | null>(null);
  const [rateOrder, setRateOrder] = useState<OrderModel | null>(null);

  useEffect(() => {
    if (orders.length === 0 && !isLoading) {
      void loadOrders();
    }
  }, []);

  useEffect(() => {
    if (initialOrderToShow) {
      setDetailsOrderId(initialOrderToShow.id);
      onClearInitialOrder?.();
    }
  }, [initialOrderToShow, onClearInitialOrder]);

  const filterAndSort = (list: OrderModel[]) => {
    let out = list;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      out = out.filter(
        (order) =>
          order.id.toLowerCase().includes(q) ||
          order.items.some((item) => item.itemName.toLowerCase().includes(q)),
      );
    }
    return [...out].sort((a, b) => {
      switch (sortOption) {
        case 'newest':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case 'oldest':
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        case 'priceHigh':
          return b.totalPrice - a.totalPrice;
        case 'priceLow':
          return a.totalPrice - b.totalPrice;
      }
    });
  };

  const activeOrders = useMemo(
    () =>
      filterAndSort(
        orders.filter((o) => o.status !== 'delivered' && o.status !== 'canceled'),
      ),
    [orders, searchQuery, sortOption],
  );
  const completedOrders = useMemo(
    () => filterAndSort(orders.filter((o) => o.status === 'delivered')),
    [orders, searchQuery, sortOption],
  );
  const canceledOrders = useMemo(
    () => filterAndSort(orders.filter((o) => o.status === 'canceled')),
    [orders, searchQuery, sortOption],
  );

  const visibleList =
    tab === 'active'
      ? activeOrders
      : tab === 'completed'
        ? completedOrders
        : canceledOrders;

  const selectedOrder =
    orders.find((o) => o.id === detailsOrderId) ?? null;

  const handleRefresh = async () => {
    platform.haptics.light();
    setIsRefreshing(true);
    await loadOrders();
    setIsRefreshing(false);
  };

  return (
    <div dir="rtl" className="flex h-full flex-col bg-white">
      {/* Header */}
      <div className="shrink-0 bg-white px-5 pb-2 pt-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-[28px] font-bold text-black">طلباتي</h1>
            <p className="mt-0.5 text-[14px] text-[#757575]">
              {formatOrderCountArabic(orders.length)}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <HeaderBtn
              active={isSearching}
              onClick={() => {
                setIsSearching((prev) => !prev);
                if (isSearching) setSearchQuery('');
              }}
              label="بحث"
            >
              {isSearching ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
            </HeaderBtn>

            <HeaderBtn onClick={() => setSortSheetOpen(true)} label="ترتيب">
              <ArrowUpDown className="h-5 w-5" />
            </HeaderBtn>

            <HeaderBtn onClick={() => void handleRefresh()} label="تحديث">
              {isRefreshing ? (
                <Loader2 className="h-5 w-5 animate-spin text-[#FF7F00]" />
              ) : (
                <RefreshCw className="h-5 w-5" />
              )}
            </HeaderBtn>
          </div>
        </div>

        {/* Animated Search Bar */}
        <AnimatePresence>
          {isSearching && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="mt-3 flex h-[46px] items-center gap-2.5 rounded-[14px] border-[1.5px] border-[#FF7F00]/20 bg-[#757575]/[0.08] px-3.5">
                <Search className="h-5 w-5 text-[#757575]" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث عن طلب..."
                  className="flex-1 bg-transparent text-[14px] text-black outline-none placeholder:text-[#757575]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-[#757575]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Segmented Tab Bar */}
      <div className="mx-4 mb-1.5 mt-2.5 shrink-0 rounded-[16px] bg-[#757575]/[0.08] p-1">
        <div className="grid grid-cols-3 gap-1">
          {(
            [
              {
                key: 'active',
                label: 'نشطة',
                icon: Truck,
                badge: activeOrders.length,
              },
              {
                key: 'completed',
                label: 'مكتملة',
                icon: CheckCircle2,
                badge: 0,
              },
              { key: 'canceled', label: 'ملغية', icon: XCircle, badge: 0 },
            ] as const
          ).map(({ key, label, icon: Icon, badge }) => {
            const isActive = tab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setTab(key);
                  if (searchQuery) setSearchQuery('');
                }}
                className="relative flex h-10 items-center justify-center gap-1.5 rounded-[14px] text-[13px] transition"
                style={{
                  color: isActive ? '#FFFFFF' : '#757575',
                  fontWeight: isActive ? 600 : 500,
                }}
              >
                {isActive && (
                  <motion.span
                    layoutId="orders-tab-indicator"
                    className="absolute inset-0 rounded-[14px] shadow-[0_2px_8px_rgba(255,127,0,0.3)]"
                    style={{
                      background:
                        'linear-gradient(180deg, #FF7F00, rgba(255,127,0,0.85))',
                    }}
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                  {badge > 0 && (
                    <span
                      className="rounded-[10px] px-1.5 py-0.5 text-[11px] font-bold"
                      style={{
                        backgroundColor: isActive
                          ? 'rgba(255,255,255,0.2)'
                          : 'rgba(255,127,0,0.12)',
                        color: isActive ? '#FFFFFF' : '#FF7F00',
                      }}
                    >
                      {badge}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Orders List / Empty State */}
      <div className="scroll-touch flex-1 overflow-y-auto px-4 py-3">
        {visibleList.length === 0 ? (
          <OrdersEmptyState
            tab={tab}
            isSearch={searchQuery.trim().length > 0}
            onClearSearch={() => setSearchQuery('')}
          />
        ) : (
          <div className="flex flex-col gap-3">
            {visibleList.map((order, idx) => (
              <motion.div
                key={order.id}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.32, delay: Math.min(idx * 0.05, 0.25) }}
              >
                <OrderCard
                  order={order}
                  storeName={getMainStoreName(order)}
                  onClick={() => {
                    platform.haptics.light();
                    setDetailsOrderId(order.id);
                  }}
                />
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Sort Options Sheet */}
      <Drawer.Root open={sortSheetOpen} onOpenChange={setSortSheetOpen}>
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-[80] bg-black/50" />
          <Drawer.Content className="fixed bottom-0 z-[90] rounded-t-[24px] bg-white p-5 outline-none">
            <div dir="rtl">
              <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-[#757575]/30" />
              <Drawer.Title className="mb-4 text-[18px] font-bold text-black">
                ترتيب حسب
              </Drawer.Title>
              <Drawer.Description className="sr-only">
                خيارات ترتيب الطلبات
              </Drawer.Description>
              <div className="pb-safe flex flex-col gap-2">
                {SORT_OPTIONS.map(({ value, label, icon: Icon }) => {
                  const selected = sortOption === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => {
                        setSortOption(value);
                        setSortSheetOpen(false);
                      }}
                      className="flex items-center gap-3 rounded-[12px] border-[1.5px] px-4 py-3.5 text-right transition"
                      style={{
                        backgroundColor: selected
                          ? 'rgba(255,127,0,0.1)'
                          : 'transparent',
                        borderColor: selected
                          ? 'rgba(255,127,0,0.3)'
                          : 'rgba(117,117,117,0.1)',
                      }}
                    >
                      <Icon
                        className="h-5 w-5"
                      />
                      <span
                        className="flex-1 text-[14px]"
                        style={{
                          fontWeight: selected ? 600 : 500,
                          color: selected ? '#FF7F00' : '#000000',
                        }}
                      >
                        {label}
                      </span>
                      {selected && (
                        <CheckCircle2 className="h-5 w-5 text-[#FF7F00]" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>

      {/* Dialogs */}
      <OrderDetailsDialog
        order={selectedOrder}
        open={Boolean(selectedOrder)}
        onOpenChange={(open) => {
          if (!open) setDetailsOrderId(null);
        }}
        onRequestCancel={(order) => setCancelOrder(order)}
        onRequestRate={(order) => setRateOrder(order)}
      />

      <CancellationDialog
        order={cancelOrder}
        open={Boolean(cancelOrder)}
        onOpenChange={(open) => {
          if (!open) setCancelOrder(null);
        }}
      />

      <RatingDialog
        order={rateOrder}
        open={Boolean(rateOrder)}
        onOpenChange={(open) => {
          if (!open) setRateOrder(null);
        }}
      />
    </div>
  );
}

function HeaderBtn({
  children,
  onClick,
  active = false,
  label,
}: {
  children: React.ReactNode;
  onClick: () => void;
  active?: boolean;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex h-11 w-11 items-center justify-center rounded-[12px] border-[1.5px] shadow-[0_2px_8px_rgba(0,0,0,0.04)] transition active:scale-95"
      style={{
        backgroundColor: active ? '#FF7F00' : '#FFFFFF',
        borderColor: active ? '#FF7F00' : 'rgba(117,117,117,0.1)',
        color: active ? '#FFFFFF' : '#757575',
      }}
    >
      {children}
    </button>
  );
}

function OrderCard({
  order,
  storeName,
  onClick,
}: {
  order: OrderModel;
  storeName: string;
  onClick: () => void;
}) {
  const statusMeta = ORDER_STATUS_META[order.status];
  const storeCount = Object.keys(order.storeDeliveryPrices).length;
  const itemsCount = getOrderItemsCount(order);

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full rounded-[20px] border-2 bg-white p-4 text-right shadow-[0_4px_12px_rgba(0,0,0,0.05)] transition active:scale-[0.99]"
      style={{ borderColor: `${statusMeta.color}4D` }}
    >
      {/* Header: Order ID + Status Chip */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#FF7F00]/10">
            <ReceiptText className="h-5 w-5 text-[#FF7F00]" />
          </div>
          <div>
            <p dir="ltr" className="text-right text-[15px] font-bold text-black">
              #{getShortOrderId(order.id)}
            </p>
            <p className="text-[12px] text-[#757575]">{itemsCount} عنصر</p>
          </div>
        </div>

        <span
          className="flex items-center gap-1.5 rounded-[20px] px-3 py-1.5 text-[12px] font-semibold text-white"
          style={{
            background: `linear-gradient(135deg, ${statusMeta.color}, ${statusMeta.color}D9)`,
            boxShadow: `0 2px 8px ${statusMeta.color}4D`,
          }}
        >
          <LottiePlayer src={statusMeta.lottie} className="h-[18px] w-6" />
          <span>{statusMeta.shortArabicName}</span>
        </span>
      </div>

      {/* Store info */}
      <div className="mt-3.5 flex items-center gap-2">
        <Store className="h-[18px] w-[18px] shrink-0 text-[#FF7F00]" />
        <span className="min-w-0 flex-1 truncate text-[14px] font-medium text-black">
          {storeCount > 1
            ? `${storeName} و ${storeCount - 1} متجر آخر`
            : storeName}
        </span>

        {order.status === 'delivered' && !order.isRated && (
          <span className="flex shrink-0 items-center gap-1 rounded-full border-2 border-[#FFA000] px-3 py-0.5 text-[11px] font-medium text-[#FFA000]">
            <Star className="h-4 w-4 fill-[#FFA000] text-[#FFA000]" />
            <span>قيم الخدمة</span>
          </span>
        )}
      </div>

      {/* Divider */}
      <div
        className="my-3.5 h-[1px]"
        style={{
          background:
            'linear-gradient(90deg, transparent, rgba(117,117,117,0.15), transparent)',
        }}
      />

      {/* Footer: Price + Stars + Date */}
      <div className="flex items-center justify-between">
        <div className="flex items-baseline gap-1 text-[#FF7F00]">
          <span className="text-[18px] font-extrabold">
            {Math.trunc(order.totalPrice)}
          </span>
          <span className="text-[14px] font-semibold">دج</span>
        </div>

        <div className="flex items-center gap-3">
          {order.status === 'delivered' && order.deliveryRating && (
            <div className="flex items-center">
              {[1, 2, 3, 4, 5].map((i) => (
                <Star
                  key={i}
                  className="h-4 w-4"
                  style={{
                    color:
                      i <= (order.deliveryRating ?? 0)
                        ? '#FFA000'
                        : 'rgba(117,117,117,0.3)',
                    fill:
                      i <= (order.deliveryRating ?? 0)
                        ? '#FFA000'
                        : 'transparent',
                  }}
                />
              ))}
            </div>
          )}

          <div className="flex items-center gap-1 text-[#757575]">
            <Clock className="h-3.5 w-3.5" />
            <span className="text-[12px]">
              {formatRelativeDate(order.createdAt)}
            </span>
          </div>
        </div>
      </div>
    </button>
  );
}

function OrdersEmptyState({
  tab,
  isSearch,
  onClearSearch,
}: {
  tab: OrdersTab;
  isSearch: boolean;
  onClearSearch: () => void;
}) {
  const meta = isSearch
    ? {
        title: 'لا توجد نتائج',
        subtitle: 'جرب البحث بكلمات مختلفة',
        lottie: '/lottie/No_Internet_Connection.json',
        color: '#757575',
      }
    : tab === 'active'
      ? {
          title: 'لا توجد طلبات نشطة',
          subtitle: 'طلباتك الجارية ستظهر هنا',
          lottie: '/lottie/Deliveryguy.json',
          color: '#0084FF',
        }
      : tab === 'canceled'
        ? {
            title: 'لا توجد طلبات ملغية',
            subtitle: 'الطلبات الملغية ستظهر هنا',
            lottie: '/lottie/failedred.json',
            color: '#B30000',
          }
        : {
            title: 'لا توجد طلبات مكتملة',
            subtitle: 'طلباتك المكتملة ستظهر هنا',
            lottie: '/lottie/Success.json',
            color: '#006103',
          };

  return (
    <div className="flex h-full flex-col items-center justify-center p-8 text-center">
      <div
        className="flex h-40 w-40 items-center justify-center rounded-full p-6"
        style={{ backgroundColor: `${meta.color}14` }}
      >
        <LottiePlayer src={meta.lottie} className="h-full w-full" />
      </div>
      <h3 className="mt-7 text-[20px] font-bold text-black">{meta.title}</h3>
      <p className="mt-2.5 text-[14px] text-[#757575]">{meta.subtitle}</p>
      {isSearch && (
        <button
          type="button"
          onClick={onClearSearch}
          className="mt-6 flex items-center gap-2 rounded-[12px] border-[1.5px] border-[#FF7F00]/30 bg-[#FF7F00]/10 px-6 py-3 text-[14px] font-semibold text-[#FF7F00]"
        >
          <X className="h-[18px] w-[18px]" />
          <span>مسح البحث</span>
        </button>
      )}
    </div>
  );
}
