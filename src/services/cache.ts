import { platform } from './platform';

interface CacheEntry<T> {
  data: T;
  expiryTime: number;
}

const STORES_TTL_MS = 30 * 60 * 1000; // 30 min
const CLASS_ITEMS_TTL_MS = 60 * 60 * 1000; // 60 min
const ITEMS_TTL_MS = 30 * 60 * 1000; // 30 min

class CacheManager {
  private memory = new Map<string, CacheEntry<unknown>>();

  private set<T>(key: string, data: T, ttlMs: number): void {
    const entry: CacheEntry<T> = {
      data,
      expiryTime: Date.now() + ttlMs,
    };
    this.memory.set(key, entry);
    platform.storage.set(key, JSON.stringify(entry));
  }

  private get<T>(key: string): T | null {
    const mem = this.memory.get(key) as CacheEntry<T> | undefined;
    if (mem) {
      if (Date.now() < mem.expiryTime) return mem.data;
      this.memory.delete(key);
    }

    const raw = platform.storage.get(key);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as CacheEntry<T>;
      if (Date.now() < parsed.expiryTime) {
        this.memory.set(key, parsed);
        return parsed.data;
      }
      platform.storage.remove(key);
    } catch {
      platform.storage.remove(key);
    }
    return null;
  }

  clearAll(): void {
    this.memory.clear();
    for (const key of platform.storage.keys()) {
      if (key.startsWith('hd_cache_')) {
        platform.storage.remove(key);
      }
    }
  }

  getAllStores<T>(): T | null {
    return this.get<T>('hd_cache_stores_all');
  }
  setAllStores<T>(data: T): void {
    this.set('hd_cache_stores_all', data, STORES_TTL_MS);
  }

  getStoresByCategory<T>(categoryId: string): T | null {
    return this.get<T>(`hd_cache_stores_cat_${categoryId}`);
  }
  setStoresByCategory<T>(categoryId: string, data: T): void {
    this.set(`hd_cache_stores_cat_${categoryId}`, data, STORES_TTL_MS);
  }

  getStore<T>(storeId: string): T | null {
    return this.get<T>(`hd_cache_store_${storeId}`);
  }
  setStore<T>(storeId: string, data: T): void {
    this.set(`hd_cache_store_${storeId}`, data, STORES_TTL_MS);
  }

  getClassItems<T>(storeId: string): T | null {
    return this.get<T>(`hd_cache_class_${storeId}`);
  }
  setClassItems<T>(storeId: string, data: T): void {
    this.set(`hd_cache_class_${storeId}`, data, CLASS_ITEMS_TTL_MS);
  }

  getStoreItems<T>(storeId: string): T | null {
    return this.get<T>(`hd_cache_items_${storeId}`);
  }
  setStoreItems<T>(storeId: string, data: T): void {
    this.set(`hd_cache_items_${storeId}`, data, ITEMS_TTL_MS);
  }
}

export const cacheManager = new CacheManager();
