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
  hdCoinsToDzd,
} from '../utils/currency';
import { isValidAlgerianPhone, toE164, toLocalPhone } from '../utils/phone';
import {
  validateConfirmationPhone,
  validateEmail,
  validatePassword,
} from '../utils/validators';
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
