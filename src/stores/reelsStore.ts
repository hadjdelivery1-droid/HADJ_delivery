import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { VideoReelModel } from '../types/models';
import { api } from '../services/api';

interface ReelsState {
  reels: VideoReelModel[];
  likedIds: Record<string, boolean>;
  selectedCategoryId: string | null;
  isMuted: boolean;
  isLoading: boolean;
  loadReels: () => Promise<void>;
  selectCategory: (categoryId: string | null) => void;
  toggleMute: () => void;
  toggleLike: (reelId: string, forceLikeOnly?: boolean) => Promise<boolean>;
  recordShare: (reelId: string) => Promise<void>;
}

export const useReelsStore = create<ReelsState>()(
  persist(
    (set, get) => ({
      reels: [],
      likedIds: {},
      selectedCategoryId: null,
      isMuted: true,
      isLoading: false,

      loadReels: async () => {
        if (get().reels.length > 0) return;
        set({ isLoading: true });
        try {
          const reels = await api.reels.getReels();
          set({ reels, isLoading: false });
        } catch {
          set({ isLoading: false });
        }
      },

      selectCategory: (categoryId) => {
        set({ selectedCategoryId: categoryId });
      },

      toggleMute: () => {
        set((state) => ({ isMuted: !state.isMuted }));
      },

      toggleLike: async (reelId, forceLikeOnly = false) => {
        const currentlyLiked = Boolean(get().likedIds[reelId]);
        if (forceLikeOnly && currentlyLiked) {
          return true;
        }
        const nextLiked = forceLikeOnly ? true : !currentlyLiked;

        // Optimistic update
        set((state) => ({
          likedIds: { ...state.likedIds, [reelId]: nextLiked },
          reels: state.reels.map((r) =>
            r.id === reelId
              ? { ...r, likesCount: Math.max(0, r.likesCount + (nextLiked ? 1 : -1)) }
              : r,
          ),
        }));

        try {
          const res = await api.reels.toggleLike(reelId, nextLiked);
          set((state) => ({
            reels: state.reels.map((r) =>
              r.id === reelId ? { ...r, likesCount: res.likesCount } : r,
            ),
          }));
        } catch {
          // Keep optimistic local state in offline prototype
        }
        return nextLiked;
      },

      recordShare: async (reelId) => {
        set((state) => ({
          reels: state.reels.map((r) =>
            r.id === reelId ? { ...r, sharesCount: r.sharesCount + 1 } : r,
          ),
        }));
        try {
          await api.reels.incrementShare(reelId);
        } catch {
          // Ignore offline error
        }
      },
    }),
    {
      name: 'hd_reels_prefs',
      partialize: (state) => ({ likedIds: state.likedIds }),
    },
  ),
);
