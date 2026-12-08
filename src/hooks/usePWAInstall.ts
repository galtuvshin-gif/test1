import { useCallback, useEffect, useMemo, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

declare global {
  interface Window {
    __deferredPWAInstallPrompt?: BeforeInstallPromptEvent | null;
    __pwaAppInstalled?: boolean;
  }
}

export type InstallOutcome = 'accepted' | 'dismissed' | 'unavailable';

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(() =>
      typeof window !== 'undefined'
        ? window.__deferredPWAInstallPrompt ?? null
        : null
    );
  const [isInstalled, setIsInstalled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      Boolean(window.__pwaAppInstalled) ||
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true
    );
  });

  const env = useMemo(() => {
    if (typeof window === 'undefined') {
      return {
        isIOS: false,
        isIPad: false,
        isAndroid: false,
        isInAppBrowser: false,
        isSafariOnIOS: false,
        isChromeOnIOS: false,
        isChromeOnAndroid: false,
        isInIframe: false,
        canNativeShare: false,
        chromeIntentUrl: '',
        safariBridgeUrl: '',
      };
    }

    const ua = window.navigator.userAgent.toLowerCase();
    const isIOSUa = /iphone|ipad|ipod/.test(ua);
    const isIPadOS =
      navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
    const isIOS = isIOSUa || isIPadOS;
    const isIPad = /ipad/.test(ua) || isIPadOS;
    const isAndroid = /android/.test(ua);

    const isInAppBrowser =
      /fban|fbav|fb_iab|instagram|telegram|viber|line\/|micromessenger|snapchat|twitter|; wv\)/.test(
        ua
      );

    const isSafariOnIOS =
      isIOS && /safari/.test(ua) && !/crios|fxios|edgios|opios/.test(ua);
    const isChromeOnIOS = isIOS && /crios/.test(ua);
    const isChromeOnAndroid =
      isAndroid &&
      /chrome/.test(ua) &&
      !/edga|opr|samsungbrowser|ucbrowser|yabrowser/.test(ua);

    let isInIframe = false;
    try {
      isInIframe = window.self !== window.top;
    } catch {
      isInIframe = true;
    }

    const canNativeShare = typeof navigator.share === 'function';

    const href = window.location.href;
    const scheme = window.location.protocol.replace(':', '') || 'https';
    const hostAndPath = `${window.location.host}${window.location.pathname}${window.location.search}`;
    const chromeIntentUrl = isAndroid
      ? `intent://${hostAndPath}#Intent;scheme=${scheme};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(href)};end`
      : '';

    const safariBridgeUrl =
      isIOS && href.startsWith('https://')
        ? `x-safari-https://${href.slice('https://'.length)}`
        : '';

    return {
      isIOS,
      isIPad,
      isAndroid,
      isInAppBrowser,
      isSafariOnIOS,
      isChromeOnIOS,
      isChromeOnAndroid,
      isInIframe,
      canNativeShare,
      chromeIntentUrl,
      safariBridgeUrl,
    };
  }, []);

  useEffect(() => {
    const syncPrompt = () => {
      setDeferredPrompt(window.__deferredPWAInstallPrompt ?? null);
    };

    const syncInstalled = () => {
      const standalone =
        Boolean(window.__pwaAppInstalled) ||
        window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as unknown as { standalone?: boolean }).standalone === true;
      if (standalone) {
        setIsInstalled(true);
        setDeferredPrompt(null);
      }
    };

    syncPrompt();
    syncInstalled();

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      window.__deferredPWAInstallPrompt = e as BeforeInstallPromptEvent;
      syncPrompt();
    };

    const handleAppInstalled = () => {
      window.__pwaAppInstalled = true;
      window.__deferredPWAInstallPrompt = null;
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    const mql = window.matchMedia('(display-mode: standalone)');
    const handleDisplayModeChange = (ev: MediaQueryListEvent) => {
      if (ev.matches) {
        handleAppInstalled();
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    window.addEventListener('dmp:pwa-prompt-ready', syncPrompt);
    window.addEventListener('dmp:pwa-installed', handleAppInstalled);
    window.addEventListener('dmp:pwa-prompt-cleared', syncPrompt);
    mql.addEventListener?.('change', handleDisplayModeChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener('dmp:pwa-prompt-ready', syncPrompt);
      window.removeEventListener('dmp:pwa-installed', handleAppInstalled);
      window.removeEventListener('dmp:pwa-prompt-cleared', syncPrompt);
      mql.removeEventListener?.('change', handleDisplayModeChange);
    };
  }, []);

  const install = useCallback(async (): Promise<InstallOutcome> => {
    const promptEvent =
      window.__deferredPWAInstallPrompt ?? deferredPrompt;
    if (!promptEvent) return 'unavailable';

    try {
      // Call prompt() synchronously within the user click call stack
      const promptPromise = promptEvent.prompt();
      await promptPromise;
      const { outcome } = await promptEvent.userChoice;
      window.__deferredPWAInstallPrompt = null;
      setDeferredPrompt(null);
      window.dispatchEvent(new CustomEvent('dmp:pwa-prompt-cleared'));

      if (outcome === 'accepted') {
        window.__pwaAppInstalled = true;
        setIsInstalled(true);
        window.dispatchEvent(new CustomEvent('dmp:pwa-installed'));
        return 'accepted';
      }
      return 'dismissed';
    } catch {
      window.__deferredPWAInstallPrompt = null;
      setDeferredPrompt(null);
      window.dispatchEvent(new CustomEvent('dmp:pwa-prompt-cleared'));
      return 'unavailable';
    }
  }, [deferredPrompt]);

  const copyAppLink = useCallback(async (): Promise<boolean> => {
    if (typeof window === 'undefined') return false;
    const url = window.location.href;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(url);
        return true;
      }
    } catch {
      // Fallback below
    }
    try {
      const textarea = document.createElement('textarea');
      textarea.value = url;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  }, []);

  const triggerNativeShare = useCallback(async (): Promise<boolean> => {
    if (typeof window === 'undefined' || typeof navigator.share !== 'function') {
      return false;
    }
    try {
      await navigator.share({
        title: 'ДТҮ Хөрөнгө',
        text: 'Дарханы Төмөрлөгийн Үйлдвэр — Үндсэн хөрөнгийн тооллого, бүртгэлийн систем',
        url: window.location.href,
      });
      return true;
    } catch {
      return false;
    }
  }, []);

  return {
    isInstallable: Boolean(deferredPrompt || (typeof window !== 'undefined' && window.__deferredPWAInstallPrompt)),
    isInstalled,
    ...env,
    install,
    copyAppLink,
    triggerNativeShare,
  };
}
