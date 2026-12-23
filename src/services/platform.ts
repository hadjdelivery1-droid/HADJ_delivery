import type { GeoLocation } from '../types/models';

export type LocationPermissionState =
  | 'unknown'
  | 'granted'
  | 'denied'
  | 'deniedForever'
  | 'insecureContext'
  | 'unsupported'
  | 'error';

export interface GeoPositionSample {
  coords: GeoLocation;
  accuracyMeters: number | null;
  timestamp: number;
}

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

    isSecureContext(): boolean {
      if (typeof window === 'undefined') return true;
      return (
        window.isSecureContext ||
        window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1'
      );
    },

    async checkPermission(): Promise<LocationPermissionState> {
      if (!this.isSupported()) return 'unsupported';
      if (!this.isSecureContext()) return 'insecureContext';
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

    getCurrentPosition(timeoutMs = 15000): Promise<GeoPositionSample> {
      return new Promise((resolve, reject) => {
        if (!this.isSupported()) {
          reject(new Error('UNSUPPORTED'));
          return;
        }
        if (!this.isSecureContext()) {
          reject(new Error('INSECURE_CONTEXT'));
          return;
        }
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            resolve({
              coords: {
                latitude: pos.coords.latitude,
                longitude: pos.coords.longitude,
              },
              accuracyMeters: Number.isFinite(pos.coords.accuracy)
                ? Math.round(pos.coords.accuracy)
                : null,
              timestamp: pos.timestamp || Date.now(),
            });
          },
          (err) => {
            reject(err);
          },
          {
            enableHighAccuracy: true,
            timeout: timeoutMs,
            maximumAge: 15000,
          },
        );
      });
    },

    watchPosition(
      onUpdate: (sample: GeoPositionSample) => void,
      onError?: (err: GeolocationPositionError) => void,
    ): () => void {
      if (!this.isSupported() || !this.isSecureContext()) {
        return () => {};
      }
      const watchId = navigator.geolocation.watchPosition(
        (pos) => {
          onUpdate({
            coords: {
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
            },
            accuracyMeters: Number.isFinite(pos.coords.accuracy)
              ? Math.round(pos.coords.accuracy)
              : null,
            timestamp: pos.timestamp || Date.now(),
          });
        },
        (err) => {
          onError?.(err);
        },
        {
          enableHighAccuracy: true,
          timeout: 20000,
          maximumAge: 15000,
        },
      );
      return () => {
        navigator.geolocation.clearWatch(watchId);
      };
    },
  },

  clipboard: {
    async copy(text: string): Promise<boolean> {
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text);
          return true;
        }
      } catch {
        // Fallback below
      }
      try {
        const input = document.createElement('textarea');
        input.value = text;
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.appendChild(input);
        input.focus();
        input.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(input);
        return ok;
      } catch {
        return false;
      }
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
