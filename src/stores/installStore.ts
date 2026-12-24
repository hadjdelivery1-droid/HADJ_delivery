import { create } from 'zustand';
import {
  detectDeviceEnvironment,
  isRunningStandalone,
  type DeviceEnvironment,
} from '../utils/device';
import { platform } from '../services/platform';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt: () => Promise<void>;
}

const DISMISS_KEY = 'hd_install_prompt_dismissed_at';
const DISMISS_COOLDOWN_MS = 24 * 60 * 60 * 1000; // 24 hours

interface InstallState {
  env: DeviceEnvironment;
  deferredPrompt: BeforeInstallPromptEvent | null;
  isInstalled: boolean;
  sheetOpen: boolean;
  isInstalling: boolean;
  hasAutoShown: boolean;
  initListeners: () => void;
  maybeShowAutoPrompt: () => void;
  openSheet: () => void;
  dismissSheet: (saveCooldown?: boolean) => void;
  triggerNativeInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
}

let listenersAttached = false;

export const useInstallStore = create<InstallState>((set, get) => ({
  env: detectDeviceEnvironment(),
  deferredPrompt: null,
  isInstalled: isRunningStandalone(),
  sheetOpen: false,
  isInstalling: false,
  hasAutoShown: false,

  initListeners: () => {
    if (listenersAttached || typeof window === 'undefined') return;
    listenersAttached = true;

    const env = detectDeviceEnvironment();
    set({ env, isInstalled: env.isStandalone });

    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      set({ deferredPrompt: event as BeforeInstallPromptEvent });
    });

    window.addEventListener('appinstalled', () => {
      set({
        isInstalled: true,
        deferredPrompt: null,
        sheetOpen: false,
        isInstalling: false,
      });
    });

    try {
      const mql = window.matchMedia('(display-mode: standalone)');
      mql.addEventListener?.('change', (e) => {
        if (e.matches) {
          set({ isInstalled: true, sheetOpen: false });
        }
      });
    } catch {
      // Ignore older Safari matchMedia listener errors
    }
  },

  maybeShowAutoPrompt: () => {
    const state = get();
    if (state.isInstalled || state.hasAutoShown) return;

    const dismissedAtRaw = platform.storage.get(DISMISS_KEY);
    if (dismissedAtRaw) {
      const elapsed = Date.now() - Number(dismissedAtRaw);
      if (Number.isFinite(elapsed) && elapsed < DISMISS_COOLDOWN_MS) {
        set({ hasAutoShown: true });
        return;
      }
    }

    set({ sheetOpen: true, hasAutoShown: true });
  },

  openSheet: () => {
    if (get().isInstalled) return;
    set({ sheetOpen: true });
  },

  dismissSheet: (saveCooldown = true) => {
    if (saveCooldown) {
      platform.storage.set(DISMISS_KEY, String(Date.now()));
    }
    set({ sheetOpen: false });
  },

  triggerNativeInstall: async () => {
    const promptEvent = get().deferredPrompt;
    if (!promptEvent) return 'unavailable';

    set({ isInstalling: true });
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice.outcome === 'accepted') {
        set({
          deferredPrompt: null,
          isInstalling: false,
          isInstalled: true,
          sheetOpen: false,
        });
        return 'accepted';
      }
      set({ deferredPrompt: null, isInstalling: false });
      return 'dismissed';
    } catch {
      set({ isInstalling: false });
      return 'unavailable';
    }
  },
}));

