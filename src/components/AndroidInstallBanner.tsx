import React, { useState } from 'react';
import { Download, Check, X, Smartphone, Sparkles } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { triggerHaptic } from '../utils/haptics';

export const AndroidInstallBanner: React.FC = () => {
  const { canInstall, isInstalled, isAndroid, installApp } = usePWAInstall();
  const [isDismissed, setIsDismissed] = useState(false);
  const [installing, setInstalling] = useState(false);

  if (isInstalled || isDismissed) {
    return null;
  }

  const handleInstall = async () => {
    triggerHaptic('medium');
    setInstalling(true);
    try {
      const success = await installApp();
      if (!success && !canInstall) {
        // If beforeinstallprompt hasn't fired yet (e.g. preview mode), alert or guide user
        alert('To install on Android: Tap Chrome menu (⋮) at top right and tap "Install app" or "Add to Home screen"');
      }
    } finally {
      setInstalling(false);
    }
  };

  return (
    <div
      className="mb-4 overflow-hidden rounded-2xl p-3.5"
      style={{
        background:
          'linear-gradient(110deg, rgba(200,155,88,0.12) 0%, var(--hx-bg-1) 50%, var(--hx-bg-0) 100%)',
        border: '1px solid rgba(200,155,88,0.4)',
        boxShadow: '0 8px 24px -12px rgba(200,155,88,0.4)',
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
            style={{
              background: 'rgba(200,155,88,0.18)',
              border: '1px solid rgba(200,155,88,0.45)',
              color: 'var(--hx-amber)',
            }}
          >
            <Smartphone className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span
                className="text-xs font-bold"
                style={{ color: 'var(--hx-text-1)' }}
              >
                Install Harmonix Player
              </span>
              <span
                className="flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9px] font-bold"
                style={{
                  background: 'rgba(200,155,88,0.2)',
                  color: 'var(--hx-amber)',
                }}
              >
                <Sparkles className="h-2.5 w-2.5" /> PWA APK
              </span>
            </div>
            <p
              className="mt-0.5 text-[11px] leading-tight"
              style={{ color: 'var(--hx-text-3)' }}
            >
              Full-screen Android app, lock-screen media controls, and 100% offline playback.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            triggerHaptic('selection');
            setIsDismissed(true);
          }}
          className="p-1 -mr-1 -mt-1 transition"
          style={{ color: 'var(--hx-text-3)' }}
          aria-label="Dismiss install banner"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          disabled={installing}
          onClick={handleInstall}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl py-2 px-3 text-xs font-bold active:scale-[0.98] transition"
          style={{
            background: 'var(--hx-amber)',
            color: '#0A0908',
            boxShadow: '0 4px 16px -6px rgba(200,155,88,0.5)',
            opacity: installing ? 0.5 : 1,
          }}
        >
          {installing ? (
            <span>Installing...</span>
          ) : (
            <>
              <Download className="h-3.5 w-3.5" />
              <span>Install Harmonix to Android</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
