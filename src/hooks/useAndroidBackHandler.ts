import { useEffect, useRef } from 'react';
import { usePlayerStore } from '../store/playerStore';
import { useLibraryStore } from '../store/libraryStore';
import { usePlaylistStore } from '../store/playlistStore';
import { useAIStore } from '../store/aiStore';
import { triggerHaptic } from '../utils/haptics';

/**
 * Hook to support Android physical/gesture back button.
 * Intercepts Android back swipe / hardware back key to dismiss open modals
 * and deep navigation layers instead of terminating the app session.
 */
export function useAndroidBackHandler() {
  const isAssistantOpen = useAIStore((s) => s.isAssistantOpen);
  const setAssistantOpen = useAIStore((s) => s.setAssistantOpen);

  const isFullPlayerOpen = usePlayerStore((s) => s.isFullPlayerOpen);
  const closeFullPlayer = usePlayerStore((s) => s.closeFullPlayer);
  const isQueueOpen = usePlayerStore((s) => s.isQueueOpen);
  const setQueueOpen = usePlayerStore((s) => s.setQueueOpen);

  const isPermissionModalOpen = useLibraryStore((s) => s.isPermissionModalOpen);
  const setPermissionModalOpen = useLibraryStore((s) => s.setPermissionModalOpen);
  const selectedAlbum = useLibraryStore((s) => s.selectedAlbum);
  const setSelectedAlbum = useLibraryStore((s) => s.setSelectedAlbum);
  const selectedArtist = useLibraryStore((s) => s.selectedArtist);
  const setSelectedArtist = useLibraryStore((s) => s.setSelectedArtist);
  const selectedFolder = useLibraryStore((s) => s.selectedFolder);
  const setSelectedFolder = useLibraryStore((s) => s.setSelectedFolder);
  const activeTab = useLibraryStore((s) => s.activeTab);
  const setActiveTab = useLibraryStore((s) => s.setActiveTab);

  const isCreateModalOpen = usePlaylistStore((s) => s.isCreateModalOpen);
  const setCreateModalOpen = usePlaylistStore((s) => s.setCreateModalOpen);
  const addTrackModalTrack = usePlaylistStore((s) => s.addTrackModalTrack);
  const setAddTrackModalTrack = usePlaylistStore((s) => s.setAddTrackModalTrack);
  const activePlaylist = usePlaylistStore((s) => s.activePlaylist);
  const setActivePlaylist = usePlaylistStore((s) => s.setActivePlaylist);

  // Keep track of how many overlay layers are pushed to history
  const pushedHistoryCount = useRef(0);

  // Determine current active overlay depth
  const hasActiveOverlay = Boolean(
    isAssistantOpen ||
    isQueueOpen ||
    isFullPlayerOpen ||
    isCreateModalOpen ||
    addTrackModalTrack ||
    isPermissionModalOpen ||
    activePlaylist ||
    selectedAlbum ||
    selectedArtist ||
    selectedFolder
  );

  useEffect(() => {
    if (hasActiveOverlay) {
      // Push history entry for the overlay
      window.history.pushState({ androidNav: true, timestamp: Date.now() }, '');
      pushedHistoryCount.current += 1;
    }
  }, [
    isAssistantOpen,
    isQueueOpen,
    isFullPlayerOpen,
    isCreateModalOpen,
    Boolean(addTrackModalTrack),
    isPermissionModalOpen,
    Boolean(activePlaylist),
    Boolean(selectedAlbum),
    Boolean(selectedArtist),
    Boolean(selectedFolder),
  ]);

  useEffect(() => {
    const handlePopState = () => {
      triggerHaptic('light');

      // Dismiss the most foreground overlay first
      if (isAssistantOpen) {
        setAssistantOpen(false);
        return;
      }
      if (isQueueOpen) {
        setQueueOpen(false);
        return;
      }
      if (isFullPlayerOpen) {
        closeFullPlayer();
        return;
      }
      if (isCreateModalOpen) {
        setCreateModalOpen(false);
        return;
      }
      if (addTrackModalTrack) {
        setAddTrackModalTrack(null);
        return;
      }
      if (isPermissionModalOpen) {
        setPermissionModalOpen(false);
        return;
      }
      if (activePlaylist) {
        setActivePlaylist(null);
        return;
      }
      if (selectedAlbum) {
        setSelectedAlbum(null);
        return;
      }
      if (selectedArtist) {
        setSelectedArtist(null);
        return;
      }
      if (selectedFolder) {
        setSelectedFolder(null);
        return;
      }
      if (activeTab !== 'home') {
        setActiveTab('home');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [
    isAssistantOpen,
    setAssistantOpen,
    isQueueOpen,
    setQueueOpen,
    isFullPlayerOpen,
    closeFullPlayer,
    isCreateModalOpen,
    setCreateModalOpen,
    addTrackModalTrack,
    setAddTrackModalTrack,
    isPermissionModalOpen,
    setPermissionModalOpen,
    activePlaylist,
    setActivePlaylist,
    selectedAlbum,
    setSelectedAlbum,
    selectedArtist,
    setSelectedArtist,
    selectedFolder,
    setSelectedFolder,
    activeTab,
    setActiveTab,
  ]);
}
