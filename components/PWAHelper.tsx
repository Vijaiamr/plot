'use client';

import { useEffect, useState, useCallback, useSyncExternalStore } from 'react';
import { WifiOff, Download, Check } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function subscribeOnline(cb: () => void) {
  window.addEventListener('online', cb);
  window.addEventListener('offline', cb);
  return () => {
    window.removeEventListener('online', cb);
    window.removeEventListener('offline', cb);
  };
}

function getOfflineSnapshot() {
  return !navigator.onLine;
}

function subscribeStandalone(cb: () => void) {
  const mql = window.matchMedia('(display-mode: standalone)');
  mql.addEventListener('change', cb);
  return () => mql.removeEventListener('change', cb);
}

function getStandaloneSnapshot() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

export function usePWAInstall() {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installedViaEvent, setInstalledViaEvent] = useState(false);

  const isOffline = useSyncExternalStore(subscribeOnline, getOfflineSnapshot, () => false);
  const isStandalone = useSyncExternalStore(subscribeStandalone, getStandaloneSnapshot, () => false);
  const installed = installedViaEvent || isStandalone;

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Non-blocking SW registration
      });
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => {
      setInstalledViaEvent(true);
      setInstallEvent(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (!installEvent) return false;
    await installEvent.prompt();
    const { outcome } = await installEvent.userChoice;
    if (outcome === 'accepted') {
      setInstalledViaEvent(true);
      setInstallEvent(null);
      return true;
    }
    return false;
  }, [installEvent]);

  return {
    canInstall: Boolean(installEvent) && !installed,
    installed,
    isOffline,
    promptInstall,
  };
}

export function OfflineBanner({ isOffline }: { isOffline: boolean }) {
  if (!isOffline) return null;
  return (
    <div
      role="status"
      className="bg-slate-900 text-white px-4 py-2 text-xs flex items-center justify-center gap-2 shrink-0"
    >
      <WifiOff className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
      <span>You are offline. Viewing cached PlotScope layout data until reconnected.</span>
    </div>
  );
}

export function PWAInstallCard({
  canInstall,
  installed,
  onInstall,
}: {
  canInstall: boolean;
  installed: boolean;
  onInstall: () => void;
}) {
  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-900">
            Install PlotScope Mobile App (Android & iOS)
          </p>
          <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
            {installed
              ? 'PlotScope is installed as a standalone app on this device.'
              : canInstall
              ? 'Install PlotScope directly to your home screen for one-tap plot locking and live launch alerts.'
              : 'On iOS Safari tap Share → Add to Home Screen, or on Android Chrome tap Menu → Install App.'}
          </p>
        </div>
        {installed ? (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 whitespace-nowrap shrink-0">
            <Check className="w-4 h-4" />
            Installed
          </span>
        ) : canInstall ? (
          <button
            type="button"
            onClick={onInstall}
            className="px-3 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Install
          </button>
        ) : null}
      </div>
    </div>
  );
}
