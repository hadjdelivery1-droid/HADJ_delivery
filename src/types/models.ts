export const APP_COLORS = {
  primary: '#FF7F00',
  secondary: '#FFFFFF',
  thirdly: '#FFA166',
  background: '#FFFFFF',
  cardBackground: '#FFF3E0',
  textPrimary: '#000000',
  textSecondary: '#757575',
  bad: '#B30000',
  good: '#006103',
  inprocess: '#0084FF',
  pending: '#FFA000',
} as const;

export const HD_COINS_PER_DZD = 2.0;
export const COINS_EARNED_ON_RATING = 10;
export const COINS_FOR_FREE_DELIVERY = 100;
export const MINIMUM_COINS_TO_USE = 10;
export const MAX_DELIVERY_PRICE = 250.0;
export const ANYTHING_DELIVERY_PRICE = 200.0;
export const CUSTOM_STORE_ID = 'anything_custom';
export const CUSTOM_CATEGORY = 'اطلب أي شيء';
export const CUSTOM_ITEM_IMAGE = '/images/anything.png';
export const FALLBACK_IMAGE = '/images/hadjADS.png';

export interface GeoLocation {
  latitude: number;
  longitude: number;
}

/** Default city center: Kais, Khenchela, Algeria */
export const DEFAULT_LOCATION: GeoLocation = {
  latitude: 35.493038,
  longitude: 6.92664,
};

export type DeliveryPriceCategory = 'near' | 'medium' | 'far';

export interface DeliveryInfo {
  distanceInMeters: number;
  price: number;
  priceCategory: DeliveryPriceCategory;
  formattedDistance: string;
  formattedPrice: string;
}

export interface OnboardingSlide {
  title: string;
  description: string;
  image?: string;
  lottie?: string;
}

export interface AdSlide {
  id: string;
  imageUrl: string;
  createdAt: string;
}

export interface CategoryModel {
  id: string;
  name: string;
  iconPath: string;
  isValidForStores: boolean;
}

export interface ClassItemModel {
  id: string;
  name: string;
  storeId: string;
  displayOrder: number;
  isActive: boolean;
}

export interface StoreModel {
  id: string;
  name: string;
  specialty: string;
  categoryId: string;
  location: string;
  orderCount: number;
  rating: number;
  imageUrl: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  isOpen: boolean;
  geolocation: GeoLocation;
  isPromoted: boolean;
  isExclusive: boolean;
  categories: string[];
}

export interface ItemModel {
  id: string;
  name: string;
  price: number;
  image: string;
  category: string;
  isPopular: boolean;
  description: string;
  classItemId: string;
  storeId: string;
  isAvailable: boolean;
  preparationTime: number;
  createdAt: string;
  updatedAt: string;
  tags: string[];
  numberOfOrders: number;
}

export interface CartItemModel {
  item: ItemModel;
  quantity: number;
  addedAt: string;
}

export interface OrderItemEntry {
  itemId: string;
  itemName: string;
  itemPrice: number;
  itemImage: string;
  storeId: string;
  storeName?: string;
  quantity: number;
  totalPrice: number;
}

export type PaymentMethod = 'dzd' | 'hdCoins' | 'mixed';

export const PAYMENT_METHOD_META: Record<
  PaymentMethod,
  { arabicName: string; arabicDescription: string }
> = {
  dzd: {
    arabicName: 'نقداً (دج)',
    arabicDescription: 'الدفع نقداً عند التوصيل',
  },
  hdCoins: {
    arabicName: 'عملات HD',
    arabicDescription: 'استخدام رصيد عملات HD',
  },
  mixed: {
    arabicName: 'مختلط',
    arabicDescription: 'جزء بالعملات والباقي نقداً',
  },
};

export type OrderStatus =
  | 'placed'
  | 'accepted'
  | 'preparing'
  | 'inTransit'
  | 'delivered'
  | 'canceled';

export const ORDER_STATUS_META: Record<
  OrderStatus,
  {
    arabicName: string;
    shortArabicName: string;
    color: string;
    lottie: string;
    stepTitle: string;
    stepDescription: string;
  }
> = {
  placed: {
    arabicName: 'طلب موضوع',
    shortArabicName: 'قيد الانتظار',
    color: APP_COLORS.primary,
    lottie: '/lottie/Clock_loop.json',
    stepTitle: 'تم استلام الطلب',
    stepDescription: 'تم تأكيد طلبك بنجاح',
  },
  accepted: {
    arabicName: 'تم استلام من قبل عامل توصيل',
    shortArabicName: 'تم القبول',
    color: APP_COLORS.inprocess,
    lottie: '/lottie/Offer.json',
    stepTitle: 'تم قبول الطلب',
    stepDescription: 'تم قبول طلبك من المتجر',
  },
  preparing: {
    arabicName: 'جاري التحضير',
    shortArabicName: 'قيد التحضير',
    color: APP_COLORS.inprocess,
    lottie: '/lottie/Clock_loop.json',
    stepTitle: 'جاري التحضير',
    stepDescription: 'المتجر يحضر طلبك الآن',
  },
  inTransit: {
    arabicName: 'طلب في الطريق',
    shortArabicName: 'في الطريق',
    color: APP_COLORS.primary,
    lottie: '/lottie/Deliveryguy.json',
    stepTitle: 'في الطريق إليك',
    stepDescription: 'عامل التوصيل في طريقه إليك',
  },
  delivered: {
    arabicName: 'طلب اتسلم بنجاح',
    shortArabicName: 'تم التوصيل',
    color: APP_COLORS.good,
    lottie: '/lottie/Success.json',
    stepTitle: 'تم التوصيل',
    stepDescription: 'تم تسليم طلبك بنجاح',
  },
  canceled: {
    arabicName: 'طلب تم الغائه',
    shortArabicName: 'ملغى',
    color: APP_COLORS.bad,
    lottie: '/lottie/failedred.json',
    stepTitle: 'تم إلغاء الطلب',
    stepDescription: 'تم إلغاء الطلب',
  },
};

