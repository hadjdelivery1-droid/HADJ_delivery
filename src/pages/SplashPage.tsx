import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { LottiePlayer } from '../components/ui/LottiePlayer';

interface SplashPageProps {
  isAfterLogin?: boolean;
  onComplete: () => void;
}

export function SplashPage({ isAfterLogin = false, onComplete }: SplashPageProps) {
  const [activeDot, setActiveDot] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      onComplete();
    }, isAfterLogin ? 1800 : 2800);
    return () => window.clearTimeout(timer);
  }, [isAfterLogin, onComplete]);

  useEffect(() => {
    if (isAfterLogin) return;
    const interval = window.setInterval(() => {
      setActiveDot((prev) => (prev + 1) % 3);
    }, 400);
    return () => window.clearInterval(interval);
  }, [isAfterLogin]);

  if (isAfterLogin) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-white">
        <LottiePlayer src="/lottie/loading.json" className="h-[150px] w-[150px]" />
      </div>
    );
  }

  return (
    <div
      dir="rtl"
      className="flex h-full w-full flex-col items-center justify-center bg-white px-6"
    >
      {/* SplashLogo */}
      <motion.div
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="flex h-[100px] w-[100px] items-center justify-center overflow-hidden rounded-[20px] bg-[#FF7F00] shadow-[0_10px_20px_rgba(255,127,0,0.5)]"
      >
        <img
          src="/images/H_logo.png"
          alt="HADJ DELIVERY"
          className="h-full w-full object-contain"
        />
      </motion.div>

      {/* SplashTitle */}
      <h1 className="mt-6 text-[32px] font-bold text-black">الحاج ديليفري</h1>

      {/* SplashTagline */}
      <p className="mt-2 text-[16px] text-[#757575]">الأفضل خدمة توصيل في قايس</p>

      {/* SplashLoader (3 dots matching splash_loader.dart) */}
      <div className="mt-10 flex items-center gap-3">
        {[0, 1, 2].map((i) => {
          const isActive = i === activeDot;
          return (
            <motion.span
              key={i}
              animate={{
                scale: isActive ? 1.35 : 1,
                backgroundColor: isActive ? '#FF7F00' : '#FFB366',
              }}
              transition={{ duration: 0.28, ease: 'easeInOut' }}
              className="h-[14px] w-[14px] rounded-full"
              style={{
                boxShadow: isActive ? '0 0 8px rgba(255,127,0,0.35)' : 'none',
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
