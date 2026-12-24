import type {
  CancellationReason,
  ClassItemModel,
  ClientModel,
  CoinTransactionModel,
  OrderItemEntry,
  OrderModel,
  OrderStatus,
  StoreModel,
  VideoReelModel,
} from '../../../types/models';
import { cacheManager } from '../../cache';
import { platform } from '../../platform';
import type {
  AppRepositories,
  AuthSession,
} from '../types';
import {
  SEED_ADS,
  SEED_CATEGORIES,
  SEED_CLASS_ITEMS,
  SEED_DEMO_CLIENT,
  SEED_ITEMS,
  SEED_ORDERS,
  SEED_STORES,
} from './seed';
import { SEED_REELS } from './reelsSeed';

const STORAGE_SESSION = 'hd_mock_session';
const STORAGE_CLIENT = 'hd_mock_client';
const STORAGE_TX = 'hd_mock_transactions';
const STORAGE_ORDERS = 'hd_mock_orders';
const STORAGE_REELS_STATS = 'hd_mock_reels_stats';

const delay = (ms = 260) => new Promise((resolve) => setTimeout(resolve, ms));

function sortStores(stores: StoreModel[]): StoreModel[] {
  return [...stores].sort((a, b) => {
    if (a.isOpen !== b.isOpen) return a.isOpen ? -1 : 1;
    if (a.isPromoted !== b.isPromoted) return a.isPromoted ? -1 : 1;
    if (a.isExclusive !== b.isExclusive) return a.isExclusive ? -1 : 1;
    if (b.rating !== a.rating) return b.rating - a.rating;
    return b.orderCount - a.orderCount;
  });
}

function withAllClassItem(storeId: string, items: ClassItemModel[]): ClassItemModel[] {
  const allChip: ClassItemModel = {
    id: `${storeId}_all`,
    name: 'الكل',
    storeId,
    displayOrder: -1,
    isActive: true,
  };
  return [allChip, ...items];
}

