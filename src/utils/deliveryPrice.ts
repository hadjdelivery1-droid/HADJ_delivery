import {
  ANYTHING_DELIVERY_PRICE,
  MAX_DELIVERY_PRICE,
  type DeliveryInfo,
  type DeliveryPriceCategory,
  type GeoLocation,
} from '../types/models';

export const DISTANCE_THRESHOLD_1 = 600.0;
export const DISTANCE_THRESHOLD_2 = 1100.0;
export const PRICE_NEAR = 100.0;
export const PRICE_MEDIUM = 150.0;
export const PRICE_FAR = 200.0;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/** Haversine distance between two coordinates in meters */
export function calculateDistanceMeters(a: GeoLocation, b: GeoLocation): number {
  const earthRadius = 6371000;
  const lat1 = toRadians(a.latitude);
  const lat2 = toRadians(b.latitude);
  const dLat = toRadians(b.latitude - a.latitude);
  const dLng = toRadians(b.longitude - a.longitude);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);

  const h =
    sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));

  return earthRadius * c;
}

export function calculateDeliveryPriceFromDistance(distanceInMeters: number): number {
  if (distanceInMeters < DISTANCE_THRESHOLD_1) return PRICE_NEAR;
  if (distanceInMeters < DISTANCE_THRESHOLD_2) return PRICE_MEDIUM;
  return PRICE_FAR;
}

export function calculateDeliveryPrice(
  clientLocation: GeoLocation,
  storeLocation: GeoLocation,
): number {
  return calculateDeliveryPriceFromDistance(
    calculateDistanceMeters(clientLocation, storeLocation),
  );
}

export function getPriceCategory(distanceInMeters: number): DeliveryPriceCategory {
  if (distanceInMeters < DISTANCE_THRESHOLD_1) return 'near';
  if (distanceInMeters < DISTANCE_THRESHOLD_2) return 'medium';
  return 'far';
}

export function formatDistance(distanceInMeters: number): string {
  if (distanceInMeters < 1000) {
    return `${Math.trunc(distanceInMeters)} م`;
  }
  return `${(distanceInMeters / 1000).toFixed(1)} كم`;
}

export function getDeliveryInfo(
  clientLocation: GeoLocation,
  storeLocation: GeoLocation,
): DeliveryInfo {
  const distanceInMeters = calculateDistanceMeters(clientLocation, storeLocation);
  const price = calculateDeliveryPriceFromDistance(distanceInMeters);
  return {
    distanceInMeters,
    price,
    priceCategory: getPriceCategory(distanceInMeters),
    formattedDistance: formatDistance(distanceInMeters),
    formattedPrice: `${Math.trunc(price)} دج`,
  };
}

export function capDeliveryPrice(totalDelivery: number): number {
  return Math.min(totalDelivery, MAX_DELIVERY_PRICE);
}

export function formatDeliveryPriceLabel(price: number): string {
  if (price === 0) return 'مجاناً';
  if (price === Math.trunc(price)) return `${Math.trunc(price)} دج`;
  return `${price.toFixed(2)} دج`;
}

export { ANYTHING_DELIVERY_PRICE, MAX_DELIVERY_PRICE };