export type CancellationReason =
  | 'outOfStock'
  | 'excessiveDelay'
  | 'orderError'
  | 'customerChangedMind'
  | 'deliveryIssue'
  | 'other';

export const CANCELLATION_REASONS: Array<{
  value: CancellationReason;
  arabicName: string;
}> = [
  { value: 'outOfStock', arabicName: 'عدم توفر المنتج' },
  { value: 'excessiveDelay', arabicName: 'تأخير زائد' },
  { value: 'orderError', arabicName: 'خطأ في الطلب' },
  { value: 'customerChangedMind', arabicName: 'تغيير رأي العميل' },
  { value: 'deliveryIssue', arabicName: 'مشكلة في التوصيل' },
  { value: 'other', arabicName: 'سبب آخر' },
];

export function getCancellationReasonLabel(reason?: CancellationReason): string {
  return (
    CANCELLATION_REASONS.find((r) => r.value === reason)?.arabicName ?? 'غير محدد'
  );
}

export interface DeliveryPersonModel {
  id: string;
  name: string;
  phone: string;
  imageUrl?: string;
  rating: number;
  totalDeliveries: number;
  totalRatings: number;
  vehicleType?: string;
  isAvailable: boolean;
  isVerified: boolean;
}

export const PLACEHOLDER_DELIVERY_PERSON: DeliveryPersonModel = {
  id: 'delivery_001',
  name: 'أحمد محمد',
  phone: '0551234567',
  rating: 4.8,
  totalDeliveries: 156,
  totalRatings: 94,
  vehicleType: 'دراجة نارية',
  isAvailable: true,
  isVerified: true,
};

export interface OrderModel {
  id: string;
  userId: string;
  items: OrderItemEntry[];
  productsPrice: number;
  deliveryPrice: number;
  totalPrice: number;
  storeDeliveryPrices: Record<string, number>;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  notes?: string;
  deliveryAddress?: string;
  phoneNumber?: string;
  deliveryPersonId?: string;
  cancellationReason?: CancellationReason;
  cancellationNote?: string;
  deliveryRating?: number;
  deliveryRatingComment?: string;
  storeRatings?: Record<string, number>;
  storeRatingComments?: Record<string, string>;
  paymentMethod: PaymentMethod;
  usedCoins: number;
  usedCoinsValueDzd: number;
  cashAmountDzd: number;
  freeDeliveryUsed: boolean;
  coinsEarnedFromRating: boolean;
  coinsForProducts: number;
  isRated: boolean;
  itemsCount: number;
  isAnythingOrder: boolean;
  anythingDescription?: string;
}

export interface OrderConfirmationResult {
  confirmed: boolean;
  paymentMethod: PaymentMethod;
  usedCoins: number;
  usedCoinsValueDzd: number;
  freeDeliveryUsed: boolean;
  phoneNumber: string;
  notes?: string;
  cashRequired: number;
  coinsForProducts: number;
}

export interface ClientModel {
  id: string;
  userId: string;
  hdCoins: number;
  totalOrders: number;
  totalSpent: number;
  createdAt: string;
  updatedAt: string;
  name: string;
  email: string;
  phoneNumber: string;
}

export type CoinTransactionType = 'earned' | 'spent' | 'refunded' | 'bonus';

export interface CoinTransactionModel {
  id: string;
  clientId: string;
  type: CoinTransactionType;
  amount: number;
  balanceAfter: number;
  orderId?: string;
  description: string;
  createdAt: string;
}

export type OrderSortOption = 'newest' | 'oldest' | 'priceHigh' | 'priceLow';

export function canOrderBeCanceled(order: OrderModel): boolean {
  return (
    order.status === 'placed' ||
    order.status === 'accepted' ||
    order.status === 'preparing'
  );
}

export function canOrderBeRated(order: OrderModel): boolean {
  return order.status === 'delivered' && !order.isRated;
}

export function getOrderItemsCount(order: OrderModel): number {
  const sum = order.items.reduce((acc, item) => acc + item.quantity, 0);
  return sum > 0 ? sum : order.itemsCount;
}

export interface VideoReelModel {
  id: string;
  videoUrl: string;
  posterUrl: string;
  caption: string;
  categoryId: string;
  storeId: string;
  itemId: string;
  likesCount: number;
  sharesCount: number;
  durationSeconds: number;
  createdAt: string;
}