function readJson<T>(key: string, fallback: T): T {
  const raw = platform.storage.get(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  platform.storage.set(key, JSON.stringify(value));
}

function getOrSeedClient(): ClientModel {
  const existing = readJson<ClientModel | null>(STORAGE_CLIENT, null);
  if (existing) return existing;
  writeJson(STORAGE_CLIENT, SEED_DEMO_CLIENT);
  return SEED_DEMO_CLIENT;
}

function getOrSeedOrders(): OrderModel[] {
  const existing = readJson<OrderModel[] | null>(STORAGE_ORDERS, null);
  if (existing) return existing;
  writeJson(STORAGE_ORDERS, SEED_ORDERS);
  return SEED_ORDERS;
}

export const mockRepositories: AppRepositories = {
  auth: {
    async getSession(): Promise<AuthSession | null> {
      return readJson<AuthSession | null>(STORAGE_SESSION, null);
    },

    async login(email: string, _password: string) {
      await delay(500);
      const existing = getOrSeedClient();
      const updatedClient: ClientModel = {
        ...existing,
        email: email.trim(),
        updatedAt: new Date().toISOString(),
      };
      const session: AuthSession = {
        userId: updatedClient.userId,
        email: updatedClient.email,
        name: updatedClient.name,
      };
      writeJson(STORAGE_CLIENT, updatedClient);
      writeJson(STORAGE_SESSION, session);
      return { session, client: updatedClient };
    },

    async register({ email, name, phoneNumber }) {
      await delay(600);
      const now = new Date().toISOString();
      const client: ClientModel = {
        id: `client_${Date.now()}`,
        userId: `user_${Date.now()}`,
        hdCoins: 250, // Demo starter coins so free delivery & slider can be tested immediately
        totalOrders: 0,
        totalSpent: 0,
        createdAt: now,
        updatedAt: now,
        name: name.trim(),
        email: email.trim(),
        phoneNumber: phoneNumber.trim(),
      };
      const session: AuthSession = {
        userId: client.userId,
        email: client.email,
        name: client.name,
      };
      writeJson(STORAGE_CLIENT, client);
      writeJson(STORAGE_SESSION, session);
      writeJson(STORAGE_TX, []);
      return { session, client };
    },

    async logout() {
      await delay(200);
      platform.storage.remove(STORAGE_SESSION);
    },
  },

  client: {
    async getClient(_userId: string) {
      return getOrSeedClient();
    },

    async updateCoins(_clientId: string, newBalance: number, tx) {
      const client = getOrSeedClient();
      const updated: ClientModel = {
        ...client,
        hdCoins: Math.max(0, newBalance),
        updatedAt: new Date().toISOString(),
      };
      writeJson(STORAGE_CLIENT, updated);

      const txs = readJson<CoinTransactionModel[]>(STORAGE_TX, []);
      txs.unshift({
        ...tx,
        id: `TRX-${Date.now()}-${Math.floor(Math.random() * 9999)}`,
        createdAt: new Date().toISOString(),
      });
      writeJson(STORAGE_TX, txs);
      return updated;
    },

    async incrementStats(_clientId: string, amount: number) {
      const client = getOrSeedClient();
      const updated: ClientModel = {
        ...client,
        totalOrders: client.totalOrders + 1,
        totalSpent: client.totalSpent + amount,
        updatedAt: new Date().toISOString(),
      };
      writeJson(STORAGE_CLIENT, updated);
      return updated;
    },

    async getTransactions() {
      return readJson<CoinTransactionModel[]>(STORAGE_TX, []);
    },
  },

  catalog: {
    async getAds() {
      await delay(250);
      return SEED_ADS;
    },

    async getCategories() {
      await delay(220);
      return [...SEED_CATEGORIES].sort((a, b) => {
        if (a.isValidForStores === b.isValidForStores) return 0;
        return a.isValidForStores ? -1 : 1;
      });
    },

    async getAllStores() {
      const cached = cacheManager.getAllStores<StoreModel[]>();
      if (cached) return sortStores(cached);
      await delay(320);
      cacheManager.setAllStores(SEED_STORES);
      return sortStores(SEED_STORES);
    },

    async getStoresByCategory(categoryId: string) {
      const cached = cacheManager.getStoresByCategory<StoreModel[]>(categoryId);
      if (cached) return sortStores(cached);
      await delay(260);
      const filtered = SEED_STORES.filter((s) => s.categoryId === categoryId);
      cacheManager.setStoresByCategory(categoryId, filtered);
      return sortStores(filtered);
    },

    async getStore(storeId: string) {
      const cached = cacheManager.getStore<StoreModel>(storeId);
      if (cached) return cached;
      await delay(200);
      const found = SEED_STORES.find((s) => s.id === storeId) ?? null;
      if (found) cacheManager.setStore(storeId, found);
      return found;
    },

    async getClassItemsForStore(storeId: string) {
      const cached = cacheManager.getClassItems<ClassItemModel[]>(storeId);
      if (cached) return withAllClassItem(storeId, cached);
      await delay(140);
      const list = SEED_CLASS_ITEMS[storeId] ?? [];
      cacheManager.setClassItems(storeId, list);
      return withAllClassItem(storeId, list);
    },

    async getItemsForStore(storeId: string) {
      const cached = cacheManager.getStoreItems<typeof SEED_ITEMS>(storeId);
      if (cached) return cached;
      await delay(200);
      const list = SEED_ITEMS.filter((item) => item.storeId === storeId);
      cacheManager.setStoreItems(storeId, list);
      return list;
    },

    async getItemsForClass(storeId: string, classItemId: string) {
      const all = await this.getItemsForStore(storeId);
      if (!classItemId || classItemId === `${storeId}_all`) return all;
      return all.filter((item) => item.classItemId === classItemId);
    },
  },

  orders: {
    async getOrders(_userId: string) {
      await delay(260);
      return [...getOrSeedOrders()].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
    },

    async createOrder(order, items: OrderItemEntry[]) {
      await delay(400);
      const now = new Date().toISOString();
      const rand = String(Math.floor(Math.random() * 900000 + 100000));
      const newOrder: OrderModel = {
        ...order,
        id: `ORD-${Date.now()}-${rand}`,
        items,
        createdAt: now,
        updatedAt: now,
      };
      const orders = getOrSeedOrders();
      orders.unshift(newOrder);
      writeJson(STORAGE_ORDERS, orders);
      return newOrder;
    },

    async updateStatus(orderId: string, status: OrderStatus, deliveryPersonId?: string) {
      const orders = getOrSeedOrders();
      const idx = orders.findIndex((o) => o.id === orderId);
      if (idx === -1) throw new Error('Order not found');
      const updated: OrderModel = {
        ...orders[idx],
        status,
        deliveryPersonId: deliveryPersonId ?? orders[idx].deliveryPersonId,
        updatedAt: new Date().toISOString(),
      };
      orders[idx] = updated;
      writeJson(STORAGE_ORDERS, orders);
      return updated;
    },

    async cancelOrder(orderId: string, reason: CancellationReason, note?: string) {
      await delay(300);
      const orders = getOrSeedOrders();
      const idx = orders.findIndex((o) => o.id === orderId);
      if (idx === -1) throw new Error('Order not found');
      const updated: OrderModel = {
        ...orders[idx],
        status: 'canceled',
        cancellationReason: reason,
        cancellationNote: note,
        updatedAt: new Date().toISOString(),
      };
      orders[idx] = updated;
      writeJson(STORAGE_ORDERS, orders);
      return updated;
    },

    async rateDelivery(orderId: string, rating: number, comment?: string) {
      await delay(250);
      const orders = getOrSeedOrders();
      const idx = orders.findIndex((o) => o.id === orderId);
      if (idx === -1) throw new Error('Order not found');
      const updated: OrderModel = {
        ...orders[idx],
        deliveryRating: rating,
        deliveryRatingComment: comment,
        isRated: true,
        updatedAt: new Date().toISOString(),
      };
      orders[idx] = updated;
      writeJson(STORAGE_ORDERS, orders);
      return updated;
    },

    async rateStore(orderId: string, storeId: string, rating: number, comment?: string) {
      await delay(200);
      const orders = getOrSeedOrders();
      const idx = orders.findIndex((o) => o.id === orderId);
      if (idx === -1) throw new Error('Order not found');
      const storeRatings = { ...(orders[idx].storeRatings ?? {}), [storeId]: rating };
      const storeRatingComments = {
        ...(orders[idx].storeRatingComments ?? {}),
        ...(comment ? { [storeId]: comment } : {}),
      };
      const updated: OrderModel = {
        ...orders[idx],
        storeRatings,
        storeRatingComments,
        updatedAt: new Date().toISOString(),
      };
      orders[idx] = updated;
      writeJson(STORAGE_ORDERS, orders);
      return updated;
    },

    async markCoinsEarned(orderId: string) {
      const orders = getOrSeedOrders();
      const idx = orders.findIndex((o) => o.id === orderId);
      if (idx === -1) throw new Error('Order not found');
      const updated: OrderModel = {
        ...orders[idx],
        coinsEarnedFromRating: true,
        updatedAt: new Date().toISOString(),
      };
      orders[idx] = updated;
      writeJson(STORAGE_ORDERS, orders);
      return updated;
    },
  },

  reels: {
    async getReels(): Promise<VideoReelModel[]> {
      await delay(140);
      const stats = readJson<Record<string, { likesCount: number; sharesCount: number }>>(
        STORAGE_REELS_STATS,
        {},
      );
      return SEED_REELS.map((reel) => ({
        ...reel,
        likesCount: stats[reel.id]?.likesCount ?? reel.likesCount,
        sharesCount: stats[reel.id]?.sharesCount ?? reel.sharesCount,
      }));
    },

    async toggleLike(reelId: string, liked: boolean) {
      const stats = readJson<Record<string, { likesCount: number; sharesCount: number }>>(
        STORAGE_REELS_STATS,
        {},
      );
      const base = SEED_REELS.find((r) => r.id === reelId);
      const currentLikes = stats[reelId]?.likesCount ?? base?.likesCount ?? 0;
      const currentShares = stats[reelId]?.sharesCount ?? base?.sharesCount ?? 0;
      const nextLikes = Math.max(0, currentLikes + (liked ? 1 : -1));
      stats[reelId] = { likesCount: nextLikes, sharesCount: currentShares };
      writeJson(STORAGE_REELS_STATS, stats);
      return { likesCount: nextLikes };
    },

    async incrementShare(reelId: string) {
      const stats = readJson<Record<string, { likesCount: number; sharesCount: number }>>(
        STORAGE_REELS_STATS,
        {},
      );
      const base = SEED_REELS.find((r) => r.id === reelId);
      const currentLikes = stats[reelId]?.likesCount ?? base?.likesCount ?? 0;
      const currentShares = stats[reelId]?.sharesCount ?? base?.sharesCount ?? 0;
      const nextShares = currentShares + 1;
      stats[reelId] = { likesCount: currentLikes, sharesCount: nextShares };
      writeJson(STORAGE_REELS_STATS, stats);
      return { sharesCount: nextShares };
    },
  },
};
