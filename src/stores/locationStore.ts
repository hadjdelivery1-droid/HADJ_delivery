import { create } from 'zustand';
import { DEFAULT_LOCATION, type GeoLocation } from '../types/models';
import { platform, type LocationPermissionState } from '../services/platform';

interface LocationState {
  currentLocation: GeoLocation;
  hasRealLocation: boolean;
  isUsingFallback: boolean;
  isLoading: boolean;
  status: LocationPermissionState | 'loading';
  errorMessage: string | null;
  locationConfirmed: boolean;
  requestLocation: () => Promise<boolean>;
  useDefaultLocation: () => void;
}

export const useLocationStore = create<LocationState>((set, get) => ({
  currentLocation: DEFAULT_LOCATION,
  hasRealLocation: false,
  isUsingFallback: false,
  isLoading: false,
  status: 'unknown',
  errorMessage: null,
  locationConfirmed: false,

  requestLocation: async () => {
    if (get().hasRealLocation) {
      set({ locationConfirmed: true });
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

    set({ isLoading: true, status: 'loading', errorMessage: null });

    try {
      const coords = await platform.geolocation.getCurrentPosition(12000);
      set({
        currentLocation: coords,
        hasRealLocation: true,
        isUsingFallback: false,
        isLoading: false,
        status: 'granted',
        errorMessage: null,
        locationConfirmed: true,
      });
      return true;
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? Number((err as { code?: unknown }).code)
          : 0;

      if (code === 1) {
        set({
          isLoading: false,
          status: 'deniedForever',
          errorMessage: 'يرجى تفعيل إذن الموقع من إعدادات المتصفح للاستمرار',
        });
      } else if (code === 2 || code === 3) {
        set({
          isLoading: false,
          status: 'error',
          errorMessage: 'تعذر تحديد موقعك، يرجى التأكد من تفعيل GPS والمحاولة مجدداً',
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

  useDefaultLocation: () => {
    set({
      currentLocation: DEFAULT_LOCATION,
      hasRealLocation: false,
      isUsingFallback: true,
      isLoading: false,
      status: 'granted',
      errorMessage: null,
      locationConfirmed: true,
    });
  },
}));
