import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Gauge,
  Loader2,
  MapPin,
  MapPinOff,
  RefreshCw,
  Settings,
  ShieldAlert,
  Store,
  Truck,
} from 'lucide-react';
import { Drawer } from 'vaul';
import { useLocationStore } from '../../stores/locationStore';
import { platform } from '../../services/platform';
import { detectDeviceEnvironment } from '../../utils/device';
import { LottiePlayer } from '../ui/LottiePlayer';

interface LocationGateProps {
  children: React.ReactNode;
}

export function LocationGate({ children }: LocationGateProps) {
  const {
    locationConfirmed,
    isLoading,
    status,
    requestLocation,
    useDefaultLocation,
  } = useLocationStore();
  const [actionSheetOpen, setActionSheetOpen] = useState(false);
  const [waitingResume, setWaitingResume] = useState(false);

  // Auto-retry when returning from browser settings (web replacement for WidgetsBindingObserver)
  useEffect(() => {
    if (!waitingResume) return;
    return platform.onAppResume(() => {
      setWaitingResume(false);
      void handleRequest();
    });
  }, [waitingResume]);

  const handleRequest = async () => {
    const ok = await requestLocation();
    if (!ok) {
      setActionSheetOpen(true);
    }
  };

  if (locationConfirmed) {
    return <>{children}</>;
  }

  const features = [
    { icon: Truck, text: 'حساب سعر التوصيل بدقة' },
    { icon: Store, text: 'عرض المتاجر القريبة' },
    { icon: Gauge, text: 'توصيل أسرع' },
  ];

  const getActionMeta = () => {
    switch (status) {
      case 'denied':
        return {
          title: 'إذن الموقع مطلوب',
          message: 'نحتاج إذنك للوصول إلى موقعك لحساب سعر التوصيل بدقة',
          buttonText: 'السماح بالموقع',
          icon: ShieldAlert,
          color: '#FF7F00',
          onAction: () => {
            setActionSheetOpen(false);
            void handleRequest();
          },
        };
      case 'deniedForever': {
        const isIos = detectDeviceEnvironment().platform === 'ios';
        return {
          title: 'تفعيل إذن الموقع',
          message: isIos
            ? 'على آيفون: افتح الإعدادات ← الخصوصية والأمن ← خدمات الموقع ← مواقع Safari ← اختر "أثناء استخدام التطبيق" ثم عد وحاول مجدداً'
            : 'يرجى تفعيل إذن الموقع من أيقونة القفل/الإعدادات بجانب رابط الموقع في المتصفح ثم إعادة المحاولة',
          buttonText: 'إعادة المحاولة',
          icon: Settings,
          color: '#2196F3',
          onAction: () => {
            setWaitingResume(true);
            setActionSheetOpen(false);
            void handleRequest();
          },
        };
      }
      case 'insecureContext':
        return {
          title: 'الاتصال غير آمن (HTTPS)',
          message:
            'يتطلب GPS رابطاً آمناً (HTTPS) للعمل على الهاتف. يمكنك المتابعة بالموقع الافتراضي لمدينة قايس',
          buttonText: 'متابعة بالموقع الافتراضي',
          icon: MapPinOff,
          color: '#FF9800',
          onAction: () => {
            setActionSheetOpen(false);
            useDefaultLocation();
          },
        };
      case 'unsupported':
        return {
          title: 'المتصفح لا يدعم الموقع',
          message: 'يمكنك المتابعة بالموقع الافتراضي لمدينة قايس، خنشلة',
          buttonText: 'متابعة بالموقع الافتراضي',
          icon: MapPinOff,
          color: '#FF9800',
          onAction: () => {
            setActionSheetOpen(false);
            useDefaultLocation();
          },
        };
      default:
        return {
          title: 'تعذر تحديد الموقع',
          message: 'يرجى التأكد من اتصالك بالإنترنت وتفعيل GPS ثم المحاولة مرة أخرى',
          buttonText: 'إعادة المحاولة',
          icon: RefreshCw,
          color: '#E53935',
          onAction: () => {
            setActionSheetOpen(false);
            void handleRequest();
          },
        };
    }
  };

  const actionMeta = getActionMeta();
  const ActionIcon = actionMeta.icon;

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 mx-auto flex max-w-[480px] items-center justify-center bg-black/60 px-5 py-6"
    >
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0, scale: 0.88 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 280, damping: 22 }}
          className="w-full max-w-[360px] overflow-hidden rounded-[24px] bg-white shadow-[0_8px_25px_2px_rgba(255,127,0,0.25)]"
        >
          {/* Header with pulsing Lottie */}
          <div
            className="flex w-full items-center justify-center py-7"
            style={{
              background:
                'linear-gradient(180deg, rgba(255,127,0,0.12) 0%, rgba(255,127,0,0.04) 100%)',
            }}
          >
            <div className="hd-pulse-slow flex h-[110px] w-[110px] items-center justify-center rounded-full bg-white shadow-[0_0_15px_3px_rgba(255,127,0,0.15)]">
              <LottiePlayer
                src="/lottie/Location.json"
                className="h-[90px] w-[90px]"
              />
            </div>
          </div>

          {/* Content */}
          <div className="flex flex-col items-center px-5 pb-5 pt-4 text-center">
            <h1 className="text-[24px] font-bold text-black">تفعيل الموقع</h1>
            <p className="mt-2.5 text-[14px] leading-[1.5] text-[#757575]">
              نحتاج موقعك لحساب سعر التوصيل
              <br />
              وتقديم أفضل تجربة لك
            </p>

            {/* Features list */}
            <div className="mt-5 flex w-full flex-col gap-2.5">
              {features.map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-[#FF7F00]/10">
                    <Icon className="h-5 w-5 text-[#FF7F00]" />
                  </div>
                  <span className="text-[14px] font-medium text-black">
                    {text}
                  </span>
                </div>
              ))}
            </div>

            {/* Activate button */}
            <button
              type="button"
              onClick={handleRequest}
              disabled={isLoading}
              className="mt-5 flex h-[52px] w-full items-center justify-center gap-2 rounded-[14px] bg-[#FF7F00] text-[16px] font-bold text-white transition active:scale-[0.98] disabled:opacity-70"
            >
              {isLoading ? (
                <Loader2 className="h-[22px] w-[22px] animate-spin text-white" />
              ) : (
                <>
                  <MapPin className="h-5 w-5" />
                  <span>تفعيل الموقع</span>
                </>
              )}
            </button>

            {/* Graceful PWA fallback (prevents browser/App Store lockouts) */}
            <button
              type="button"
              onClick={useDefaultLocation}
              className="mt-2.5 py-1.5 text-[13px] font-medium text-[#757575] transition hover:text-[#FF7F00]"
            >
              متابعة بالموقع الافتراضي (قايس)
            </button>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Action Bottom Sheet matching _ActionBottomSheet */}
      <Drawer.Root open={actionSheetOpen} onOpenChange={setActionSheetOpen}>
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-[60] bg-black/50" />
          <Drawer.Content className="fixed bottom-0 z-[70] mx-auto max-w-[480px] outline-none">
            <div
              dir="rtl"
              className="m-4 rounded-[20px] bg-white p-5 text-center shadow-xl"
            >
              <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-gray-300" />
              <div
                className="mx-auto flex h-16 w-16 items-center justify-center rounded-full"
                style={{ backgroundColor: `${actionMeta.color}1A` }}
              >
                <ActionIcon
                  className="h-8 w-8"
                  style={{ color: actionMeta.color }}
                />
              </div>
              <Drawer.Title className="mt-4 text-[18px] font-bold text-black">
                {actionMeta.title}
              </Drawer.Title>
              <Drawer.Description className="mt-2 text-[14px] leading-[1.5] text-[#757575]">
                {actionMeta.message}
              </Drawer.Description>
              <button
                type="button"
                onClick={actionMeta.onAction}
                className="mt-5 h-[50px] w-full rounded-[12px] text-[16px] font-bold text-white transition active:scale-[0.98]"
                style={{ backgroundColor: actionMeta.color }}
              >
                {actionMeta.buttonText}
              </button>
              <button
                type="button"
                onClick={() => {
                  setActionSheetOpen(false);
                  useDefaultLocation();
                }}
                className="mt-2 h-[44px] w-full rounded-[12px] text-[14px] font-semibold text-[#757575] transition hover:bg-gray-100"
              >
                استخدام الموقع الافتراضي (قايس)
              </button>
            </div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    </div>
  );
}
