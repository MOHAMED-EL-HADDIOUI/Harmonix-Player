import React, { useState } from 'react';
import {
  FolderSearch,
  HardDrive,
  Trash2,
  Sliders,
  Smartphone,
  CheckCircle2,
  Code2,
  Shield,
  Sparkles,
  Download,
  Check,
  Vibrate,
  Radio,
  ArrowLeft,
} from 'lucide-react';
import { useLibraryStore } from '../store/libraryStore';
import { usePlayerStore } from '../store/playerStore';
import { formatTime, formatFileSize } from '../utils/formatters';
import { StorageService } from '../services/StorageService';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { triggerHaptic } from '../utils/haptics';

interface SettingsScreenProps {
  isDeviceFrameEnabled: boolean;
  onToggleDeviceFrame: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  isDeviceFrameEnabled,
  onToggleDeviceFrame,
}) => {
  const tracks = useLibraryStore((s) => s.tracks);
  const settings = useLibraryStore((s) => s.settings);
  const updateSettings = useLibraryStore((s) => s.updateSettings);
  const setPermissionModalOpen = useLibraryStore((s) => s.setPermissionModalOpen);
  const isScanning = useLibraryStore((s) => s.isScanning);
  const addStarterTracks = useLibraryStore((s) => s.addStarterTracks);

  const { canInstall, isInstalled, isAndroid, installApp } = usePWAInstall();
  const [installing, setInstalling] = useState(false);
  const [showNativeGuide, setShowNativeGuide] = useState(false);
  const [resetting, setResetting] = useState(false);

  const totalDuration = tracks.reduce((sum, t) => sum + t.duration, 0);
  const totalBytes = tracks.reduce((sum, t) => sum + (t.fileSize || 0), 0);

  const handleInstallPWA = async () => {
    triggerHaptic('medium');
    setInstalling(true);
    try {
      const res = await installApp();
      if (!res && !canInstall) {
        alert('To install on Android: In Chrome/Samsung Internet, tap the 3 dots menu (⋮) at top right and choose "Install app" or "Add to Home screen"');
      }
    } finally {
      setInstalling(false);
    }
  };

  const handleResetLibrary = async () => {
    if (confirm('Are you sure you want to clear your local library database? This removes indexed tracks from storage.')) {
      setResetting(true);
      await StorageService.clearAll();
      window.location.reload();
    }
  };

  const handleAddStarterSamples = async () => {
    await addStarterTracks();
  };

  return (
    <div className="space-y-6 pb-24 pt-3">
      {/* Header */}
      <div>
        <span className="hx-eyebrow">Preferences &amp; Engine</span>
        <h1 className="hx-h1 mt-1">Settings</h1>
      </div>

      {/* Storage & Library Statistics Card */}
      <div
        className="overflow-hidden rounded-2xl p-5 shadow-lg space-y-4"
        style={{
          border: '1px solid var(--hx-border-1)',
          background: 'var(--hx-bg-1)',
        }}
      >
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl"
            style={{
              background: 'rgba(200,155,88,0.12)',
              color: 'var(--hx-amber)',
              border: '1px solid var(--hx-border-2)',
            }}
          >
            <HardDrive className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold" style={{ color: 'var(--hx-text-1)' }}>
              Local Library Storage
            </h3>
            <p className="text-xs" style={{ color: 'var(--hx-text-3)' }}>
              IndexedDB Device Database
            </p>
          </div>
        </div>

        <div
          className="grid grid-cols-3 gap-2 py-3 text-center"
          style={{ borderTop: '1px solid var(--hx-border-1)', borderBottom: '1px solid var(--hx-border-1)' }}
        >
          <div>
            <div className="text-lg font-black" style={{ color: 'var(--hx-text-1)' }}>
              {tracks.length}
            </div>
            <div className="text-[11px]" style={{ color: 'var(--hx-text-3)' }}>
              Tracks
            </div>
          </div>
          <div>
            <div className="text-lg font-black" style={{ color: 'var(--hx-text-1)' }}>
              {formatTime(totalDuration)}
            </div>
            <div className="text-[11px]" style={{ color: 'var(--hx-text-3)' }}>
              Duration
            </div>
          </div>
          <div>
            <div className="text-lg font-black" style={{ color: 'var(--hx-text-1)' }}>
              {formatFileSize(totalBytes)}
            </div>
            <div className="text-[11px]" style={{ color: 'var(--hx-text-3)' }}>
              Total Size
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 pt-1">
          <button
            type="button"
            onClick={() => setPermissionModalOpen(true)}
            className="hx-cta flex-1 justify-center"
          >
            <FolderSearch className="w-4 h-4" />
            <span>Rescan Music Device</span>
          </button>

          <button
            type="button"
            onClick={handleAddStarterSamples}
            className="hx-pill flex-1 justify-center"
            style={{
              background: 'var(--hx-bg-2)',
              border: '1px solid var(--hx-border-1)',
              color: 'var(--hx-text-1)',
            }}
          >
            <Sparkles className="w-4 h-4" style={{ color: 'var(--hx-amber)' }} />
            <span>Add Audio Samples</span>
          </button>
        </div>
      </div>

      {/* Android Native Integration & WebAPK Card */}
      <div
        className="relative overflow-hidden rounded-2xl p-5 shadow-lg space-y-4"
        style={{
          border: '1px solid var(--hx-border-2)',
          background:
            'linear-gradient(135deg, var(--hx-bg-2) 0%, var(--hx-bg-1) 50%, var(--hx-bg-0) 100%)',
        }}
      >
        <div
          className="pointer-events-none absolute -top-12 -right-12 h-44 w-44 rounded-full opacity-15 blur-3xl"
          style={{ background: 'var(--hx-amber)' }}
        />
        <div className="relative flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl"
              style={{
                background: 'rgba(200,155,88,0.18)',
                border: '1px solid var(--hx-amber)',
                color: 'var(--hx-amber)',
              }}
            >
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold" style={{ color: 'var(--hx-text-1)' }}>
                  Android Integration
                </h3>
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                  style={{
                    background: 'rgba(200,155,88,0.15)',
                    color: 'var(--hx-amber)',
                    border: '1px solid var(--hx-amber)',
                  }}
                >
                  WebAPK / PWA
                </span>
              </div>
              <p className="text-xs mt-0.5" style={{ color: 'var(--hx-text-3)' }}>
                Native phone app launcher &amp; background service
              </p>
            </div>
          </div>
          {isInstalled && (
            <span
              className="flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold"
              style={{
                background: 'rgba(34,197,94,0.15)',
                border: '1px solid rgba(34,197,94,0.4)',
                color: 'rgb(74,222,128)',
              }}
            >
              <Check className="w-3 h-3" /> Installed
            </span>
          )}
        </div>

        <p
          className="text-xs leading-relaxed"
          style={{ color: 'var(--hx-text-2)' }}
        >
          Install this player on your Android device for home screen and app drawer access, complete offline functionality, lock-screen media controls, and edge-to-edge playback.
        </p>

        {!isInstalled ? (
          <button
            type="button"
            disabled={installing}
            onClick={handleInstallPWA}
            className="flex w-full items-center justify-center gap-2 rounded-xl py-2.5 px-4 text-xs font-bold transition active:scale-95 disabled:opacity-50"
            style={{
              background: 'var(--hx-amber)',
              color: '#0A0909',
              boxShadow: '0 8px 24px -8px rgba(200,155,88,0.45)',
            }}
          >
            <Download className="w-4 h-4" />
            <span>{installing ? 'Launching Installer...' : 'Install App to Android'}</span>
          </button>
        ) : (
          <div
            className="flex items-center gap-2 rounded-xl p-3 text-xs"
            style={{
              background: 'rgba(200,155,88,0.10)',
              border: '1px solid var(--hx-border-2)',
              color: 'var(--hx-amber)',
            }}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Running in standalone Android mobile mode with full offline caching.</span>
          </div>
        )}

        {/* Android Native Features Grid */}
        <div className="grid grid-cols-2 gap-2 pt-2 text-[11px]">
          {[
            { icon: Radio, label: 'Lock Screen Widget' },
            { icon: Vibrate, label: 'Tactile Haptics' },
            { icon: ArrowLeft, label: 'Back Gesture Handler' },
            { icon: HardDrive, label: '100% Offline Audio' },
          ].map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.label}
                className="flex items-center gap-2 rounded-lg p-2"
                style={{
                  background: 'var(--hx-bg-2)',
                  border: '1px solid var(--hx-border-1)',
                }}
              >
                <Icon
                  className="w-3.5 h-3.5 shrink-0"
                  style={{ color: 'var(--hx-amber)' }}
                />
                <span style={{ color: 'var(--hx-text-2)' }}>{feature.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Playback & Behavior Settings */}
      <div
        className="overflow-hidden rounded-2xl p-5 shadow-lg space-y-4"
        style={{
          border: '1px solid var(--hx-border-1)',
          background: 'var(--hx-bg-1)',
        }}
      >
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4" style={{ color: 'var(--hx-amber)' }} />
          <h3 className="text-sm font-bold" style={{ color: 'var(--hx-text-1)' }}>
            Audio &amp; Playback Engine
          </h3>
        </div>

        <div className="text-xs" style={{ borderTop: '1px solid var(--hx-border-1)' }}>
          {/* Remember Position */}
          <div
            className="flex items-center justify-between py-3"
            style={{ borderBottom: '1px solid var(--hx-border-1)' }}
          >
            <div>
              <div className="font-semibold" style={{ color: 'var(--hx-text-1)' }}>
                Remember Playback Position
              </div>
              <div className="text-[11px] mt-0.5" style={{ color: 'var(--hx-text-3)' }}>
                Resume exact song and time when reopening the app
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.rememberPosition}
              onChange={(e) => updateSettings({ rememberPosition: e.target.checked })}
              className="h-4 w-4 rounded cursor-pointer"
              style={{ accentColor: 'var(--hx-amber)' }}
            />
          </div>

          {/* Gapless Playback */}
          <div
            className="flex items-center justify-between py-3"
            style={{ borderBottom: '1px solid var(--hx-border-1)' }}
          >
            <div>
              <div className="font-semibold" style={{ color: 'var(--hx-text-1)' }}>
                Gapless Track Transitions
              </div>
              <div className="text-[11px] mt-0.5" style={{ color: 'var(--hx-text-3)' }}>
                Preload next queue item for seamless transitions
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.gaplessPlayback}
              onChange={(e) => updateSettings({ gaplessPlayback: e.target.checked })}
              className="h-4 w-4 rounded cursor-pointer"
              style={{ accentColor: 'var(--hx-amber)' }}
            />
          </div>

          {/* Device Frame Preview Mode */}
          <div className="flex items-center justify-between py-3">
            <div>
              <div className="font-semibold" style={{ color: 'var(--hx-text-1)' }}>
                Mobile Smartphone Bezel Frame
              </div>
              <div className="text-[11px] mt-0.5" style={{ color: 'var(--hx-text-3)' }}>
                Preview app inside native mobile handset casing
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleDeviceFrame}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition"
              style={
                isDeviceFrameEnabled
                  ? { background: 'var(--hx-amber)', color: '#0A0909' }
                  : {
                      background: 'var(--hx-bg-2)',
                      border: '1px solid var(--hx-border-1)',
                      color: 'var(--hx-text-3)',
                    }
              }
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>{isDeviceFrameEnabled ? 'Enabled' : 'Disabled'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Real Native Subsystem Status */}
      <div
        className="overflow-hidden rounded-2xl p-5 shadow-lg space-y-3"
        style={{
          border: '1px solid var(--hx-border-1)',
          background: 'var(--hx-bg-1)',
        }}
      >
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4" style={{ color: 'var(--hx-amber)' }} />
          <h3 className="text-sm font-bold" style={{ color: 'var(--hx-text-1)' }}>
            System Subsystems Status
          </h3>
        </div>

        <div className="space-y-2 text-xs">
          {[
            {
              label: 'MediaSession (Lock-Screen Controls)',
              status: 'mediaSession' in navigator ? 'Active' : 'Unavailable',
            },
            {
              label: 'Web Audio API (Hardware DSP)',
              status:
                'AudioContext' in window || 'webkitAudioContext' in window
                  ? 'Active'
                  : 'Unavailable',
            },
            {
              label: 'IndexedDB (Offline Storage)',
              status: 'indexedDB' in window ? 'Persistent' : 'Unavailable',
            },
          ].map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between rounded-xl p-2.5"
              style={{
                background: 'var(--hx-bg-2)',
                border: '1px solid var(--hx-border-1)',
              }}
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" style={{ color: 'var(--hx-amber)' }} />
                <span style={{ color: 'var(--hx-text-1)' }}>{row.label}</span>
              </div>
              <span
                className="font-mono text-[11px]"
                style={{ color: 'var(--hx-amber)' }}
              >
                {row.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Native React Native + Expo Architecture Documentation */}
      <div
        className="overflow-hidden rounded-2xl p-5 shadow-lg space-y-3"
        style={{
          border: '1px solid var(--hx-border-2)',
          background:
            'linear-gradient(135deg, var(--hx-bg-2) 0%, var(--hx-bg-1) 100%)',
        }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Code2 className="w-4 h-4" style={{ color: 'var(--hx-amber)' }} />
            <h3 className="text-sm font-bold" style={{ color: 'var(--hx-text-1)' }}>
              Native Expo / Android Architecture
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setShowNativeGuide(!showNativeGuide)}
            className="text-xs font-semibold transition hover:opacity-80"
            style={{ color: 'var(--hx-amber)' }}
          >
            {showNativeGuide ? 'Hide Details' : 'View Native Code'}
          </button>
        </div>

        <p className="text-xs" style={{ color: 'var(--hx-text-3)' }}>
          This music player is built with modular service boundaries and state stores (Zustand) that directly map 1:1 to Expo React Native native builds.
        </p>

        {showNativeGuide && (
          <div
            className="mt-3 space-y-3 rounded-xl p-3 text-[11px] font-mono overflow-x-auto"
            style={{
              border: '1px solid var(--hx-border-1)',
              background: 'var(--hx-bg-0)',
              color: 'var(--hx-text-1)',
            }}
          >
            <div>
              <span className="font-bold" style={{ color: 'var(--hx-amber)' }}>
                // 1. Android Manifest Permissions (app.json)
              </span>
              <pre className="mt-1" style={{ color: 'var(--hx-text-3)' }}>
{`"plugins": [
  [
    "expo-media-library",
    {
      "photosPermission": "Allow \${PRODUCT_NAME} to access local audio",
      "savePhotosPermission": "Allow \${PRODUCT_NAME} to access audio files",
      "isAccessMediaLocationEnabled": true
    }
  ]
]`}
              </pre>
            </div>

            <div>
              <span className="font-bold" style={{ color: 'var(--hx-amber)' }}>
                // 2. Native Background Audio Service (react-native-track-player)
              </span>
              <pre className="mt-1" style={{ color: 'var(--hx-text-3)' }}>
{`import TrackPlayer, { Capability } from 'react-native-track-player';

await TrackPlayer.setupPlayer();
await TrackPlayer.updateOptions({
  capabilities: [
    Capability.Play,
    Capability.Pause,
    Capability.SkipToNext,
    Capability.SkipToPrevious,
    Capability.SeekTo,
  ],
  compactCapabilities: [Capability.Play, Capability.Pause, Capability.SkipToNext],
});`}
              </pre>
            </div>
          </div>
        )}
      </div>

      {/* Danger Zone: Clear Local Library */}
      <div
        className="overflow-hidden rounded-2xl p-5 shadow-lg space-y-3"
        style={{
          border: '1px solid var(--hx-rose)',
          background: 'rgba(209,83,110,0.05)',
        }}
      >
        <div className="flex items-center gap-2" style={{ color: 'var(--hx-rose)' }}>
          <Trash2 className="w-4 h-4" />
          <h3 className="text-sm font-bold">Reset Library Database</h3>
        </div>
        <p className="text-xs" style={{ color: 'var(--hx-text-3)' }}>
          Clears all indexed track metadata, playlists, and playback cache from this device.
        </p>
        <button
          type="button"
          disabled={resetting}
          onClick={handleResetLibrary}
          className="rounded-xl px-4 py-2 text-xs font-semibold transition active:scale-95 disabled:opacity-50"
          style={{
            border: '1px solid var(--hx-rose)',
            background: 'rgba(209,83,110,0.12)',
            color: 'var(--hx-rose)',
          }}
        >
          {resetting ? 'Resetting...' : 'Clear All Library Data'}
        </button>
      </div>
    </div>
  );
};
