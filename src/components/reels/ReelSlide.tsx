import { memo, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChefHat,
  Forward,
  Heart,
  Pause,
  Play,
  ShoppingBasket,
  Star,
} from 'lucide-react';
import {
  FALLBACK_IMAGE,
  type ItemModel,
  type StoreModel,
  type VideoReelModel,
} from '../../types/models';
import { formatCompactCount } from '../../utils/currency';
import { platform } from '../../services/platform';

interface ReelSlideProps {
  reel: VideoReelModel;
  store: StoreModel;
  item: ItemModel;
  deliveryPrice: number;
  cartItemQty: number;
  isActive: boolean;
  /** Only mount actual <video> on active + next slide for smooth 60fps & low RAM/GPU */
  shouldMountVideo: boolean;
  isLiked: boolean;
  isMuted: boolean;
  onLike: (forceLikeOnly?: boolean) => void;
  onShare: () => void;
  onQuickAddCart: () => void;
  onOrderNow: () => void;
  onOpenStore: () => void;
}

interface HeartBurst {
  id: number;
  x: number;
  y: number;
}

export const ReelSlide = memo(function ReelSlide({
  reel,
  store,
  item,
  deliveryPrice,
  cartItemQty,
  isActive,
  shouldMountVideo,
  isLiked,
  isMuted,
  onLike,
  onShare,
  onQuickAddCart,
  onOrderNow,
  onOpenStore,
}: ReelSlideProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const lastTapTimeRef = useRef(0);
  const singleTapTimerRef = useRef<number | null>(null);

  const [isPaused, setIsPaused] = useState(false);
  const [showPlayStateBadge, setShowPlayStateBadge] = useState<'play' | 'pause' | null>(null);
  const [videoFailed, setVideoFailed] = useState(false);
  const [bursts, setBursts] = useState<HeartBurst[]>([]);

  const canOrder = store.isOpen && item.isAvailable;

  // Control playback cleanly based on viewport activity + pause state
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (!isActive) {
      video.pause();
      if (video.currentTime > 0) {
        video.currentTime = 0;
      }
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = 'scaleX(0)';
      }
      setIsPaused(false);
      return;
    }

    if (isPaused) {
      video.pause();
      return;
    }

    const playPromise = video.play();
    if (playPromise) {
      playPromise.catch(() => {
        // Autoplay policy fallback — poster stays cleanly visible until tap
      });
    }
  }, [isActive, isPaused, shouldMountVideo]);

  // Keep muted attribute in sync
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = isMuted;
    }
  }, [isMuted]);

  useEffect(() => {
    return () => {
      if (singleTapTimerRef.current) {
        window.clearTimeout(singleTapTimerRef.current);
      }
    };
  }, []);

  const flashPlayBadge = (kind: 'play' | 'pause') => {
    setShowPlayStateBadge(kind);
    window.setTimeout(() => {
      setShowPlayStateBadge((curr) => (curr === kind ? null : curr));
    }, 600);
  };

  const handleVideoAreaTap = (e: React.MouseEvent<HTMLDivElement>) => {
    const now = Date.now();
    const delta = now - lastTapTimeRef.current;
    lastTapTimeRef.current = now;

    if (delta < 280) {
      if (singleTapTimerRef.current) {
        window.clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = null;
      }
      const rect = e.currentTarget.getBoundingClientRect();
      const burstId = now;
      setBursts((prev) => [
        ...prev.slice(-2),
        { id: burstId, x: e.clientX - rect.left, y: e.clientY - rect.top },
      ]);
      window.setTimeout(() => {
        setBursts((prev) => prev.filter((b) => b.id !== burstId));
      }, 720);
      platform.haptics.medium();
      onLike(true);
      return;
    }

    singleTapTimerRef.current = window.setTimeout(() => {
      setIsPaused((prev) => {
        const next = !prev;
        flashPlayBadge(next ? 'pause' : 'play');
        return next;
      });
    }, 220);
  };

  // Zero-re-render GPU transform progress bar update
  const handleTimeUpdate = () => {
    const video = videoRef.current;
    const bar = progressBarRef.current;
    if (!video || !bar || !video.duration || !Number.isFinite(video.duration)) return;
    const ratio = Math.max(0, Math.min(1, video.currentTime / video.duration));
    bar.style.transform = `scaleX(${ratio})`;
  };

  return (
    <article
      data-reel-id={reel.id}
      className="relative h-full w-full shrink-0 snap-start snap-always overflow-hidden bg-[#0D0B09] select-none"
    >
      {/* Full-bleed Video / Poster Canvas */}
      <div
        onClick={handleVideoAreaTap}
        className="relative h-full w-full cursor-pointer"
      >
        {/* Poster stays painted underneath so video swap never flashes black */}
        <img
          src={reel.posterUrl || FALLBACK_IMAGE}
          alt={item.name}
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover"
        />

        {shouldMountVideo && !videoFailed && (
          <video
            ref={videoRef}
            src={reel.videoUrl}
            poster={reel.posterUrl}
            playsInline
            loop
            muted={isMuted}
            preload={isActive ? 'auto' : 'metadata'}
            onTimeUpdate={handleTimeUpdate}
            onError={() => setVideoFailed(true)}
            className="absolute inset-0 h-full w-full object-cover"
            style={{ transform: 'translateZ(0)' }}
          />
        )}

        {/* Lightweight Top & Bottom gradient scrims for crisp legibility */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[108px]"
          style={{
            background:
              'linear-gradient(180deg, rgba(0,0,0,0.68) 0%, rgba(0,0,0,0.2) 60%, transparent 100%)',
          }}
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[270px]"
          style={{
            background:
              'linear-gradient(0deg, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.34) 55%, transparent 100%)',
          }}
        />

        {/* Center Pause/Play Feedback Badge */}
        <AnimatePresence>
          {showPlayStateBadge && (
            <motion.div
              initial={{ opacity: 0, scale: 0.72 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.12 }}
              transition={{ duration: 0.2 }}
              className="pointer-events-none absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white"
            >
              {showPlayStateBadge === 'pause' ? (
                <Pause className="h-7 w-7 fill-white" />
              ) : (
                <Play className="h-7 w-7 translate-x-0.5 fill-white" />
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Double-tap floating heart bursts */}
        <AnimatePresence>
          {bursts.map((burst) => (
            <motion.div
              key={burst.id}
              initial={{ opacity: 0, scale: 0.4, y: 0 }}
              animate={{ opacity: [0, 1, 1, 0], scale: [0.4, 1.35, 1.1, 1.4], y: -56 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.68, ease: 'easeOut' }}
              style={{ left: burst.x - 36, top: burst.y - 36 }}
              className="pointer-events-none absolute z-20"
            >
              <Heart className="h-[72px] w-[72px] fill-[#FF3B30] text-[#FF3B30] drop-shadow-[0_6px_18px_rgba(255,59,48,0.5)]" />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Unified bottom overlay stack — Action Rail + Product Card + Progress Bar sit in normal flow so they NEVER overlap */}
      <div
        dir="ltr"
        style={{ paddingBottom: 'calc(66px + var(--safe-bottom))' }}
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col px-3.5"
      >
        {/* Action Rail on LEFT edge, cleanly ABOVE the Product Card */}
        <div className="pointer-events-auto mb-3.5 flex flex-col items-center gap-3.5 self-start">
          {/* 1. Store Avatar Button */}
          <button
            type="button"
            onClick={onOpenStore}
            aria-label={`زيارة متجر ${store.name}`}
            className="flex h-[46px] w-[46px] items-center justify-center rounded-full border-2 border-[#FF7F00] bg-white/95 p-0.5 shadow-[0_4px_12px_rgba(0,0,0,0.3)] transition active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF7F00]"
          >
            <div className="flex h-full w-full items-center justify-center rounded-full border border-[#FF7F00]/30 bg-[#FFF3E0]">
              <ChefHat className="h-5 w-5 text-[#FF7F00]" />
            </div>
          </button>

          {/* 2. Like Button (no heavy backdrop-blur over video decoder) */}
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={() => {
                platform.haptics.light();
                onLike(false);
              }}
              aria-label={isLiked ? 'إلغاء الإعجاب' : 'إعجاب'}
              className="flex h-[44px] w-[44px] items-center justify-center rounded-full border border-white/20 bg-black/50 transition active:scale-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF7F00]"
            >
              <Heart
                className="h-[22px] w-[22px] transition-colors"
                style={{
                  color: isLiked ? '#FF3B30' : '#FFFFFF',
                  fill: isLiked ? '#FF3B30' : 'transparent',
                }}
              />
            </button>
            <span className="text-[11px] font-bold tabular-nums text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
              {formatCompactCount(reel.likesCount)}
            </span>
          </div>

          {/* 3. Share Button */}
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={() => {
                platform.haptics.light();
                onShare();
              }}
              aria-label="مشاركة الفيديو"
              className="flex h-[44px] w-[44px] items-center justify-center rounded-full border border-white/20 bg-black/50 text-white transition active:scale-88 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF7F00]"
            >
              <Forward className="h-[22px] w-[22px]" />
            </button>
            <span className="text-[11px] font-semibold text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
              مشاركة
            </span>
          </div>

          {/* 4. Quick Add-to-Cart Button */}
          <button
            type="button"
            onClick={onQuickAddCart}
            aria-label="إضافة للسلة"
            className="relative flex h-[44px] w-[44px] items-center justify-center rounded-full border border-white/20 bg-black/50 text-white transition active:scale-88 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF7F00]"
          >
            <ShoppingBasket className="h-5 w-5" />
            <span className="absolute -right-1 -top-1 flex h-[19px] min-w-[19px] items-center justify-center rounded-full bg-[#FF7F00] px-1 text-[10px] font-extrabold text-white shadow-sm">
              {cartItemQty > 0 ? cartItemQty : '+1'}
            </span>
          </button>
        </div>

        {/* Crisp White Product Card — zero wrapping/clipping even on 360px phones */}
        <div
          dir="rtl"
          className="pointer-events-auto flex w-full items-center gap-2.5 rounded-[20px] bg-white p-2.5 shadow-[0_8px_24px_rgba(0,0,0,0.32)]"
        >
          {/* Right (RTL start): Thumbnail */}
          <button
            type="button"
            onClick={onOpenStore}
            aria-label={item.name}
            className="h-[60px] w-[60px] shrink-0 overflow-hidden rounded-[14px] bg-gray-100 focus-visible:outline-2 focus-visible:outline-[#FF7F00]"
          >
            <img
              src={reel.posterUrl || item.image || FALLBACK_IMAGE}
              alt={item.name}
              decoding="async"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE;
              }}
              className="h-full w-full object-cover"
            />
          </button>

          {/* Center: Clean 3-row info with nowrap price/delivery */}
          <button
            type="button"
            onClick={onOpenStore}
            className="min-w-0 flex-1 text-right focus-visible:outline-2 focus-visible:outline-[#FF7F00]"
          >
            <h2 className="truncate text-[15px] font-extrabold leading-snug text-black">
              {item.name}
            </h2>

            <div className="mt-0.5 flex items-center gap-1.5 overflow-hidden text-[11px] font-medium text-[#757575]">
              <span className="truncate font-semibold text-[#555555]">
                {store.name}
              </span>
              <span className="inline-flex shrink-0 items-center gap-0.5 font-bold text-[#555555]">
                <Star className="h-3 w-3 fill-[#FFA000] text-[#FFA000]" />
                {store.rating}
              </span>
              <span
                className="shrink-0 font-bold"
                style={{ color: store.isOpen ? '#006103' : '#B30000' }}
              >
                {store.isOpen ? 'مفتوح' : 'مغلق'}
              </span>
            </div>

            <div className="mt-1 flex items-baseline gap-2 whitespace-nowrap">
              <span className="text-[15px] font-extrabold text-[#FF7F00]">
                {Math.trunc(item.price)} دج
              </span>
              <span className="text-[11px] font-semibold text-[#757575]">
                توصيل {Math.trunc(deliveryPrice)} دج
              </span>
            </div>
          </button>

          {/* Left (RTL end): Order Now CTA */}
          <button
            type="button"
            onClick={onOrderNow}
            className="shrink-0 whitespace-nowrap rounded-full px-3.5 py-2 text-[13px] font-extrabold transition active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF7F00]"
            style={
              canOrder
                ? {
                    backgroundColor: '#FF7F00',
                    color: '#FFFFFF',
                    boxShadow: '0 4px 10px rgba(255,127,0,0.35)',
                  }
                : {
                    backgroundColor: 'rgba(117,117,117,0.2)',
                    color: '#757575',
                  }
            }
          >
            {!store.isOpen ? 'مغلق' : !item.isAvailable ? 'غير متوفر' : 'اطلب الآن'}
          </button>
        </div>

        {/* Thin 3px GPU-accelerated playback progress bar right above the blurred bottom tab bar */}
        <div
          dir="rtl"
          className="mt-2 h-[3px] w-full overflow-hidden rounded-full bg-white/30"
        >
          <div
            ref={progressBarRef}
            className="h-full w-full origin-right rounded-full bg-[#FF7F00]"
            style={{ transform: 'scaleX(0)' }}
          />
        </div>
      </div>
    </article>
  );
});
