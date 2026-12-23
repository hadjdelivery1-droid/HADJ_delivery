import { useCallback, useEffect, useState } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import { ArrowLeft, Check } from 'lucide-react';
import type { OnboardingSlide } from '../types/models';
import { LottiePlayer } from '../components/ui/LottiePlayer';

const ONBOARDING_SLIDES: OnboardingSlide[] = [
  {
    title: 'مرحبا بك',
    description: 'افضل خدمة توصيل في قايس حاج ديلفري',
    image: '/images/H2.png',
  },
  {
    title: 'اربح الوقت',
    description: 'من خلال خدمتنا السريعة والموثوقة.',
    lottie: '/lottie/Clock_loop.json',
  },
  {
    title: 'نوفر افضل العروض',
    description: 'استفد من خصوماتنا الحصرية ',
    lottie: '/lottie/Offer.json',
  },
  {
    title: 'خدمة احترافية',
    description: 'من فريقنا المدرب لتلبية احتياجاتك.',
    lottie: '/lottie/Deliveryguy.json',
  },
  {
    title: 'ابدأ الآن',
    description: 'انضم إلينا وابدأ رحلتك اليوم.',
    image: '/images/H2.png',
  },
];

interface OnboardingPageProps {
  onComplete: () => void;
}

export function OnboardingPage({ onComplete }: OnboardingPageProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    direction: 'rtl',
    loop: false,
  });
  const [currentPage, setCurrentPage] = useState(0);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setCurrentPage(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    emblaApi.on('select', onSelect);
    onSelect();
    return () => {
      emblaApi.off('select', onSelect);
    };
  }, [emblaApi, onSelect]);

  const isLast = currentPage === ONBOARDING_SLIDES.length - 1;

  const handleNext = () => {
    if (isLast) {
      onComplete();
    } else {
      emblaApi?.scrollNext();
    }
  };

  return (
    <div
      dir="rtl"
      className="pt-safe pb-safe flex h-full w-full flex-col bg-white"
    >
      {/* Swipeable Slides */}
      <div ref={emblaRef} className="flex-1 overflow-hidden">
        <div className="flex h-full">
          {ONBOARDING_SLIDES.map((slide, index) => (
            <div
              key={index}
              className="flex h-full min-w-0 flex-[0_0_100%] flex-col items-center justify-center p-10 text-center"
            >
              <div className="flex h-[260px] w-[260px] items-center justify-center overflow-hidden rounded-[10px]">
                {slide.image ? (
                  <img
                    src={slide.image}
                    alt={slide.title}
                    className="h-full w-full object-contain"
                  />
                ) : slide.lottie ? (
                  <LottiePlayer src={slide.lottie} className="h-full w-full" />
                ) : null}
              </div>

              <h2 className="mt-14 text-[32px] font-bold text-black">
                {slide.title}
              </h2>
              <p className="mt-5 text-[18px] leading-[1.5] text-[#757575]">
                {slide.description}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* OnboardingDots */}
      <div className="flex items-center justify-center gap-2">
        {ONBOARDING_SLIDES.map((_, index) => {
          const active = index === currentPage;
          return (
            <button
              key={index}
              type="button"
              aria-label={`Slide ${index + 1}`}
              onClick={() => emblaApi?.scrollTo(index)}
              className="h-2 rounded-[4px] transition-all duration-300"
              style={{
                width: active ? 32 : 8,
                backgroundColor: active ? '#FF7F00' : 'rgba(117,117,117,0.3)',
              }}
            />
          );
        })}
      </div>

      {/* OnboardingButtons */}
      <div className="mt-10 flex items-center justify-between p-6">
        <button
          type="button"
          onClick={onComplete}
          className="px-3 py-2 text-[16px] font-semibold text-[#757575] transition hover:text-black"
        >
          تخطي
        </button>

        <button
          type="button"
          onClick={handleNext}
          className="flex items-center gap-2 rounded-[30px] bg-[#FF7F00] px-6 py-2.5 text-[16px] font-medium text-black shadow-sm transition active:scale-[0.97]"
        >
          <span>{isLast ? 'ابدأ الآن' : 'التالي'}</span>
          {isLast ? (
            <Check className="h-5 w-5 text-black" />
          ) : (
            <ArrowLeft className="h-5 w-5 text-black" />
          )}
        </button>
      </div>
    </div>
  );
}
