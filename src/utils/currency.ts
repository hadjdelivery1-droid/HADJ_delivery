import {
  COINS_FOR_FREE_DELIVERY,
  HD_COINS_PER_DZD,
  type PaymentMethod,
} from '../types/models';

function addThousandsCommas(value: string): string {
  return value.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function dzdToHdCoins(amountDzd: number): number {
  return Math.ceil(amountDzd * HD_COINS_PER_DZD);
}

export function hdCoinsToDzd(coins: number): number {
  return coins / HD_COINS_PER_DZD;
}

export function formatDzd(amount: number): string {
  return `${addThousandsCommas(amount.toFixed(0))} دج`;
}

export function formatDzdWithDecimals(amount: number): string {
  if (amount === Math.trunc(amount)) return formatDzd(amount);
  return `${addThousandsCommas(amount.toFixed(2))} دج`;
}

export function formatHdCoins(coins: number): string {
  const formatted = addThousandsCommas(String(coins));
  if (coins === 1) return `${formatted} عملة`;
  if (coins === 2) return `${formatted} عملتان`;
  if (coins >= 3 && coins <= 10) return `${formatted} عملات`;
  return `${formatted} عملة`;
}

export function formatHdCoinsShort(coins: number): string {
  return `${addThousandsCommas(String(coins))} HD`;
}

export function formatCompactCount(count: number): string {
  if (count >= 1_000_000) {
    return `${(count / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (count >= 1_000) {
    return `${(count / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return String(Math.max(0, count));
}

export interface PaymentDetails {
  originalTotal: number;
  deliveryPrice: number;
  effectiveDeliveryPrice: number;
  freeDeliveryUsed: boolean;
  freeDeliveryCoins: number;
  coinsUsedForPayment: number;
  totalCoinsUsed: number;
  coinsValueDzd: number;
  cashRequired: number;
  paymentMethod: PaymentMethod;
}

export function calculateOrderPayment(params: {
  productsPrice: number;
  deliveryPrice: number;
  availableCoins: number;
  useFreeDelivery: boolean;
  coinsForProducts: number;
}): PaymentDetails {
  const {
    productsPrice,
    deliveryPrice,
    availableCoins,
    useFreeDelivery,
    coinsForProducts,
  } = params;

  const canUseFreeDelivery = availableCoins >= COINS_FOR_FREE_DELIVERY;
  const freeDeliveryUsed = useFreeDelivery && canUseFreeDelivery;
  const freeDeliveryCoins = freeDeliveryUsed ? COINS_FOR_FREE_DELIVERY : 0;
  const effectiveDeliveryPrice = freeDeliveryUsed ? 0 : deliveryPrice;

  const remainingCoins = Math.max(0, availableCoins - freeDeliveryCoins);
  const totalAfterDelivery = productsPrice + effectiveDeliveryPrice;
  const maxCoinsUsable = Math.min(remainingCoins, dzdToHdCoins(totalAfterDelivery));
  const clampedCoins = Math.max(0, Math.min(coinsForProducts, maxCoinsUsable));

  const coinsValueDzd = hdCoinsToDzd(clampedCoins);
  const cashRequired = Math.max(0, Math.min(totalAfterDelivery, totalAfterDelivery - coinsValueDzd));
  const totalCoinsUsed = freeDeliveryCoins + clampedCoins;

  let paymentMethod: PaymentMethod = 'dzd';
  if (totalCoinsUsed > 0) {
    paymentMethod = cashRequired <= 0 ? 'hdCoins' : 'mixed';
  }

  return {
    originalTotal: productsPrice + deliveryPrice,
    deliveryPrice,
    effectiveDeliveryPrice,
    freeDeliveryUsed,
    freeDeliveryCoins,
    coinsUsedForPayment: clampedCoins,
    totalCoinsUsed,
    coinsValueDzd,
    cashRequired,
    paymentMethod,
  };
}
