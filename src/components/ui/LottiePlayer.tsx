import { useEffect, useState } from 'react';
import Lottie from 'lottie-react';

const lottieCache = new Map<string, object>();
const pendingRequests = new Map<string, Promise<object | null>>();

function fetchLottie(src: string): Promise<object | null> {
  if (lottieCache.has(src)) {
    return Promise.resolve(lottieCache.get(src)!);
  }
  const existing = pendingRequests.get(src);
  if (existing) return existing;

  const promise = fetch(src)
    .then((res) => (res.ok ? res.json() : null))
    .then((data: object | null) => {
      if (data) lottieCache.set(src, data);
      pendingRequests.delete(src);
      return data;
    })
    .catch(() => {
      pendingRequests.delete(src);
      return null;
    });

  pendingRequests.set(src, promise);
  return promise;
}

interface LottiePlayerProps {
  src: string;
  loop?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export function LottiePlayer({
  src,
  loop = true,
  className,
  style,
}: LottiePlayerProps) {
  const [animationData, setAnimationData] = useState<object | null>(
    () => lottieCache.get(src) ?? null,
  );

  useEffect(() => {
    let active = true;
    const cached = lottieCache.get(src);
    if (cached) {
      setAnimationData(cached);
      return;
    }
    void fetchLottie(src).then((data) => {
      if (active && data) setAnimationData(data);
    });
    return () => {
      active = false;
    };
  }, [src]);

  if (!animationData) {
    return <div className={className} style={style} />;
  }

  return (
    <Lottie
      animationData={animationData}
      loop={loop}
      autoplay
      className={className}
      style={style}
    />
  );
}
