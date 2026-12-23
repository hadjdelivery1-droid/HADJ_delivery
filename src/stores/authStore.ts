import { create } from 'zustand';
import {
  COINS_FOR_FREE_DELIVERY,
  type ClientModel,
  type CoinTransactionModel,
} from '../types/models';
import { api } from '../services/api';
import { platform } from '../services/platform';
import type { AuthSession } from '../services/api/types';

const ONBOARDING_KEY = 'onboarding_completed';

interface AuthState {
  session: AuthSession | null;
  client: ClientModel | null;
  transactions: CoinTransactionModel[];
  onboardingCompleted: boolean;
  isInitialized: boolean;
  isLoading: boolean;
  initialize: () => Promise<'onboarding' | 'login' | 'home'>;
  completeOnboarding: () => void;
  login: (email: string, password: string) => Promise<void>;
  register: (params: {
    email: string;
    password: string;
    name: string;
    phoneNumber: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  spendCoins: (amount: number, orderId: string, description?: string) => Promise<boolean>;
  earnCoins: (amount: number, orderId: string, description?: string) => Promise<boolean>;
  refundCoins: (amount: number, orderId: string) => Promise<boolean>;
  incrementOrderStats: (amount: number) => Promise<void>;
  canGetFreeDelivery: () => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  client: null,
  transactions: [],
  onboardingCompleted: platform.storage.get(ONBOARDING_KEY) === 'true',
  isInitialized: false,
  isLoading: false,

  initialize: async () => {
    const onboardingCompleted = platform.storage.get(ONBOARDING_KEY) === 'true';
    const session = await api.auth.getSession();

    if (session) {
      const client = await api.client.getClient(session.userId);
      const transactions = client ? await api.client.getTransactions(client.id) : [];
      set({
        session,
        client,
        transactions,
        onboardingCompleted,
        isInitialized: true,
      });
      return 'home';
    }

    set({
      session: null,
      client: null,
      transactions: [],
      onboardingCompleted,
      isInitialized: true,
    });
    return onboardingCompleted ? 'login' : 'onboarding';
  },

  completeOnboarding: () => {
    platform.storage.set(ONBOARDING_KEY, 'true');
    set({ onboardingCompleted: true });
  },

  login: async (email, password) => {
    set({ isLoading: true });
    try {
      const { session, client } = await api.auth.login(email, password);
      const transactions = await api.client.getTransactions(client.id);
      set({ session, client, transactions, isLoading: false });
    } catch (e) {
      set({ isLoading: false });
      throw e;
    }
  },

  register: async (params) => {
    set({ isLoading: true });
    try {
      const { session, client } = await api.auth.register(params);
      set({ session, client, transactions: [], isLoading: false });
    } catch (e) {
      set({ isLoading: false });
      throw e;
    }
  },

  logout: async () => {
    await api.auth.logout();
    set({ session: null, client: null, transactions: [] });
  },

  spendCoins: async (amount, orderId, description = 'دفع للطلب') => {
    const client = get().client;
    if (!client || amount <= 0 || client.hdCoins < amount) return false;
    const newBalance = client.hdCoins - amount;
    const updated = await api.client.updateCoins(client.id, newBalance, {
      clientId: client.id,
      type: 'spent',
      amount,
      balanceAfter: newBalance,
      orderId,
      description,
    });
    const transactions = await api.client.getTransactions(client.id);
    set({ client: updated, transactions });
    return true;
  },

  earnCoins: async (amount, orderId, description = 'مكافأة تقييم الطلب') => {
    const client = get().client;
    if (!client || amount <= 0) return false;
    const newBalance = client.hdCoins + amount;
    const updated = await api.client.updateCoins(client.id, newBalance, {
      clientId: client.id,
      type: 'earned',
      amount,
      balanceAfter: newBalance,
      orderId,
      description,
    });
    const transactions = await api.client.getTransactions(client.id);
    set({ client: updated, transactions });
    return true;
  },

  refundCoins: async (amount, orderId) => {
    const client = get().client;
    if (!client || amount <= 0) return false;
    const newBalance = client.hdCoins + amount;
    const updated = await api.client.updateCoins(client.id, newBalance, {
      clientId: client.id,
      type: 'refunded',
      amount,
      balanceAfter: newBalance,
      orderId,
      description: 'استرداد عملات - إلغاء الطلب',
    });
    const transactions = await api.client.getTransactions(client.id);
    set({ client: updated, transactions });
    return true;
  },

  incrementOrderStats: async (amount) => {
    const client = get().client;
    if (!client) return;
    const updated = await api.client.incrementStats(client.id, amount);
    set({ client: updated });
  },

  canGetFreeDelivery: () => (get().client?.hdCoins ?? 0) >= COINS_FOR_FREE_DELIVERY,
}));
