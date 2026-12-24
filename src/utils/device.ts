export type DevicePlatform = 'android' | 'ios' | 'desktop';
export type BrowserKind = 'safari' | 'ios-other' | 'in-app' | 'chromium' | 'other';

export interface DeviceEnvironment {
  platform: DevicePlatform;
  browser: BrowserKind;
  isStandalone: boolean;
  isInAppBrowser: boolean;
}

export function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    nav.standalone === true ||
    document.referrer.startsWith('android-app://')
  );
}

export function detectDeviceEnvironment(
  uaOverride?: string,
  maxTouchPointsOverride?: number,
): DeviceEnvironment {
  if (typeof window === 'undefined' && !uaOverride) {
    return {
      platform: 'desktop',
      browser: 'other',
      isStandalone: false,
      isInAppBrowser: false,
    };
  }

  const ua = (uaOverride ?? window.navigator.userAgent ?? '').toLowerCase();
  const touchPoints =
    maxTouchPointsOverride ??
    (typeof navigator !== 'undefined' ? navigator.maxTouchPoints ?? 0 : 0);

  const isInAppBrowser =
    /fban|fbav|fb_iab|instagram|tiktok|musical_ly|snapchat|line\/|whatsapp|micromessenger|twitter/.test(
      ua,
    );

  const isIos =
    /iphone|ipad|ipod/.test(ua) ||
    (/macintosh/.test(ua) && touchPoints > 1);
  const isAndroid = /android/.test(ua);

  const platform: DevicePlatform = isIos
    ? 'ios'
    : isAndroid
      ? 'android'
      : 'desktop';

  let browser: BrowserKind = 'other';
  if (isInAppBrowser) {
    browser = 'in-app';
  } else if (isIos) {
    const isCriOS = /crios|fxios|edgios|opios/.test(ua);
    browser = !isCriOS && /safari/.test(ua) ? 'safari' : 'ios-other';
  } else if (/chrome|chromium|edg|samsungbrowser|opr|brave/.test(ua)) {
    browser = 'chromium';
  }

  return {
    platform,
    browser,
    isStandalone: isRunningStandalone(),
    isInAppBrowser,
  };
}

