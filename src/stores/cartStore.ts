import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  ANYTHING_DELIVERY_PRICE,
  CUSTOM_CATEGORY,
  CUSTOM_ITEM_IMAGE,
  CUSTOM_STORE_ID,
  type CartItemModel,
  type ItemModel,
  type OrderItemEntry,
} from '../types/models';
import { calculateDeliveryPrice, capDeliveryPrice } from '../utils/deliveryPrice';
import { useCatalogStore } from './catalogStore';
import { useLocationStore } from './locationStore';

interface CartState {
  items: Record<string, CartItemModel>;
  addItem: (item: ItemModel, quantity?: number) => void;
  addCustomItem: (description: string) => ItemModel;
  removeItem: (itemId: string) => void;
  increment: (itemId: string) => void;
  decrement: (itemId: string) => void;
  clearCart: () => void;
  getItemQuantity: (itemId: string) => number;
  getTotalItemsCount: () => number;
  getProductsPrice: () => number;
  getStoreDeliveryPrices: () => Record<string, number>;
  getDeliveryPrice: () => number;
  getTotalPrice: () => number;
  toOrderItems: () => OrderItemEntry[];
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: {},

      addItem: (item, quantity = 1) => {
        set((state) => {
          const existing = state.items[item.id];
          return {
            items: {
              ...state.items,
              [item.id]: existing
                ? { ...existing, quantity: existing.quantity + quantity }
                : { item, quantity, addedAt: new Date().toISOString() },
            },
          };
        });
      },

      addCustomItem: (description) => {
        const now = new Date().toISOString();
        const customItem: ItemModel = {
          id: `custom_${Date.now()}`,
          name: description.trim(),
          price: 0,
          image: CUSTOM_ITEM_IMAGE,
          category: CUSTOM_CATEGORY,
          description: `طلب مخصص: ${description.trim()}`,
          classItemId: 'custom',
          storeId: CUSTOM_STORE_ID,
          isAvailable: true,
          preparationTime: 30,
          createdAt: now,
          updatedAt: now,
          tags: ['مخصص', CUSTOM_CATEGORY],
          numberOfOrders: 0,
          isPopular: false,
        };
        get().addItem(customItem, 1);
        return customItem;
      },

      removeItem: (itemId) => {
        set((state) => {
          const next = { ...state.items };
          delete next[itemId];
          return { items: next };
        });
      },

      increment: (itemId) => {
        set((state) => {
          const existing = state.items[itemId];
          if (!existing) return state;
          return {
            items: {
              ...state.items,
              [itemId]: { ...existing, quantity: existing.quantity + 1 },
            },
          };
        });
      },

      decrement: (itemId) => {
        set((state) => {
          const existing = state.items[itemId];
          if (!existing) return state;
          if (existing.quantity <= 1) {
            const next = { ...state.items };
            delete next[itemId];
            return { items: next };
          }
          return {
            items: {
              ...state.items,
              [itemId]: { ...existing, quantity: existing.quantity - 1 },
            },
          };
        });
      },

      clearCart: () => set({ items: {} }),

      getItemQuantity: (itemId) => get().items[itemId]?.quantity ?? 0,

      getTotalItemsCount: () =>
        Object.values(get().items).reduce((sum, entry) => sum + entry.quantity, 0),

      getProductsPrice: () =>
        Object.values(get().items).reduce(
          (sum, entry) => sum + entry.item.price * entry.quantity,
          0,
        ),

      getStoreDeliveryPrices: () => {
        const result: Record<string, number> = {};
        const clientLocation = useLocationStore.getState().currentLocation;
        const catalog = useCatalogStore.getState();

        for (const entry of Object.values(get().items)) {
          const storeId = entry.item.storeId;
          if (storeId in result) continue;
          if (storeId === CUSTOM_STORE_ID) {
            result[storeId] = ANYTHING_DELIVERY_PRICE;
            continue;
          }
          const store = catalog.getStoreSync(storeId);
          result[storeId] = store
            ? calculateDeliveryPrice(clientLocation, store.geolocation)
            : 100;
        }
        return result;
      },

      getDeliveryPrice: () => {
        const prices = Object.values(get().getStoreDeliveryPrices());
        const total = prices.reduce((sum, p) => sum + p, 0);
        return capDeliveryPrice(total);
      },

      getTotalPrice: () => get().getProductsPrice() + get().getDeliveryPrice(),

      toOrderItems: () => {
        const catalog = useCatalogStore.getState();
        return Object.values(get().items).map((entry) => ({
          itemId: entry.item.id,
          itemName: entry.item.name,
          itemPrice: entry.item.price,
          itemImage: entry.item.image,
          storeId: entry.item.storeId,
          storeName:
            entry.item.storeId === CUSTOM_STORE_ID
              ? CUSTOM_CATEGORY
              : catalog.getStoreSync(entry.item.storeId)?.name,
          quantity: entry.quantity,
          totalPrice: entry.item.price * entry.quantity,
        }));
      },
    }),
    {
      name: 'hd_cart_storage',
    },
  ),
);
