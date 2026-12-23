import { useState } from 'react';
import { motion } from 'framer-motion';
import { Drawer } from 'vaul';
import {
  ArrowDown,
  Check,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  MapPin,
  MoreVertical,
  Smartphone,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { useInstallStore } from '../../stores/installStore';
import { useToastStore } from '../../stores/toastStore';
import { platform } from '../../services/platform';

/** Authentic iOS Safari Share icon (square with upward arrow) */
function AppleShareIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M12 3v12" />
      <path d="m7 8 5-5 5 5" />
      <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
    </svg>
  );
}

/** Authentic iOS "Add to Home Screen" icon (rounded square with plus) */
function ApplePlusSquareIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="3" y="3" width="18" height="18" rx="4" />
      <path d="M12 8v8" />
      <path d="M8 12h8" />
    </svg>
  );
}

export function InstallAppPrompt() {
  const {
    env,
    deferredPrompt,
    isInstalled,
    sheetOpen,
    isInstalling,
    dismissSheet,
    triggerNativeInstall,
  } = useInstallStore();
  const showToast = useToastStore((s) => s.showToast);

  const [copiedLink, setCopiedLink] = useState(false);
  const [iosGuideExpanded, setIosGuideExpanded] = useState(true);

  if (isInstalled) return null;

  const isIos = env.platform === 'ios';
  const isInApp = env.isInAppBrowser;
  const canOneClickInstall = Boolean(deferredPrompt);

  const handleOneClickInstall = async () => {
    platform.haptics.medium();
    const outcome = await triggerNativeInstall();
    if (outcome === 'accepted') {
      showToast('تم تثبيت تطبيق الحاج ديليفري بنجاح!', {
        variant: 'success',
        subtitle: 'يمكنك الآن فتحه مباشرة من الشاشة الرئيسية',
      });
    } else if (outcome === 'dismissed') {
      showToast('يمكنك تثبيت التطبيق في أي وقت من القائمة', {
        variant: 'info',
      });
    }
  };

  const handleCopyUrl = async () => {
    platform.haptics.light();
    const ok = await platform.clipboard.copy(window.location.href);
    if (ok) {
      setCopiedLink(true);
      showToast('تم نسخ الرابط! افتحه في Safari أو Chrome للتثبيت', {
        variant: 'success',
      });
      window.setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  return (
    <Drawer.Root
      open={sheetOpen}
      onOpenChange={(open) => {
        if (!open) dismissSheet(true);
      }}
    >
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-[95] bg-black/55 backdrop-blur-[1px]" />
        <Drawer.Content className="fixed bottom-0 z-[100] flex max-h-[88dvh] flex-col rounded-t-[26px] bg-white shadow-[0_-8px_30px_rgba(0,0,0,0.18)] outline-none">
          <div dir="rtl" className="flex max-h-[88dvh] flex-col">
            {/* Drag handle */}
            <div className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-[#757575]/30" />

            <div className="scroll-touch pb-safe flex-1 overflow-y-auto px-5 pb-6 pt-4">
              {/* Top close + Hero App Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[18px] bg-[#FF7F00] shadow-[0_8px_18px_rgba(255,127,0,0.4)]">
                    <img
                      src="/images/H_logo.png"
                      alt="الحاج ديليفري"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div>
                    <Drawer.Title className="text-[20px] font-extrabold text-black">
                      حمّل تطبيق الحاج ديليفري
                    </Drawer.Title>
                    <Drawer.Description className="mt-0.5 text-[13px] text-[#757575]">
                      تصفح المتاجر واطلب بشكل أسرع من الشاشة الرئيسية
                    </Drawer.Description>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => dismissSheet(true)}
                  aria-label="إغلاق"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-100 text-[#757575] transition active:scale-95"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Quick Benefits Strip */}
              <div className="mt-4 grid grid-cols-3 gap-2">
                <BenefitPill icon={<Zap className="h-4 w-4 text-[#FF7F00]" />} label="فتح فوري" />
                <BenefitPill icon={<MapPin className="h-4 w-4 text-[#FF7F00]" />} label="GPS دقيق" />
                <BenefitPill icon={<Smartphone className="h-4 w-4 text-[#FF7F00]" />} label="حجم خفيف" />
              </div>

              {/* === CASE 1: In-App Browser (Instagram / Facebook / TikTok / Messenger) === */}
              {isInApp ? (
                <div className="mt-5 rounded-[18px] border border-[#FF7F00]/25 bg-[#FFF3E0] p-4">
                  <div className="flex items-center gap-2 text-[15px] font-bold text-black">
                    <ExternalLink className="h-5 w-5 text-[#FF7F00]" />
                    <span>افتح الرابط في {isIos ? 'Safari' : 'Chrome'} للتثبيت</span>
                  </div>
                  <p className="mt-2 text-[13px] leading-relaxed text-[#757575]">
                    المتصفح الداخلي لا يدعم تثبيت التطبيقات مباشرة. اضغط على{' '}
                    <strong className="text-black">⋯ / ⋮</strong> في الأعلى واختر{' '}
                    <strong className="text-black">
                      {isIos ? 'الفتح في Safari' : 'الفتح في المتصفح (Chrome)'}
                    </strong>{' '}
                    أو انسخ الرابط بالأسفل:
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleCopyUrl()}
                    className="mt-4 flex h-[50px] w-full items-center justify-center gap-2 rounded-[14px] bg-[#FF7F00] text-[15px] font-bold text-white shadow-[0_6px_14px_rgba(255,127,0,0.35)] transition active:scale-[0.98]"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="h-5 w-5" />
                        <span>تم نسخ الرابط!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-5 w-5" />
                        <span>نسخ الرابط للفتح في {isIos ? 'Safari' : 'Chrome'}</span>
                      </>
                    )}
                  </button>
                </div>
              ) : canOneClickInstall ? (
                /* === CASE 2: Android / Desktop Chromium — TRUE 1-CLICK INSTALL === */
                <div className="mt-5">
                  <button
                    type="button"
                    disabled={isInstalling}
                    onClick={() => void handleOneClickInstall()}
                    className="flex h-[56px] w-full items-center justify-center gap-2.5 rounded-[16px] text-[17px] font-extrabold text-white shadow-[0_8px_20px_rgba(255,127,0,0.4)] transition active:scale-[0.98] disabled:opacity-75"
                    style={{
                      background:
                        'linear-gradient(135deg, #FF7F00 0%, #FF9A2E 100%)',
                    }}
                  >
                    {isInstalling ? (
                      <Loader2 className="h-6 w-6 animate-spin" />
                    ) : (
                      <>
                        <Download className="h-5 w-5" />
                        <span>تثبيت التطبيق الآن (ضغطة واحدة)</span>
                      </>
                    )}
                  </button>
                  <p className="mt-2.5 text-center text-[12px] text-[#757575]">
                    مجاني بالكامل • لا يحتاج متجر Google Play حالياً
                  </p>
                </div>
              ) : isIos ? (
                /* === CASE 3: Apple iPhone / iPad — Best Guided Experience Apple Allows === */
                <div className="mt-5">
                  {env.browser === 'ios-other' && (
                    <div className="mb-3 rounded-[14px] border border-[#0084FF]/25 bg-[#0084FF]/[0.07] p-3 text-[13px] text-black">
                      لأسهل تثبيت على آيفون، يُفضّل استخدام{' '}
                      <strong>Safari</strong> أو الضغط على زر المشاركة في الشريط
                      العلوي.
                      <button
                        type="button"
                        onClick={() => void handleCopyUrl()}
                        className="mt-2 flex items-center gap-1.5 text-[13px] font-bold text-[#0084FF]"
                      >
                        {copiedLink ? (
                          <Check className="h-4 w-4" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                        <span>
                          {copiedLink ? 'تم نسخ الرابط!' : 'نسخ الرابط لفتحه في Safari'}
                        </span>
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      platform.haptics.light();
                      setIosGuideExpanded(true);
                    }}
                    className="flex h-[52px] w-full items-center justify-center gap-2 rounded-[15px] bg-[#FF7F00] text-[16px] font-bold text-white shadow-[0_6px_16px_rgba(255,127,0,0.35)] transition active:scale-[0.98]"
                  >
                    <Sparkles className="h-5 w-5" />
                    <span>تثبيت التطبيق على آيفون (خطوتان فقط)</span>
                  </button>

                  {iosGuideExpanded && (
                    <div className="mt-4 rounded-[18px] border border-[#FF7F00]/20 bg-[#FFF3E0]/70 p-4">
                      {/* Step 1 */}
                      <div className="flex items-center gap-3">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FF7F00] text-[13px] font-bold text-white">
                          1
                        </span>
                        <p className="flex-1 text-[14px] font-semibold text-black">
                          اضغط على زر{' '}
                          <span className="inline-flex items-center gap-1 rounded-[8px] bg-[#007AFF]/12 px-2 py-0.5 font-bold text-[#007AFF]">
                            <AppleShareIcon className="h-4 w-4" />
                            المشاركة
                          </span>{' '}
                          في أسفل شاشة Safari
                        </p>
                      </div>

                      {/* Step 2 */}
                      <div className="mt-3.5 flex items-center gap-3">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FF7F00] text-[13px] font-bold text-white">
                          2
                        </span>
                        <p className="flex-1 text-[14px] font-semibold text-black">
                          اختر{' '}
                          <span className="inline-flex items-center gap-1 rounded-[8px] bg-white px-2 py-0.5 font-bold text-black shadow-xs">
                            <ApplePlusSquareIcon className="h-4 w-4 text-[#FF7F00]" />
                            إضافة إلى الصفحة الرئيسية
                          </span>{' '}
                          ثم اضغط <strong className="text-[#FF7F00]">إضافة</strong>
                        </p>
                      </div>

                      {/* Bouncing indicator arrow pointing to Safari bottom Share icon */}
                      {env.browser === 'safari' && (
                        <div className="mt-4 flex flex-col items-center justify-center border-t border-[#FF7F00]/15 pt-3 text-center">
                          <span className="text-[12px] font-semibold text-[#FF7F00]">
                            زر المشاركة موجود بالأسفل مباشرة
                          </span>
                          <motion.div
                            animate={{ y: [0, 6, 0] }}
                            transition={{
                              repeat: Infinity,
                              duration: 1.2,
                              ease: 'easeInOut',
                            }}
                            className="mt-1 flex h-8 w-8 items-center justify-center rounded-full bg-[#FF7F00]/15 text-[#FF7F00]"
                          >
                            <ArrowDown className="h-5 w-5" />
                          </motion.div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                /* === CASE 4: Android / Desktop fallback when beforeinstallprompt hasn't fired === */
                <div className="mt-5 rounded-[18px] border border-[#FF7F00]/20 bg-[#FFF3E0]/70 p-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FF7F00] text-[13px] font-bold text-white">
                      1
                    </span>
                    <p className="flex-1 text-[14px] font-semibold text-black">
                      اضغط على قائمة المتصفح{' '}
                      <span className="inline-flex items-center rounded-[6px] bg-white px-1.5 py-0.5 align-middle shadow-xs">
                        <MoreVertical className="h-4 w-4 text-black" />
                      </span>{' '}
                      في الأعلى
                    </p>
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FF7F00] text-[13px] font-bold text-white">
                      2
                    </span>
                    <p className="flex-1 text-[14px] font-semibold text-black">
                      اختر <strong className="text-[#FF7F00]">تثبيت التطبيق</strong> أو{' '}
                      <strong className="text-[#FF7F00]">
                        إضافة إلى الشاشة الرئيسية
                      </strong>
                    </p>
                  </div>
                </div>
              )}

              {/* Dismiss button */}
              <button
                type="button"
                onClick={() => dismissSheet(true)}
                className="mt-4 w-full rounded-[12px] py-2.5 text-[14px] font-semibold text-[#757575] transition hover:bg-gray-100"
              >
                المتابعة في المتصفح لاحقاً
              </button>
            </div>
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

/** Compact 1-tap install bar shown on Home when opened in web browser (not installed yet) */
export function InstallMiniBanner() {
  const { env, deferredPrompt, isInstalled, isInstalling, openSheet, triggerNativeInstall } =
    useInstallStore();
  const showToast = useToastStore((s) => s.showToast);

  if (isInstalled) return null;

  const handleClick = async () => {
    platform.haptics.light();
    if (deferredPrompt) {
      const outcome = await triggerNativeInstall();
      if (outcome === 'accepted') {
        showToast('تم تثبيت تطبيق الحاج ديليفري بنجاح!', { variant: 'success' });
      }
      return;
    }
    openSheet();
  };

  return (
    <div dir="rtl" className="px-5 pt-3">
      <button
        type="button"
        disabled={isInstalling}
        onClick={() => void handleClick()}
        className="flex w-full items-center gap-3 rounded-[14px] border border-[#FF7F00]/25 bg-[#FFF3E0] px-3.5 py-2.5 text-right transition active:scale-[0.99]"
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-[#FF7F00]">
          <img
            src="/images/H_logo.png"
            alt=""
            className="h-full w-full object-contain"
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-bold text-black">
            حمّل تطبيق الحاج ديليفري
          </p>
          <p className="truncate text-[11px] text-[#757575]">
            {deferredPrompt
              ? 'تثبيت فوري بضغطة واحدة'
              : env.platform === 'ios'
                ? 'أضفه إلى الشاشة الرئيسية على آيفون'
                : 'احصل على تجربة أسرع كالتطبيق'}
          </p>
        </div>
        <span className="flex shrink-0 items-center gap-1 rounded-[10px] bg-[#FF7F00] px-3 py-1.5 text-[12px] font-bold text-white">
          {isInstalling ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <>
              <Download className="h-3.5 w-3.5" />
              <span>تثبيت</span>
            </>
          )}
        </span>
      </button>
    </div>
  );
}

function BenefitPill({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="flex items-center justify-center gap-1.5 rounded-[12px] bg-[#FFF3E0]/80 px-2 py-2 text-[12px] font-semibold text-black">
      {icon}
      <span>{label}</span>
    </div>
  );
}
