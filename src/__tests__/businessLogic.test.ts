import { describe, expect, it } from 'vitest';
import {
  calculateDeliveryPrice,
  calculateDeliveryPriceFromDistance,
  capDeliveryPrice,
  formatDeliveryPriceLabel,
} from '../utils/deliveryPrice';
import {
  calculateOrderPayment,
  dzdToHdCoins,
  formatCompactCount,
  hdCoinsToDzd,
} from '../utils/currency';
import { SEED_ITEMS, SEED_STORES } from '../services/api/mock/seed';
import { SEED_REELS } from '../services/api/mock/reelsSeed';
import { isValidAlgerianPhone, toE164, toLocalPhone } from '../utils/phone';
import {
  validateConfirmationPhone,
  validateEmail,
  validatePassword,
} from '../utils/validators';
import { detectDeviceEnvironment } from '../utils/device';
import { DEFAULT_LOCATION } from '../types/models';

describe('deliveryPrice', () => {
  it('applies distance price tiers matching Flutter DeliveryPriceCalculator', () => {
    expect(calculateDeliveryPriceFromDistance(0)).toBe(100);
    expect(calculateDeliveryPriceFromDistance(599)).toBe(100);
    expect(calculateDeliveryPriceFromDistance(600)).toBe(150);
    expect(calculateDeliveryPriceFromDistance(1099)).toBe(150);
    expect(calculateDeliveryPriceFromDistance(1100)).toBe(200);
    expect(calculateDeliveryPriceFromDistance(5000)).toBe(200);
  });

  it('caps multi-store delivery price at 250 DZD', () => {
    expect(capDeliveryPrice(200)).toBe(200);
    expect(capDeliveryPrice(350)).toBe(250);
  });

  it('calculates real Haversine distance prices around Kais', () => {
    expect(
      calculateDeliveryPrice(DEFAULT_LOCATION, { latitude: 35.4952, longitude: 6.9281 }),
    ).toBe(100);
    expect(
      calculateDeliveryPrice(DEFAULT_LOCATION, { latitude: 35.5002, longitude: 6.9285 }),
    ).toBe(150);
    expect(
      calculateDeliveryPrice(DEFAULT_LOCATION, { latitude: 35.506, longitude: 6.931 }),
    ).toBe(200);
  });

  it('formats delivery labels cleanly', () => {
    expect(formatDeliveryPriceLabel(0)).toBe('مجاناً');
    expect(formatDeliveryPriceLabel(150)).toBe('150 دج');
  });
});

describe('currency & HD Coins', () => {
  it('converts 1 DZD = 2 HD Coins', () => {
    expect(dzdToHdCoins(50)).toBe(100);
    expect(hdCoinsToDzd(100)).toBe(50);
  });

  it('calculates cash, mixed, and full coin payment breakdowns accurately', () => {
    const cash = calculateOrderPayment({
      productsPrice: 500,
      deliveryPrice: 150,
      availableCoins: 250,
      useFreeDelivery: false,
      coinsForProducts: 0,
    });
    expect(cash.paymentMethod).toBe('dzd');
    expect(cash.cashRequired).toBe(650);

    const mixed = calculateOrderPayment({
      productsPrice: 500,
      deliveryPrice: 150,
      availableCoins: 250,
      useFreeDelivery: true,
      coinsForProducts: 100,
    });
    expect(mixed.freeDeliveryUsed).toBe(true);
    expect(mixed.effectiveDeliveryPrice).toBe(0);
    expect(mixed.totalCoinsUsed).toBe(200);
    expect(mixed.coinsValueDzd).toBe(50);
    expect(mixed.cashRequired).toBe(450);
    expect(mixed.paymentMethod).toBe('mixed');

    const fullCoins = calculateOrderPayment({
      productsPrice: 50,
      deliveryPrice: 100,
      availableCoins: 250,
      useFreeDelivery: true,
      coinsForProducts: 100,
    });
    expect(fullCoins.paymentMethod).toBe('hdCoins');
    expect(fullCoins.cashRequired).toBe(0);
  });

  it('clamps coin spending to available balance after free delivery', () => {
    const res = calculateOrderPayment({
      productsPrice: 1000,
      deliveryPrice: 150,
      availableCoins: 150,
      useFreeDelivery: true,
      coinsForProducts: 999,
    });
    expect(res.coinsUsedForPayment).toBe(50);
    expect(res.totalCoinsUsed).toBe(150);
  });
});

describe('phone & validators', () => {
  it('validates Algerian phone numbers and converts E.164', () => {
    expect(isValidAlgerianPhone('0551234567')).toBe(true);
    expect(isValidAlgerianPhone('+213661234567')).toBe(true);
    expect(isValidAlgerianPhone('0451234567')).toBe(false);
    expect(toE164('0551234567')).toBe('+213551234567');
    expect(toLocalPhone('+213551234567')).toBe('0551234567');
    expect(validateConfirmationPhone('0771234567')).toBeNull();
    expect(validateConfirmationPhone('1234')).not.toBeNull();
  });

  it('validates email and password rules', () => {
    expect(validateEmail('amine@hadjdelivery.dz')).toBeNull();
    expect(validateEmail('invalid')).not.toBeNull();
    expect(validatePassword(false, '1234567')).not.toBeNull();
    expect(validatePassword(false, '12345678')).toBeNull();
  });
});

describe('device & PWA install environment detection', () => {
  it('detects Android Chrome', () => {
    const env = detectDeviceEnvironment(
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
    );
    expect(env.platform).toBe('android');
    expect(env.browser).toBe('chromium');
    expect(env.isInAppBrowser).toBe(false);
  });

  it('detects iPhone Safari vs iPhone Chrome vs iPadOS', () => {
    const safari = detectDeviceEnvironment(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
    );
    expect(safari.platform).toBe('ios');
    expect(safari.browser).toBe('safari');

    const chromeIos = detectDeviceEnvironment(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/126.0.0.0 Mobile/15E148 Safari/604.1',
    );
    expect(chromeIos.platform).toBe('ios');
    expect(chromeIos.browser).toBe('ios-other');

    const ipad = detectDeviceEnvironment(
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15',
      5,
    );
    expect(ipad.platform).toBe('ios');
    expect(ipad.browser).toBe('safari');
  });

  it('detects Instagram / Facebook in-app browsers', () => {
    const ig = detectDeviceEnvironment(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/21A329 Instagram 302.0.0.23.109',
    );
    expect(ig.platform).toBe('ios');
    expect(ig.browser).toBe('in-app');
    expect(ig.isInAppBrowser).toBe(true);
  });
});

describe('video reels data integrity & formatting', () => {
  it('formats compact like/share counts cleanly', () => {
    expect(formatCompactCount(0)).toBe('0');
    expect(formatCompactCount(950)).toBe('950');
    expect(formatCompactCount(1240)).toBe('1.2K');
    expect(formatCompactCount(2000)).toBe('2K');
    expect(formatCompactCount(1_500_000)).toBe('1.5M');
  });

  it('links every prototype reel to a real seeded store and item', () => {
    const storeIds = new Set(SEED_STORES.map((s) => s.id));
    const itemIds = new Set(SEED_ITEMS.map((i) => i.id));
    expect(SEED_REELS.length).toBeGreaterThanOrEqual(5);
    for (const reel of SEED_REELS) {
      expect(storeIds.has(reel.storeId)).toBe(true);
      expect(itemIds.has(reel.itemId)).toBe(true);
      expect(reel.videoUrl.startsWith('/videos/')).toBe(true);
      expect(reel.posterUrl.startsWith('/videos/')).toBe(true);
    }
  });
});
