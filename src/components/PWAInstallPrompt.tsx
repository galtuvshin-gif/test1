import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowDown,
  ArrowUpRight,
  Check,
  Chrome,
  Compass,
  Copy,
  Download,
  ExternalLink,
  MoreVertical,
  PlusSquare,
  Share,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

const OPEN_GUIDE_EVENT = 'dmp:pwa-open-guide';
const SHOW_TOAST_EVENT = 'dmp:pwa-show-toast';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'pill' | 'banner';
  onBeforeOpen?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'compact',
  onBeforeOpen,
}) => {
  const {
    isInstallable,
    isInstalled,
    isAndroid,
    isInAppBrowser,
    isInIframe,
    chromeIntentUrl,
    install,
    copyAppLink,
  } = usePWAInstall();

  if (isInstalled) {
    return null;
  }

  const handleClick = () => {
    // 1. Direct OS install prompt on Android Chrome / Edge / Samsung / Desktop Chrome
    if (isInstallable) {
      void install().then((outcome) => {
        if (outcome === 'accepted') {
          window.dispatchEvent(
            new CustomEvent(SHOW_TOAST_EVENT, {
              detail: 'ДТҮ Хөрөнгө утасны үндсэн дэлгэц дээр апп болгон нэмэгдэж байна.',
            })
          );
        } else if (outcome === 'unavailable') {
          onBeforeOpen?.();
          window.dispatchEvent(new CustomEvent(OPEN_GUIDE_EVENT));
        }
      });
      return;
    }

    // 2. Android in-app browser (Messenger, Facebook, Telegram, Instagram, WebView):
    //    Immediately jump into Google Chrome via Android Intent URL + keep backup sheet ready
    if (isAndroid && isInAppBrowser && chromeIntentUrl && !isInIframe) {
      onBeforeOpen?.();
      window.dispatchEvent(new CustomEvent(OPEN_GUIDE_EVENT));
      window.location.assign(chromeIntentUrl);
      return;
    }

    // 3. iOS (Safari / Chrome iOS / In-App Browser), iframe, or Android fallback:
    //    Close any open drawer first so Safari/Chrome toolbar is unobstructed, then open spotlight/action sheet
    if (isInAppBrowser) {
      void copyAppLink();
    }
    onBeforeOpen?.();
    window.dispatchEvent(new CustomEvent(OPEN_GUIDE_EVENT));
  };

  if (variant === 'banner') {
    return (
      <button
        type="button"
        onClick={handleClick}
        className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#0B1736] dark:text-slate-100 bg-white/95 dark:bg-slate-800/90 hover:bg-white dark:hover:bg-slate-800 border border-slate-200/90 dark:border-slate-700 rounded-2xl shadow-xs active:scale-[0.98] transition-all cursor-pointer"
        title="Утсандаа апп болгон шууд суулгах"
      >
        {isInstallable ? (
          <Download className="w-4 h-4 text-[#C2410C] dark:text-orange-400 shrink-0" />
        ) : (
          <Smartphone className="w-4 h-4 text-[#C2410C] dark:text-orange-400 shrink-0" />
        )}
        <span>{isInstallable ? 'Утасны апп шууд суулгах' : 'Утсанд апп болгох'}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="min-h-[44px] min-w-[44px] sm:min-w-0 inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-semibold text-[#0B1736] dark:text-slate-100 bg-white/90 dark:bg-slate-800/90 hover:bg-white dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-xl shadow-xs active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer"
      title={
        isInstallable
          ? 'Утсандаа апп болгон шууд суулгах'
          : 'Утасны дэлгэц дээр апп болгон суулгах'
      }
      aria-label="Утасны апп суулгах"
    >
      {isInstallable ? (
        <Download className="w-4 h-4 text-[#C2410C] dark:text-orange-400 shrink-0" />
      ) : (
        <Smartphone className="w-4 h-4 text-[#C2410C] dark:text-orange-400 shrink-0" />
      )}
      <span className="hidden md:inline">
        {isInstallable ? 'Апп суулгах' : 'Утасны апп'}
      </span>
    </button>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const {
    isInstallable,
    isInstalled,
    isIOS,
    isIPad,
    isAndroid,
    isInAppBrowser,
    isSafariOnIOS,
    isChromeOnAndroid,
    isInIframe,
    canNativeShare,
    chromeIntentUrl,
    safariBridgeUrl,
    install,
    copyAppLink,
    triggerNativeShare,
  } = usePWAInstall();

  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    const onOpenGuide = () => {
      setCopied(false);
      setShowGuide(true);
    };
    const onShowToast = (ev: Event) => {
      const detail = (ev as CustomEvent<string>).detail;
      if (detail) {
        setToastMsg(detail);
      }
    };

    window.addEventListener(OPEN_GUIDE_EVENT, onOpenGuide);
    window.addEventListener(SHOW_TOAST_EVENT, onShowToast);
    return () => {
      window.removeEventListener(OPEN_GUIDE_EVENT, onOpenGuide);
      window.removeEventListener(SHOW_TOAST_EVENT, onShowToast);
    };
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 4500);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  useEffect(() => {
    if (isInstalled && showGuide) {
      setShowGuide(false);
    }
  }, [isInstalled, showGuide]);

  const handleCopy = async () => {
    const ok = await copyAppLink();
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    }
  };

  const handleDirectInstallFromSheet = async () => {
    const outcome = await install();
    if (outcome === 'accepted') {
      setShowGuide(false);
      setToastMsg('ДТҮ Хөрөнгө утасны үндсэн дэлгэц дээр апп болгон нэмэгдэж байна.');
    }
  };

  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';
  const showBottomSafariPointer = showGuide && isIOS && isSafariOnIOS && !isIPad && !isInAppBrowser && !isInIframe;
  const showTopRightPointer =
    showGuide &&
    !isInIframe &&
    ((isIOS && (!isSafariOnIOS || isIPad) && !isInAppBrowser) ||
      (isAndroid && !isInAppBrowser && !isInstallable));

  return (
    <>
      {!isOnline && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[78px] lg:bottom-4 left-3 sm:left-4 z-50 inline-flex items-center gap-2 rounded-2xl bg-amber-600 text-white px-3.5 py-2 text-xs font-semibold shadow-xl print:hidden"
        >
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>Офлайн горим — Хадгалсан өгөгдлөөр ажиллаж байна</span>
        </div>
      )}

      {toastMsg &&
        createPortal(
          <div
            role="status"
            aria-live="polite"
            className="fixed top-4 right-4 z-[95] inline-flex items-center gap-2 rounded-2xl bg-emerald-600 text-white px-4 py-2.5 text-xs font-semibold shadow-xl print:hidden"
          >
            <Check className="w-4 h-4 shrink-0" />
            <span>{toastMsg}</span>
          </div>,
          document.body
        )}

      {showGuide &&
        createPortal(
          <div
            className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-slate-950/65 dark:bg-black/80 backdrop-blur-xs p-0 sm:p-4 print:hidden"
            onClick={() => setShowGuide(false)}
          >
            {/* Top-right floating visual pointer for Android Chrome ⋮ or iOS Chrome / iPad Share */}
            {showTopRightPointer && (
              <div className="fixed top-3 right-3 sm:right-6 z-[92] flex items-center gap-2 px-3 py-1.5 rounded-xl bg-orange-600 text-white text-[11px] font-bold shadow-xl pointer-events-none animate-bounce">
                <span>
                  {isAndroid
                    ? 'Энэ ⋮ цэс -> Апп суулгах'
                    : 'Энэ Share дүрс -> Add to Home Screen'}
                </span>
                <ArrowUpRight className="w-4 h-4 shrink-0" />
              </div>
            )}

            <div
              className={`w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden pb-[max(0.75rem,env(safe-area-inset-bottom))] ${
                showBottomSafariPointer ? 'mb-14 sm:mb-0' : ''
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Mobile Sheet Drag Handle */}
              <div className="sm:hidden pt-3 pb-1 flex justify-center">
                <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
              </div>

              <div className="px-5 sm:px-6 pt-3 sm:pt-5 pb-4 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src="/pwa-192x192.png"
                    alt="ДТҮ Хөрөнгө"
                    className="w-11 h-11 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs shrink-0"
                  />
                  <div>
                    <h3 className="text-sm font-extrabold text-[#0B1736] dark:text-slate-100">
                      Утсанд апп болгон суулгах
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {isIOS
                        ? 'iPhone / iPad · Үндсэн дэлгэцэд нэмэх'
                        : isAndroid
                        ? 'Android · Шууд апп суулгах'
                        : 'ДТҮ Хөрөнгө · PWA бие даасан горим'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-xl cursor-pointer"
                  aria-label="Хаах"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 sm:p-6 space-y-4 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                {/* Embedded iframe notice + direct new tab launcher */}
                {isInIframe && (
                  <div className="rounded-2xl bg-indigo-50/90 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 p-4 space-y-3">
                    <p className="font-bold text-[#0B1736] dark:text-slate-100">
                      Апп болгон суулгахын тулд үндсэн цонхоор нээнэ үү:
                    </p>
                    <p className="text-[11.5px] text-slate-600 dark:text-slate-300">
                      Системийн урьдчилсан харах цонхонд утасны суулгац хязгаарлагддаг тул доорх товчийг дарж шууд хөтөч дээр нээгээд 1 дарж суулгана уу.
                    </p>
                    <a
                      href={currentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-[#0B1736] hover:bg-[#14295C] dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white font-semibold text-xs shadow-sm transition-colors"
                    >
                      <ExternalLink className="w-4 h-4 text-orange-300 shrink-0" />
                      <span>Хөтөч дээр шууд нээх</span>
                    </a>
                  </div>
                )}

                {/* Instant Native Install CTA if beforeinstallprompt just became available */}
                {isInstallable && (
                  <button
                    type="button"
                    onClick={() => void handleDirectInstallFromSheet()}
                    className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    <span>Одоо утсан дээр шууд суулгах</span>
                  </button>
                )}

                {/* Android In-App Browser -> Launch Google Chrome directly */}
                {!isInIframe && isAndroid && isInAppBrowser && (
                  <div className="rounded-2xl bg-orange-50/80 dark:bg-orange-950/35 border border-orange-200 dark:border-orange-900 p-4 space-y-3">
                    <p className="font-bold text-[#9A3412] dark:text-orange-300">
                      Messenger / Апп доторх хөтөчөөс Google Chrome руу шилжих:
                    </p>
                    <p className="text-[11.5px]">
                      Доторх хөтөч апп суулгахыг дэмждэггүй тул доорх товчоор Google Chrome-оор нээмэгц шууд суулгана.
                    </p>
                    <a
                      href={chromeIntentUrl}
                      className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-[#C2410C] hover:bg-[#9A3412] text-white font-bold text-xs shadow-sm transition-colors"
                    >
                      <Chrome className="w-4 h-4 shrink-0" />
                      <span>Google Chrome-оор шууд нээх</span>
                    </a>
                  </div>
                )}

                {/* Android Standard Browser (if prompt not active yet or non-Chrome) */}
                {!isInIframe && isAndroid && !isInAppBrowser && !isInstallable && (
                  <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 p-4 space-y-3">
                    {!isChromeOnAndroid && chromeIntentUrl && (
                      <a
                        href={chromeIntentUrl}
                        className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-[#0B1736] hover:bg-[#14295C] dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white font-semibold text-xs transition-colors"
                      >
                        <Chrome className="w-4 h-4 text-orange-300 shrink-0" />
                        <span>Google Chrome-оор нээж суулгах</span>
                      </a>
                    )}
                    <p className="font-bold text-[#0B1736] dark:text-slate-100">
                      Android Chrome дээр 2 даралтаар суулгах:
                    </p>
                    <div className="flex items-start gap-2.5">
                      <span className="w-6 h-6 rounded-lg bg-[#0B1736] dark:bg-indigo-600 text-white font-mono text-[11px] font-bold flex items-center justify-center shrink-0">
                        1
                      </span>
                      <p>
                        Дэлгэцийн баруун дээд буланд байрлах{' '}
                        <strong className="inline-flex items-center gap-0.5 text-[#0B1736] dark:text-slate-100">
                          <MoreVertical className="w-3.5 h-3.5 text-[#C2410C] dark:text-orange-400" />
                          ⋮ цэс
                        </strong>{' '}
                        товч дээр дарна.
                      </p>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <span className="w-6 h-6 rounded-lg bg-[#0B1736] dark:bg-indigo-600 text-white font-mono text-[11px] font-bold flex items-center justify-center shrink-0">
                        2
                      </span>
                      <p>
                        <strong>“Апп суулгах” (Install app)</strong> эсвэл{' '}
                        <strong>“Add to Home screen”</strong> дарж баталгаажуулна.
                      </p>
                    </div>
                  </div>
                )}

                {/* iOS In-App Browser -> Copy link + Native Share / Safari Bridge */}
                {!isInIframe && isIOS && isInAppBrowser && (
                  <div className="rounded-2xl bg-indigo-50/90 dark:bg-indigo-950/45 border border-indigo-200 dark:border-indigo-800 p-4 space-y-3">
                    <p className="font-bold text-[#0B1736] dark:text-slate-100">
                      Эхлээд Safari хөтөч дээр нээнэ үү (холбоос хуулагдсан):
                    </p>
                    <p className="text-[11.5px] text-slate-600 dark:text-slate-300">
                      Messenger / Facebook доторх цонх апп суулгахыг хориглодог тул Safari-аар нээгээд дэлгэц дээрээ нэмнэ үү.
                    </p>
                    <div className="grid grid-cols-1 gap-2">
                      {safariBridgeUrl && (
                        <a
                          href={safariBridgeUrl}
                          className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-[#0B1736] hover:bg-[#14295C] dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white font-semibold text-xs transition-colors"
                        >
                          <Compass className="w-4 h-4 text-orange-300 shrink-0" />
                          <span>Safari хөтөч рүү шууд шилжих</span>
                        </a>
                      )}
                      {canNativeShare && (
                        <button
                          type="button"
                          onClick={() => void triggerNativeShare()}
                          className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-2xl bg-white dark:bg-slate-800 text-[#0B1736] dark:text-slate-100 border border-slate-300 dark:border-slate-700 font-semibold text-xs cursor-pointer"
                        >
                          <Share className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                          <span>Share цэсээр “Open in Safari” сонгох</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* iOS Safari / Chrome iOS -> Live pointer & 2 taps */}
                {!isInIframe && isIOS && !isInAppBrowser && (
                  <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 p-4 space-y-3">
                    <p className="font-bold text-[#0B1736] dark:text-slate-100">
                      {isSafariOnIOS
                        ? 'iPhone / iPad Safari дээр 2 товшилтоор суулгах:'
                        : 'iPhone / iPad дээр апп болгон нэмэх:'}
                    </p>
                    <div className="flex items-start gap-2.5">
                      <span className="w-6 h-6 rounded-lg bg-[#0B1736] dark:bg-indigo-600 text-white font-mono text-[11px] font-bold flex items-center justify-center shrink-0">
                        1
                      </span>
                      <p>
                        {isSafariOnIOS && !isIPad
                          ? 'Дэлгэцийн яг доод голд харагдах '
                          : 'Дэлгэцийн дээд баруун хэсэгт байрлах '}
                        <strong className="inline-flex items-center gap-1 text-[#0B1736] dark:text-slate-100">
                          <Share className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                          Share (Хуваалцах)
                        </strong>{' '}
                        товч дээр дарна.
                      </p>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <span className="w-6 h-6 rounded-lg bg-[#0B1736] dark:bg-indigo-600 text-white font-mono text-[11px] font-bold flex items-center justify-center shrink-0">
                        2
                      </span>
                      <p>
                        Нээгдэх цэсээс доош гүйлгээд{' '}
                        <strong className="inline-flex items-center gap-1 text-[#0B1736] dark:text-slate-100">
                          <PlusSquare className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                          Add to Home Screen (Үндсэн дэлгэцэд нэмэх)
                        </strong>{' '}
                        дарж баталгаажуулна.
                      </p>
                    </div>

                    {!isSafariOnIOS && safariBridgeUrl && (
                      <a
                        href={safariBridgeUrl}
                        className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[#0B1736] dark:text-slate-100 font-semibold text-[11.5px] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Compass className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                        <span>Safari хөтөчөөр нээж суулгах</span>
                      </a>
                    )}
                  </div>
                )}

                {/* Desktop / Other Fallback */}
                {!isInIframe && !isIOS && !isAndroid && !isInstallable && (
                  <div className="space-y-3">
                    <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 p-4 space-y-2">
                      <p className="font-bold text-[#0B1736] dark:text-slate-100">
                        Android (Google Chrome):
                      </p>
                      <p className="flex items-start gap-2">
                        <MoreVertical className="w-4 h-4 text-[#C2410C] dark:text-orange-400 shrink-0 mt-0.5" />
                        <span>
                          Chrome баруун дээд <strong>⋮ цэс</strong> →{' '}
                          <strong>“Апп суулгах” (Install app)</strong> дарна.
                        </span>
                      </p>
                    </div>
                    <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 p-4 space-y-2">
                      <p className="font-bold text-[#0B1736] dark:text-slate-100">
                        iPhone / iPad (Safari):
                      </p>
                      <p className="flex items-start gap-2">
                        <Share className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                        <span>
                          Safari-ийн <strong>Share</strong> →{' '}
                          <strong>“Add to Home Screen”</strong> дарна.
                        </span>
                      </p>
                    </div>
                  </div>
                )}

                {/* Quick Direct Action Row: Copy Link + Native Share */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => void handleCopy()}
                    className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[#0B1736] dark:text-slate-100 font-semibold text-xs transition-colors cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span>Хуулагдлаа</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300 shrink-0" />
                        <span>Холбоос хуулах</span>
                      </>
                    )}
                  </button>

                  {canNativeShare && (
                    <button
                      type="button"
                      onClick={() => void triggerNativeShare()}
                      className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[#0B1736] dark:text-slate-100 font-semibold text-xs transition-colors cursor-pointer"
                    >
                      <Share className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                      <span>Илгээх</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setShowGuide(false)}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0B1736] hover:bg-[#14295C] dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white font-semibold text-xs transition-colors cursor-pointer"
                  >
                    Хаах
                  </button>
                </div>
              </div>
            </div>

            {/* Bottom-center bouncing arrow pointing directly at iPhone Safari Share button */}
            {showBottomSafariPointer && (
              <div className="fixed bottom-2 left-1/2 -translate-x-1/2 z-[92] flex flex-col items-center pointer-events-none animate-bounce">
                <span className="px-3 py-1 rounded-full bg-indigo-600 text-white text-[11px] font-bold shadow-lg whitespace-nowrap">
                  Доор байгаа Share (Хуваалцах) дээр дарна уу
                </span>
                <ArrowDown className="w-5 h-5 text-indigo-400 mt-0.5 drop-shadow" />
              </div>
            )}
          </div>,
          document.body
        )}
    </>
  );
};
