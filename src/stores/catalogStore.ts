import { create } from 'zustand';
import type {
  AdSlide,
  CategoryModel,
  ClassItemModel,
  ItemModel,
  StoreModel,
} from '../types/models';
import { api } from '../services/api';

interface CatalogState {
  ads: AdSlide[];
  adsLoading: boolean;
  categories: CategoryModel[];
  categoriesLoading: boolean;
  stores: StoreModel[];
  storesById: Record<string, StoreModel>;
  storesLoading: boolean;
  selectedCategoryId: string | null;
  searchQuery: string;
  fetchHomeData: () => Promise<void>;
  fetchStores: (categoryId: string | null) => Promise<void>;
  selectCategory: (categoryId: string | null) => void;
  setSearchQuery: (query: string) => void;
  getStoreSync: (storeId: string) => StoreModel | undefined;
  fetchStoreDetails: (storeId: string) => Promise<{
    store: StoreModel | null;
    classItems: ClassItemModel[];
    items: ItemModel[];
  }>;
  fetchItemsForClass: (storeId: string, classItemId: string) => Promise<ItemModel[]>;
}

export const useCatalogStore = create<CatalogState>((set, get) => ({
  ads: [],
  adsLoading: true,
  categories: [],
  categoriesLoading: true,
  stores: [],
  storesById: {},
  storesLoading: true,
  selectedCategoryId: null,
  searchQuery: '',

  fetchHomeData: async () => {
    set({ adsLoading: true, categoriesLoading: true });
    const [ads, categories] = await Promise.all([
      api.catalog.getAds(),
      api.catalog.getCategories(),
    ]);
    set({ ads, adsLoading: false, categories, categoriesLoading: false });
    await get().fetchStores(get().selectedCategoryId);
  },

  fetchStores: async (categoryId) => {
    set({ storesLoading: true });
    const stores = categoryId
      ? await api.catalog.getStoresByCategory(categoryId)
      : await api.catalog.getAllStores();

    const storesById = { ...get().storesById };
    for (const store of stores) {
      storesById[store.id] = store;
    }

    set({ stores, storesById, storesLoading: false });
  },

  selectCategory: (categoryId) => {
    const next = get().selectedCategoryId === categoryId ? null : categoryId;
    set({ selectedCategoryId: next });
    void get().fetchStores(next);
  },

  setSearchQuery: (query) => set({ searchQuery: query }),

  getStoreSync: (storeId) => get().storesById[storeId],

  fetchStoreDetails: async (storeId) => {
    const [store, classItems, items] = await Promise.all([
      api.catalog.getStore(storeId),
      api.catalog.getClassItemsForStore(storeId),
      api.catalog.getItemsForStore(storeId),
    ]);
    if (store) {
      set((state) => ({
        storesById: { ...state.storesById, [store.id]: store },
      }));
    }
    return { store, classItems, items };
  },

  fetchItemsForClass: async (storeId, classItemId) => {
    return api.catalog.getItemsForClass(storeId, classItemId);
  },
}));
