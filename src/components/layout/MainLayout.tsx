import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft,
  Clapperboard,
  Download,
  Globe,
  HelpCircle,
  History,
  Home,
  Info,
  ListChecks,
  LogOut,
  MessageCircleQuestion,
  Shield,
  ShoppingBasket,
  User,
  Bell,
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { useCartStore } from '../../stores/cartStore';
import { useOrdersStore } from '../../stores/ordersStore';
import { useToastStore } from '../../stores/toastStore';
import { useInstallStore } from '../../stores/installStore';
import { LottiePlayer } from '../ui/LottiePlayer';

export type MainTab = 0 | 1 | 2 | 3; // 0: Orders, 1: Home, 2: Cart, 3: Videos (Reels)

interface MainLayoutProps {
  currentIndex: MainTab;
  onChangeTab: (index: MainTab) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

export function MainLayout({
  currentIndex,
  onChangeTab,
  onLogout,
  children,
}: MainLayoutProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const client = useAuthStore((s) => s.client);
  const logout = useAuthStore((s) => s.logout);
  const clearOrders = useOrdersStore((s) => s.clearOrders);
  const cartCount = useCartStore((s) => s.getTotalItemsCount());
  const showToast = useToastStore((s) => s.showToast);
  const { isInstalled, deferredPrompt, openSheet, triggerNativeInstall } =
    useInstallStore();

  const handleInstallFromDrawer = async () => {
    setSettingsOpen(false);
    if (deferredPrompt) {
      const res = await triggerNativeInstall();
      if (res === 'accepted') {
        showToast('تم تثبيت تطبيق الحاج ديليفري بنجاح!', { variant: 'success' });
      }
      return;
    }
    openSheet();
  };

  const handleLogout = () => {
    setProfileOpen(false);
    setLoggingOut(true);
    void logout();
    clearOrders();
    window.setTimeout(() => {
      setLoggingOut(false);
      onLogout();
    }, 1600);
  };

  const isReelsMode = currentIndex === 3;

  // Visual left-to-right order matching mockup (natural Arabic RTL right-to-left: الرئيسية → فيديوهات → طلبات → سلة)
  const navItems: Array<{
    index: MainTab;
    title: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { index: 2, title: 'سلة', icon: ShoppingBasket },
    { index: 0, title: 'طلبات', icon: ListChecks },
    { index: 3, title: 'فيديوهات', icon: Clapperboard },
    { index: 1, title: 'الرئيسية', icon: Home },
  ];

  const settingsItems = [
    { icon: Globe, title: 'اللغة', subtitle: 'العربية' },
    { icon: Bell, title: 'الإشعارات', subtitle: 'مفعل' },
    { icon: Shield, title: 'الخصوصية', subtitle: 'إدارة البيانات' },
    { icon: MessageCircleQuestion, title: 'المساعدة والدعم', subtitle: 'الأسئلة الشائعة' },
    { icon: Info, title: 'عن التطبيق', subtitle: 'الإصدار 1.0.0' },
  ];

  return (
    <div
      className={`relative flex h-full w-full flex-col ${isReelsMode ? 'bg-[#0D0B09]' : 'bg-white'}`}
    >
      {/* CustomAppBar — hidden on Videos tab for full-bleed immersive Reels experience */}
      {!isReelsMode && (
        <header
          dir="ltr"
          className="pt-safe z-20 flex h-[56px] shrink-0 items-center justify-between bg-white px-2"
          style={{ minHeight: 'calc(56px + var(--safe-top))' }}
        >
          {/* AppbarLeading (settings SVG → SittingDrawer) */}
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="الإعدادات"
            className="m-[10px] flex h-[37px] w-[37px] items-center justify-center rounded-[10px] bg-white transition active:scale-95"
          >
            <span
              className="block h-[25px] w-[25px] bg-[#FF7F00]"
              style={{
                WebkitMaskImage: 'url(/icons-svg/settings-svgrepo-com.svg)',
                WebkitMaskRepeat: 'no-repeat',
                WebkitMaskPosition: 'center',
                WebkitMaskSize: 'contain',
                maskImage: 'url(/icons-svg/settings-svgrepo-com.svg)',
                maskRepeat: 'no-repeat',
                maskPosition: 'center',
                maskSize: 'contain',
              }}
            />
          </button>

          {/* Title */}
          <h1 className="text-[20px] font-bold text-[#FF7F00]">الحاج ديليفري</h1>

          {/* AppbarActions (user SVG → ProfileDrawer) */}
          <button
            type="button"
            onClick={() => setProfileOpen(true)}
            aria-label="الملف الشخصي"
            className="m-[10px] flex h-[37px] w-[37px] items-center justify-center rounded-[10px] bg-white transition active:scale-95"
          >
            <span
              className="block h-[25px] w-[25px] bg-[#FF7F00]"
              style={{
                WebkitMaskImage: 'url(/icons-svg/user-svgrepo-com.svg)',
                WebkitMaskRepeat: 'no-repeat',
                WebkitMaskPosition: 'center',
                WebkitMaskSize: 'contain',
                maskImage: 'url(/icons-svg/user-svgrepo-com.svg)',
                maskRepeat: 'no-repeat',
                maskPosition: 'center',
                maskSize: 'contain',
              }}
            />
          </button>
        </header>
      )}

      {/* Main Content */}
      <main className="relative flex-1 overflow-hidden">{children}</main>

      {/* Bottom Navigation Bar — crisp white on app pages, dark translucent on Videos tab */}
      <nav
        dir="ltr"
        className={`pb-safe z-20 shrink-0 transition-colors duration-200 ${
          isReelsMode
            ? 'border-t border-white/10 bg-[#141210]/95 backdrop-blur-md'
            : 'bg-white shadow-[0_-2px_10px_rgba(0,0,0,0.1)]'
        }`}
      >
        {isReelsMode ? (
          <div className="grid grid-cols-4">
            {navItems.map(({ index, title, icon: Icon }) => {
              const isSelected = currentIndex === index;
              const showCartBadge = index === 2 && cartCount > 0;

              return (
                <button
                  key={index}
                  type="button"
                  onClick={() => onChangeTab(index)}
                  className="relative flex flex-col items-center justify-center gap-1 py-2.5 transition focus-visible:outline-2 focus-visible:outline-[#FF7F00]"
                  style={{
                    color: isSelected ? '#FF7F00' : 'rgba(255,255,255,0.68)',
                    background: isSelected
                      ? 'linear-gradient(180deg, rgba(255,127,0,0.22) 0%, rgba(255,127,0,0.03) 100%)'
                      : 'transparent',
                  }}
                >
                  {isSelected && (
                    <span className="absolute inset-x-0 top-0 h-[2.5px] bg-[#FF7F00]" />
                  )}
                  <div className="relative">
                    <Icon className="h-[22px] w-[22px]" />
                    {showCartBadge && (
                      <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                        {cartCount}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-bold">{title}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center justify-around px-2 py-2">
            {navItems.map(({ index, title, icon: Icon }) => {
              const isSelected = currentIndex === index;
              const color = isSelected ? '#FF7F00' : '#9E9E9E';
              const showCartBadge = index === 2 && cartCount > 0 && !isSelected;

              return (
                <motion.button
                  key={index}
                  type="button"
                  layout
                  onClick={() => onChangeTab(index)}
                  animate={{
                    width: isSelected ? 106 : 48,
                    backgroundColor: isSelected
                      ? 'rgba(255, 127, 0, 0.1)'
                      : 'rgba(255, 127, 0, 0)',
                  }}
                  transition={{ duration: 0.25, ease: 'easeInOut' }}
                  className="relative flex h-[38px] items-center justify-center gap-1.5 overflow-hidden rounded-full px-1.5 focus-visible:outline-2 focus-visible:outline-[#FF7F00]"
                  style={{ color }}
                >
                  <div className="relative shrink-0">
                    <Icon className="h-[22px] w-[22px]" />
                    {showCartBadge && (
                      <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                        {cartCount}
                      </span>
                    )}
                  </div>
                  {isSelected && (
                    <motion.span
                      initial={{ opacity: 0, width: 0 }}
                      animate={{ opacity: 1, width: 'auto' }}
                      exit={{ opacity: 0, width: 0 }}
                      transition={{ duration: 0.2 }}
                      className="whitespace-nowrap text-[13px] font-bold"
                    >
                      {title}
                    </motion.span>
                  )}
                </motion.button>
              );
            })}
          </div>
        )}
      </nav>

      {/* SittingDrawer (slides in from LEFT) */}
      <AnimatePresence>
        {settingsOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSettingsOpen(false)}
              className="fixed inset-0 z-40 mx-auto max-w-[480px] bg-black/45"
            />
            <motion.aside
              dir="rtl"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="fixed bottom-0 left-0 top-0 z-50 flex w-[285px] max-w-[82vw] flex-col bg-white shadow-2xl"
              style={{ left: 'max(0px, calc(50% - 240px))' }}
            >
              <div className="pt-safe flex h-[150px] shrink-0 items-center justify-center bg-[#FF9800]">
                <h2 className="text-[24px] font-bold text-white">الإعدادات</h2>
              </div>
              <div className="mt-5 flex-1 overflow-y-auto">
                {!isInstalled && (
                  <button
                    type="button"
                    onClick={() => void handleInstallFromDrawer()}
                    className="mx-3 mb-3 flex w-[calc(100%-24px)] items-center gap-3 rounded-[14px] border border-[#FF7F00]/30 bg-[#FFF3E0] px-3.5 py-3 text-right transition active:scale-[0.98]"
                  >
                    <Download className="h-5 w-5 shrink-0 text-[#FF7F00]" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px] font-bold text-[#FF7F00]">
                        تثبيت التطبيق
                      </p>
                      <p className="text-[12px] text-[#757575]">
                        أضف الحاج ديليفري إلى شاشتك الرئيسية
                      </p>
                    </div>
                  </button>
                )}
                {settingsItems.map(({ icon: Icon, title, subtitle }) => (
                  <button
                    key={title}
                    type="button"
                    onClick={() =>
                      showToast(`${title}: ${subtitle}`, { variant: 'info' })
                    }
                    className="flex w-full items-center gap-4 px-4 py-3.5 text-right transition hover:bg-gray-50 active:bg-gray-100"
                  >
                    <Icon className="h-5 w-5 shrink-0 text-[#FF7F00]" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[16px] font-semibold text-black">
                        {title}
                      </p>
                      <p className="text-[14px] text-[#757575]">{subtitle}</p>
                    </div>
                    <ChevronLeft className="h-5 w-5 text-gray-400" />
                  </button>
                ))}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* ProfileDrawer (slides in from RIGHT) */}
      <AnimatePresence>
        {profileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setProfileOpen(false)}
              className="fixed inset-0 z-40 mx-auto max-w-[480px] bg-black/45"
            />
            <motion.aside
              dir="rtl"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="fixed bottom-0 top-0 z-50 flex w-[285px] max-w-[82vw] flex-col bg-white shadow-2xl"
              style={{ right: 'max(0px, calc(50% - 240px))' }}
            >
              <div className="pt-safe mt-12 flex flex-col items-center px-4 text-center">
                <img
                  src="/icons-svg/user-svgrepo-com.svg"
                  alt="User"
                  className="h-20 w-20"
                />
                <p className="mt-2 text-[20px] font-bold text-black">
                  {client?.name ?? 'أمين'}
                </p>

                {/* HD Coins Balance Pill */}
                <div
                  className="mt-3 flex items-center gap-2 rounded-[20px] border border-[#FF7F00]/30 px-4 py-2"
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(255,127,0,0.1), rgba(255,127,0,0.2))',
                  }}
                >
                  <div className="h-[28px] w-[30px] overflow-hidden rounded-full border-[1.5px] border-[#FF7F00]/50">
                    <img
                      src="/images/H2.png"
                      alt="HD Coin"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <span className="text-[18px] font-bold text-[#FF7F00]">
                    {client?.hdCoins ?? 0}
                  </span>
                  <span className="text-[17px] font-semibold text-[#FF7F00]">
                    HD Coins
                  </span>
                </div>
              </div>

              <div className="mt-8 flex-1 overflow-y-auto">
                <button
                  type="button"
                  onClick={() =>
                    showToast('الملف الشخصي قيد التطوير', { variant: 'info' })
                  }
                  className="flex w-full items-center gap-4 px-5 py-3.5 text-right transition hover:bg-gray-50"
                >
                  <User className="h-5 w-5 text-[#FF9800]" />
                  <span className="text-[16px] text-black">الملف الشخصي</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onChangeTab(0);
                  }}
                  className="flex w-full items-center gap-4 px-5 py-3.5 text-right transition hover:bg-gray-50"
                >
                  <History className="h-5 w-5 text-[#FF9800]" />
                  <span className="text-[16px] text-black">السجل</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    showToast('الدعم والمساعدة قيد التطوير', { variant: 'info' })
                  }
                  className="flex w-full items-center gap-4 px-5 py-3.5 text-right transition hover:bg-gray-50"
                >
                  <HelpCircle className="h-5 w-5 text-[#FF9800]" />
                  <span className="text-[16px] text-black">المساعدة</span>
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-4 px-5 py-3.5 text-right transition hover:bg-red-50"
                >
                  <LogOut className="h-5 w-5 text-[#FF9800]" />
                  <span className="text-[16px] text-black">تسجيل الخروج</span>
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Logout Loading Overlay */}
      <AnimatePresence>
        {loggingOut && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40"
          >
            <LottiePlayer src="/lottie/loading.json" className="h-[160px] w-[160px]" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
