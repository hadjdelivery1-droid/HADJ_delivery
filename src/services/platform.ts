import type { GeoLocation } from '../types/models';

export type LocationPermissionState =
  | 'unknown'
  | 'granted'
  | 'denied'
  | 'deniedForever'
  | 'unsupported'
  | 'error';

/**
 * Capacitor-ready platform adapter.
 * Currently backed by standard Web/PWA APIs. When packaging for Google Play
 * and Apple App Store with Capacitor, swap these methods to call
 * @capacitor/haptics, @capacitor/geolocation, @capacitor/app, etc.
 */
export const platform = {
  haptics: {
    light(): void {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(10);
      }
    },
    medium(): void {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(20);
      }
    },
    selection(): void {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(6);
      }
    },
  },

  geolocation: {
    isSupported(): boolean {
      return typeof navigator !== 'undefined' && 'geolocation' in navigator;
    },

    async checkPermission(): Promise<LocationPermissionState> {
      if (!this.isSupported()) return 'unsupported';
      if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
        try {
          const result = await navigator.permissions.query({
            name: 'geolocation',
          });
          if (result.state === 'granted') return 'granted';
          if (result.state === 'denied') return 'deniedForever';
          return 'unknown';
        } catch {
          return 'unknown';
        }
      }
      return 'unknown';
    },

    getCurrentPosition(timeoutMs = 12000): Promise<GeoLocation> {
      return new Promise((resolve, reject) => {
        if (!this.isSupported()) {
          reject(new Error('UNSUPPORTED'));
          return;
        }
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            resolve({
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
            });
          },
          (err) => {
            reject(err);
          },
          {
            enableHighAccuracy: true,
            timeout: timeoutMs,
            maximumAge: 60000,
          },
        );
      });
    },
  },

  storage: {
    get(key: string): string | null {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    set(key: string, value: string): void {
      try {
        localStorage.setItem(key, value);
      } catch {
        // Ignore storage quota errors
      }
    },
    remove(key: string): void {
      try {
        localStorage.removeItem(key);
      } catch {
        // Ignore storage errors
      }
    },
    keys(): string[] {
      try {
        return Object.keys(localStorage);
      } catch {
        return [];
      }
    },
  },

  onAppResume(callback: () => void): () => void {
    const handler = () => {
      if (document.visibilityState === 'visible') {
        callback();
      }
    };
    document.addEventListener('visibilitychange', handler);
    return () => document.removeEventListener('visibilitychange', handler);
  },

  dialPhone(phone: string): void {
    window.location.href = `tel:${phone}`;
  },
};
