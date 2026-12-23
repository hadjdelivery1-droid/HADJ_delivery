import { create } from 'zustand';

export interface ToastMessage {
  id: number;
  message: string;
  subtitle?: string;
  variant: 'success' | 'error' | 'info';
}

interface ToastState {
  toasts: ToastMessage[];
  showToast: (
    message: string,
    options?: { subtitle?: string; variant?: 'success' | 'error' | 'info'; durationMs?: number },
  ) => void;
  dismissToast: (id: number) => void;
}

let nextId = 1;

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  showToast: (message, options) => {
    const id = nextId++;
    const variant = options?.variant ?? 'info';
    const durationMs = options?.durationMs ?? 2800;

    set((state) => ({
      toasts: [...state.toasts.slice(-2), { id, message, subtitle: options?.subtitle, variant }],
    }));

    window.setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
    }, durationMs);
  },
  dismissToast: (id) => {
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
  },
}));
