import { create } from 'zustand';
import {
  COINS_EARNED_ON_RATING,
  CUSTOM_CATEGORY,
  CUSTOM_STORE_ID,
  type CancellationReason,
  type OrderConfirmationResult,
  type OrderItemEntry,
  type OrderModel,
} from '../types/models';
import { api } from '../services/api';
import { useAuthStore } from './authStore';
import { useCatalogStore } from './catalogStore';
import { useLocationStore } from './locationStore';

interface CreateOrderInput {
  items: OrderItemEntry[];
  productsPrice: number;
  deliveryPrice: number;
  storeDeliveryPrices: Record<string, number>;
  confirmation: OrderConfirmationResult;
  isAnythingOrder?: boolean;
  anythingDescription?: string;
}

interface OrdersState {
  orders: OrderModel[];
  isLoading: boolean;
  loadOrders: () => Promise<void>;
  placeOrder: (input: CreateOrderInput) => Promise<OrderModel | null>;
  cancelOrder: (orderId: string, reason: CancellationReason, note?: string) => Promise<boolean>;
  submitOrderRatings: (params: {
    orderId: string;
    deliveryRating: number;
    deliveryComment?: string;
    storeRatings: Record<string, { rating: number; comment?: string }>;
  }) => Promise<{ success: boolean; coinsEarned: boolean }>;
  getStoreName: (storeId: string) => string;
  getMainStoreName: (order: OrderModel) => string;
  clearOrders: () => void;
}

export const useOrdersStore = create<OrdersState>((set, get) => ({
  orders: [],
  isLoading: false,

  loadOrders: async () => {
    const client = useAuthStore.getState().client;
    if (!client) return;
    set({ isLoading: true });
    try {
      const orders = await api.orders.getOrders(client.id);
      set({ orders, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  placeOrder: async ({
    items,
    productsPrice,
    deliveryPrice,
    storeDeliveryPrices,
    confirmation,
    isAnythingOrder = false,
    anythingDescription,
  }) => {
    const auth = useAuthStore.getState();
    const client = auth.client;
    if (!client || items.length === 0) return null;

    if (confirmation.usedCoins > 0 && client.hdCoins < confirmation.usedCoins) {
      return null;
    }

    const effectiveDelivery = confirmation.freeDeliveryUsed ? 0 : deliveryPrice;
    const totalPrice = productsPrice + effectiveDelivery;
    const itemsCount = items.reduce((sum, i) => sum + i.quantity, 0);
    const loc = useLocationStore.getState();
    const gpsCoords = `${loc.currentLocation.latitude.toFixed(6)},${loc.currentLocation.longitude.toFixed(6)}`;
    const deliveryAddress = loc.hasRealLocation
      ? `${loc.addressLabel} (${gpsCoords})`
      : loc.addressLabel;

    const created = await api.orders.createOrder(
      {
        userId: client.id,
        items,
        productsPrice,
        deliveryPrice: effectiveDelivery,
        totalPrice,
        storeDeliveryPrices,
        status: 'placed',
        notes:
          confirmation.notes ??
          (isAnythingOrder ? 'طلب مخصص من صفحة "اطلب أي شيء"' : undefined),
        deliveryAddress,
        phoneNumber: confirmation.phoneNumber,
        paymentMethod: confirmation.paymentMethod,
        usedCoins: confirmation.usedCoins,
        usedCoinsValueDzd: confirmation.usedCoinsValueDzd,
        cashAmountDzd: Math.max(0, confirmation.cashRequired),
        freeDeliveryUsed: confirmation.freeDeliveryUsed,
        coinsEarnedFromRating: false,
        coinsForProducts: confirmation.coinsForProducts,
        isRated: false,
        itemsCount,
        isAnythingOrder,
        anythingDescription,
      },
      items,
    );

    if (confirmation.usedCoins > 0) {
      await auth.spendCoins(
        confirmation.usedCoins,
        created.id,
        confirmation.freeDeliveryUsed ? 'توصيل مجاني + دفع' : 'دفع بالعملات',
      );
    }

    await auth.incrementOrderStats(created.totalPrice);
    set((state) => ({ orders: [created, ...state.orders] }));
    return created;
  },

  cancelOrder: async (orderId, reason, note) => {
    const order = get().orders.find((o) => o.id === orderId);
    if (!order) return false;

    const updated = await api.orders.cancelOrder(orderId, reason, note);

    if (order.usedCoins > 0) {
      await useAuthStore.getState().refundCoins(order.usedCoins, orderId);
    }

    set((state) => ({
      orders: state.orders.map((o) => (o.id === orderId ? updated : o)),
    }));
    return true;
  },

  /**
   * Fixes Flutter rating_dialog.dart double-reward bug:
   * Awards +10 HD Coins strictly ONCE when rating a delivered order.
   */
  submitOrderRatings: async ({
    orderId,
    deliveryRating,
    deliveryComment,
    storeRatings,
  }) => {
    const order = get().orders.find((o) => o.id === orderId);
    if (!order) return { success: false, coinsEarned: false };

    let latest = order;

    if (deliveryRating > 0) {
      latest = await api.orders.rateDelivery(orderId, deliveryRating, deliveryComment);
    }

    for (const [storeId, entry] of Object.entries(storeRatings)) {
      if (entry.rating > 0) {
        latest = await api.orders.rateStore(orderId, storeId, entry.rating, entry.comment);
      }
    }

    let coinsEarned = false;
    if (
      order.status === 'delivered' &&
      deliveryRating > 0 &&
      !order.coinsEarnedFromRating
    ) {
      const earned = await useAuthStore
        .getState()
        .earnCoins(COINS_EARNED_ON_RATING, orderId, 'مكافأة تقييم الطلب');
      if (earned) {
        latest = await api.orders.markCoinsEarned(orderId);
        coinsEarned = true;
      }
    }

    set((state) => ({
      orders: state.orders.map((o) => (o.id === orderId ? latest : o)),
    }));
    return { success: true, coinsEarned };
  },

  getStoreName: (storeId) => {
    if (storeId === CUSTOM_STORE_ID) return CUSTOM_CATEGORY;
    return useCatalogStore.getState().getStoreSync(storeId)?.name ?? 'متجر غير معروف';
  },

  getMainStoreName: (order) => {
    if (order.isAnythingOrder) return CUSTOM_CATEGORY;
    const firstItemStore = order.items[0]?.storeName;
    if (firstItemStore) return firstItemStore;
    const storeId = Object.keys(order.storeDeliveryPrices)[0];
    if (!storeId) return 'متجر غير معروف';
    return get().getStoreName(storeId);
  },

  clearOrders: () => set({ orders: [] }),
}));
