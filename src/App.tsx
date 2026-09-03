/**
 * Harmonix Player
 * Modern native-style mobile music player for local device audio files.
 */

import React, { useEffect, useState } from 'react';
import { useLibraryStore } from './store/libraryStore';
import { usePlayerStore } from './store/playerStore';
import { usePlaylistStore } from './store/playlistStore';
import { NavigationBar } from './components/NavigationBar';
import { MiniPlayer } from './components/MiniPlayer';
import { FullPlayerModal } from './components/FullPlayerModal';
import { QueueModal } from './components/QueueModal';
import { ScanPermissionModal } from './components/ScanPermissionModal';
import { PlaylistModal } from './components/PlaylistModal';
import { MobileDeviceFrame } from './components/MobileDeviceFrame';
import { AIMusicAssistant } from './components/AIMusicAssistant';
import { AndroidInstallBanner } from './components/AndroidInstallBanner';
import { ErrorBoundary } from './components/ErrorBoundary';
import { useAndroidBackHandler } from './hooks/useAndroidBackHandler';
import { useThemeSync } from './hooks/useThemeSync';

import { HomeScreen } from './screens/HomeScreen';
import { LibraryScreen } from './screens/LibraryScreen';
import { PlaylistsScreen } from './screens/PlaylistsScreen';
import { FavoritesScreen } from './screens/FavoritesScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { SearchResultsScreen } from './screens/SearchResultsScreen';

export default function App() {
  const activeTab = useLibraryStore((s) => s.activeTab);
  const setActiveTab = useLibraryStore((s) => s.setActiveTab);
  const searchMode = useLibraryStore((s) => s.searchMode);
  const setSearchMode = useLibraryStore((s) => s.setSearchMode);
  const initLibrary = useLibraryStore((s) => s.initLibrary);
  const initPlayer = usePlayerStore((s) => s.initPlayer);
  const loadPlaylists = usePlaylistStore((s) => s.loadPlaylists);

  // Default to device frame on larger desktop displays, full screen on mobile
  const [isDeviceFrameEnabled, setIsDeviceFrameEnabled] = useState(() => {
    return window.innerWidth > 640;
  });

  // Hook into native Android back button / swipe gestures
  useAndroidBackHandler();
  // Sync settings.theme → document data-theme (token layer)
  useThemeSync();

  useEffect(() => {
    // Initialize services and local databases
    initLibrary();
    initPlayer();
    loadPlaylists();
  }, [initLibrary, initPlayer, loadPlaylists]);

  const renderScreen = () => {
    if (searchMode) {
      return <SearchResultsScreen onClose={() => setSearchMode(false)} />;
    }
    switch (activeTab) {
      case 'home':
        return <HomeScreen />;
      case 'library':
        return <LibraryScreen />;
      case 'playlists':
        return <PlaylistsScreen />;
      case 'favorites':
        return <FavoritesScreen />;
      case 'settings':
        return (
          <SettingsScreen
            isDeviceFrameEnabled={isDeviceFrameEnabled}
            onToggleDeviceFrame={() => setIsDeviceFrameEnabled(!isDeviceFrameEnabled)}
          />
        );
      default:
        return <HomeScreen />;
    }
  };

  return (
    <ErrorBoundary>
      <MobileDeviceFrame
        enabled={isDeviceFrameEnabled}
        onToggle={() => setIsDeviceFrameEnabled(!isDeviceFrameEnabled)}
      >
        {/* Scrollable Screen Content */}
        <main className="flex-1 px-4 pt-2">
          <AndroidInstallBanner />
          {renderScreen()}
        </main>

        {/* Persistent Mini Player */}
        <MiniPlayer />

        {/* Bottom Tab Navigation Bar */}
        <NavigationBar activeTab={activeTab} onSelectTab={setActiveTab} />

        {/* Global Modals */}
        <FullPlayerModal />
        <QueueModal />
        <ScanPermissionModal />
        <PlaylistModal />

        {/* AI Music Assistant — floating trigger + chat modal */}
        <AIMusicAssistant />
      </MobileDeviceFrame>
    </ErrorBoundary>
  );
}
