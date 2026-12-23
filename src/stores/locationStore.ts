import { create } from 'zustand';
import { DEFAULT_LOCATION, type GeoLocation } from '../types/models';
import { platform, type LocationPermissionState } from '../services/platform';
import { calculateDistanceMeters } from '../utils/deliveryPrice';

interface LocationState {
  currentLocation: GeoLocation;
  hasRealLocation: boolean;
  isUsingFallback: boolean;
  isLoading: boolean;
  isWatching: boolean;
  accuracyMeters: number | null;
  addressLabel: string;
  lastUpdatedAt: number | null;
  status: LocationPermissionState | 'loading';
  errorMessage: string | null;
  locationConfirmed: boolean;
  requestLocation: (forceRefresh?: boolean) => Promise<boolean>;
  startWatching: () => void;
  stopWatching: () => void;
  useDefaultLocation: () => void;
}

let stopWatchHandle: (() => void) | null = null;
let lastGeocodedCoords: GeoLocation | null = null;

async function reverseGeocodeArabic(coords: GeoLocation): Promise<string | null> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${coords.latitude}&lon=${coords.longitude}&accept-language=ar`,
      { signal: controller.signal },
    );
    window.clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as {
      address?: {
        road?: string;
        neighbourhood?: string;
        suburb?: string;
        city?: string;
        town?: string;
        village?: string;
        state?: string;
      };
    };
    const a = data.address;
    if (!a) return null;
    const parts = [
      a.road || a.neighbourhood || a.suburb,
      a.town || a.city || a.village || a.state,
    ].filter(Boolean);
    return parts.length > 0 ? parts.join('، ') : null;
  } catch {
    return null;
  }
}

export const useLocationStore = create<LocationState>((set, get) => ({
  currentLocation: DEFAULT_LOCATION,
  hasRealLocation: false,
  isUsingFallback: false,
  isLoading: false,
  isWatching: false,
  accuracyMeters: null,
  addressLabel: 'قايس، خنشلة',
  lastUpdatedAt: null,
  status: 'unknown',
  errorMessage: null,
  locationConfirmed: false,

  requestLocation: async (forceRefresh = false) => {
    if (get().hasRealLocation && !forceRefresh) {
      set({ locationConfirmed: true });
      get().startWatching();
      return true;
    }

    if (!platform.geolocation.isSupported()) {
      set({
        isLoading: false,
        status: 'unsupported',
        errorMessage: 'المتصفح لا يدعم خدمة تحديد الموقع',
      });
      return false;
    }

    if (!platform.geolocation.isSecureContext()) {
      set({
        isLoading: false,
        status: 'insecureContext',
        errorMessage: 'يتطلب GPS اتصالاً آمناً (HTTPS) للعمل على الهاتف',
      });
      return false;
    }

    set({ isLoading: true, status: 'loading', errorMessage: null });

    try {
      const sample = await platform.geolocation.getCurrentPosition(15000);
      set({
        currentLocation: sample.coords,
        hasRealLocation: true,
        isUsingFallback: false,
        isLoading: false,
        accuracyMeters: sample.accuracyMeters,
        addressLabel: 'موقعك الحالي (GPS)',
        lastUpdatedAt: sample.timestamp,
        status: 'granted',
        errorMessage: null,
        locationConfirmed: true,
      });

      // Start live GPS tracking so prices & distances stay accurate while moving
      get().startWatching();

      // Best-effort reverse geocode in background
      lastGeocodedCoords = sample.coords;
      void reverseGeocodeArabic(sample.coords).then((label) => {
        if (label && get().hasRealLocation) {
          set({ addressLabel: label });
        }
      });

      return true;
    } catch (err) {
      const errMessage = err instanceof Error ? err.message : '';
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? Number((err as { code?: unknown }).code)
          : 0;

      if (errMessage === 'INSECURE_CONTEXT') {
        set({
          isLoading: false,
          status: 'insecureContext',
          errorMessage: 'يتطلب GPS اتصالاً آمناً (HTTPS) للعمل على الهاتف',
        });
      } else if (code === 1) {
        set({
          isLoading: false,
          status: 'deniedForever',
          errorMessage: 'يرجى تفعيل إذن الموقع من إعدادات المتصفح للاستمرار',
        });
      } else if (code === 2 || code === 3) {
        set({
          isLoading: false,
          status: 'error',
          errorMessage:
            'تعذر تحديد موقعك، يرجى التأكد من تفعيل GPS في الهاتف والمحاولة مجدداً',
        });
      } else {
        set({
          isLoading: false,
          status: 'denied',
          errorMessage: 'نحتاج إذنك للوصول إلى موقعك لحساب سعر التوصيل بدقة',
        });
      }
      return false;
    }
  },

  startWatching: () => {
    if (stopWatchHandle) return;
    stopWatchHandle = platform.geolocation.watchPosition((sample) => {
      const prev = get().currentLocation;
      const movedMeters = calculateDistanceMeters(prev, sample.coords);

      // Update immediately on better accuracy or movement >= 25m
      if (
        !get().hasRealLocation ||
        movedMeters >= 25 ||
        (sample.accuracyMeters !== null &&
          (get().accuracyMeters === null ||
            sample.accuracyMeters < get().accuracyMeters!))
      ) {
        set({
          currentLocation: sample.coords,
          hasRealLocation: true,
          isUsingFallback: false,
          isWatching: true,
          accuracyMeters: sample.accuracyMeters,
          lastUpdatedAt: sample.timestamp,
          status: 'granted',
        });

        // Re-geocode only if moved > 150m
        if (
          !lastGeocodedCoords ||
          calculateDistanceMeters(lastGeocodedCoords, sample.coords) > 150
        ) {
          lastGeocodedCoords = sample.coords;
          void reverseGeocodeArabic(sample.coords).then((label) => {
            if (label && get().hasRealLocation) {
              set({ addressLabel: label });
            }
          });
        }
      }
    });
    set({ isWatching: true });
  },

  stopWatching: () => {
    stopWatchHandle?.();
    stopWatchHandle = null;
    set({ isWatching: false });
  },

  useDefaultLocation: () => {
    get().stopWatching();
    set({
      currentLocation: DEFAULT_LOCATION,
      hasRealLocation: false,
      isUsingFallback: true,
      isLoading: false,
      accuracyMeters: null,
      addressLabel: 'قايس، خنشلة (افتراضي)',
      lastUpdatedAt: Date.now(),
      status: 'granted',
      errorMessage: null,
      locationConfirmed: true,
    });
  },
}));
