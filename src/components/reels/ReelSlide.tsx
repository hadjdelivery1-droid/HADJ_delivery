import { useEffect, useRef, useState } from 'react';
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
  shouldPreload: boolean;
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

export function ReelSlide({
  reel,
  store,
  item,
  deliveryPrice,
  cartItemQty,
  isActive,
  shouldPreload,
  isLiked,
  isMuted,
  onLike,
  onShare,
  onQuickAddCart,
  onOrderNow,
  onOpenStore,
}: ReelSlideProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const lastTapTimeRef = useRef(0);
  const singleTapTimerRef = useRef<number | null>(null);

  const [isPaused, setIsPaused] = useState(false);
  const [showPlayStateBadge, setShowPlayStateBadge] = useState<'play' | 'pause' | null>(null);
  const [progress, setProgress] = useState(0);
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
      setIsPaused(false);
      setProgress(0);
      return;
    }

    if (isPaused) {
      video.pause();
      return;
    }

    const playPromise = video.play();
    if (playPromise) {
      playPromise.catch(() => {
        // Autoplay policy fallback — stays cleanly on poster until user taps
      });
    }
  }, [isActive, isPaused]);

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
    }, 650);
  };

  const handleVideoAreaTap = (e: React.MouseEvent<HTMLDivElement>) => {
    const now = Date.now();
    const delta = now - lastTapTimeRef.current;
    lastTapTimeRef.current = now;

    if (delta < 280) {
      // Double tap → like + heart burst
      if (singleTapTimerRef.current) {
        window.clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = null;
      }
      const rect = e.currentTarget.getBoundingClientRect();
      const burstId = now;
      setBursts((prev) => [
        ...prev.slice(-3),
        { id: burstId, x: e.clientX - rect.left, y: e.clientY - rect.top },
      ]);
      window.setTimeout(() => {
        setBursts((prev) => prev.filter((b) => b.id !== burstId));
      }, 750);
      platform.haptics.medium();
      onLike(true);
      return;
    }

    // Single tap → toggle play/pause (delayed slightly to distinguish double tap)
    singleTapTimerRef.current = window.setTimeout(() => {
      setIsPaused((prev) => {
        const next = !prev;
        flashPlayBadge(next ? 'pause' : 'play');
        return next;
      });
    }, 220);
  };

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video || !video.duration || !Number.isFinite(video.duration)) return;
    setProgress(Math.min(100, (video.currentTime / video.duration) * 100));
  };

  return (
    <article
      data-reel-id={reel.id}
      className="relative h-full w-full shrink-0 snap-start snap-always overflow-hidden bg-[#0D0B09] select-none"
    >
      {/* Video / Poster Canvas */}
      <div
        onClick={handleVideoAreaTap}
        className="relative h-full w-full cursor-pointer"
      >
        {!videoFailed ? (
          <video
            ref={videoRef}
            src={reel.videoUrl}
            poster={reel.posterUrl}
            playsInline
            loop
            muted={isMuted}
            preload={isActive ? 'auto' : shouldPreload ? 'metadata' : 'none'}
            onTimeUpdate={handleTimeUpdate}
            onError={() => setVideoFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <img
            src={reel.posterUrl || FALLBACK_IMAGE}
            alt={item.name}
            className="h-full w-full object-cover"
          />
        )}

        {/* Top & Bottom cinematic gradient scrims for crisp UI contrast */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[120px]"
          style={{
            background:
              'linear-gradient(180deg, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.22) 60%, transparent 100%)',
          }}
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[250px]"
          style={{
            background:
              'linear-gradient(0deg, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.34) 58%, transparent 100%)',
          }}
        />

        {/* Center Pause/Play Feedback Badge */}
        <AnimatePresence>
          {showPlayStateBadge && (
            <motion.div
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.15 }}
              transition={{ duration: 0.22 }}
              className="pointer-events-none absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md"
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
              transition={{ duration: 0.7, ease: 'easeOut' }}
              style={{ left: burst.x - 36, top: burst.y - 36 }}
              className="pointer-events-none absolute z-20"
            >
              <Heart className="h-[72px] w-[72px] fill-[#FF3B30] text-[#FF3B30] drop-shadow-[0_6px_18px_rgba(255,59,48,0.55)]" />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Left-Edge Vertical Action Rail (RTL-ergonomic, matches mockup) */}
      <div className="absolute bottom-[136px] left-3.5 z-20 flex flex-col items-center gap-4">
        {/* 1. Store Avatar Button */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          onClick={onOpenStore}
          aria-label={`زيارة متجر ${store.name}`}
          className="flex h-[48px] w-[48px] items-center justify-center rounded-full border-2 border-[#FF7F00] bg-white/95 p-0.5 shadow-[0_4px_14px_rgba(255,127,0,0.4)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF7F00]"
        >
          <div className="flex h-full w-full items-center justify-center rounded-full border border-[#FF7F00]/30 bg-[#FFF3E0]">
            <ChefHat className="h-6 w-6 text-[#FF7F00]" />
          </div>
        </motion.button>

        {/* 2. Like Button */}
        <div className="flex flex-col items-center gap-1">
          <motion.button
            type="button"
            whileTap={{ scale: 0.85 }}
            onClick={() => {
              platform.haptics.light();
              onLike(false);
            }}
            aria-label={isLiked ? 'إلغاء الإعجاب' : 'إعجاب'}
            className="flex h-[46px] w-[46px] items-center justify-center rounded-full border border-white/15 bg-black/45 backdrop-blur-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF7F00]"
          >
            <motion.div
              key={isLiked ? 'liked' : 'unliked'}
              initial={{ scale: 0.75 }}
              animate={{ scale: [1.3, 0.92, 1] }}
              transition={{ duration: 0.3 }}
            >
              <Heart
                className="h-6 w-6 transition-colors"
                style={{
                  color: isLiked ? '#FF3B30' : '#FFFFFF',
                  fill: isLiked ? '#FF3B30' : 'transparent',
                }}
              />
            </motion.div>
          </motion.button>
          <span className="text-[12px] font-bold tabular-nums text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
            {formatCompactCount(reel.likesCount)}
          </span>
        </div>

        {/* 3. Share Button */}
        <div className="flex flex-col items-center gap-1">
          <motion.button
            type="button"
            whileTap={{ scale: 0.88 }}
            onClick={() => {
              platform.haptics.light();
              onShare();
            }}
            aria-label="مشاركة الفيديو"
            className="flex h-[46px] w-[46px] items-center justify-center rounded-full border border-white/15 bg-black/45 text-white backdrop-blur-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF7F00]"
          >
            <Forward className="h-6 w-6" />
          </motion.button>
          <span className="text-[11px] font-semibold text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
            مشاركة
          </span>
        </div>

        {/* 4. Quick Add-to-Cart Button */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.88 }}
          onClick={onQuickAddCart}
          aria-label="إضافة للسلة"
          className="relative flex h-[46px] w-[46px] items-center justify-center rounded-full border border-white/15 bg-black/45 text-white backdrop-blur-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF7F00]"
        >
          <ShoppingBasket className="h-[22px] w-[22px]" />
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FF7F00] px-1 text-[11px] font-extrabold text-white shadow-sm">
            {cartItemQty > 0 ? cartItemQty : '+1'}
          </span>
        </motion.button>
      </div>

      {/* Bottom Floating White Product Card + Thin Orange Playback Bar */}
      <div className="absolute inset-x-0 bottom-0 z-20 flex flex-col px-3.5 pb-2">
        {/* Crisp White Product Card (matches mockup 1:1) */}
        <div
          dir="rtl"
          className="flex items-center gap-3 rounded-[22px] bg-white p-3 shadow-[0_10px_30px_rgba(0,0,0,0.35)]"
        >
          {/* Right (RTL start): Food thumbnail */}
          <button
            type="button"
            onClick={onOpenStore}
            aria-label={item.name}
            className="h-[66px] w-[66px] shrink-0 overflow-hidden rounded-[14px] bg-gray-100 focus-visible:outline-2 focus-visible:outline-[#FF7F00]"
          >
            <img
              src={reel.posterUrl || item.image || FALLBACK_IMAGE}
              alt={item.name}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE;
              }}
              className="h-full w-full object-cover"
            />
          </button>

          {/* Center: Title, Store + Rating + Open status, Price + GPS Delivery */}
          <button
            type="button"
            onClick={onOpenStore}
            className="min-w-0 flex-1 text-right focus-visible:outline-2 focus-visible:outline-[#FF7F00]"
          >
            <h2 className="truncate text-[16px] font-extrabold leading-tight text-black">
              {item.name}
            </h2>

            <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12px] font-medium text-[#757575]">
              <span className="truncate font-semibold text-[#555555]">
                {store.name}
              </span>
              <span className="inline-flex items-center gap-0.5 font-bold text-[#555555]">
                <Star className="h-3.5 w-3.5 fill-[#FFA000] text-[#FFA000]" />
                {store.rating}
              </span>
              <span
                className="font-bold"
                style={{ color: store.isOpen ? '#006103' : '#B30000' }}
              >
                {store.isOpen ? 'مفتوح' : 'مغلق'}
              </span>
            </div>

            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="text-[16px] font-extrabold text-[#FF7F00]">
                {Math.trunc(item.price)} دج
              </span>
              <span className="text-[12px] font-semibold text-[#757575]">
                توصيل {Math.trunc(deliveryPrice)} دج
              </span>
            </div>
          </button>

          {/* Left (RTL end): Order Now CTA */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={onOrderNow}
            className="shrink-0 rounded-full px-4 py-2.5 text-[14px] font-extrabold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF7F00]"
            style={
              canOrder
                ? {
                    backgroundColor: '#FF7F00',
                    color: '#FFFFFF',
                    boxShadow: '0 4px 12px rgba(255,127,0,0.4)',
                  }
                : {
                    backgroundColor: 'rgba(117,117,117,0.2)',
                    color: '#757575',
                  }
            }
          >
            {!store.isOpen ? 'مغلق' : !item.isAvailable ? 'غير متوفر' : 'اطلب الآن'}
          </motion.button>
        </div>

        {/* Thin 3px #FF7F00 Video Progress Bar */}
        <div className="mt-2.5 h-[3px] w-full overflow-hidden rounded-full bg-white/25">
          <div
            className="h-full rounded-full bg-[#FF7F00] transition-[width] duration-150 ease-linear"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </article>
  );
}
