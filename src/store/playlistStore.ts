/**
 * Playlist State Store (Zustand)
 * Manages playlist creation, updating, track reordering, and persistence.
 */

import { create } from 'zustand';
import { Playlist, Track } from '../types';
import { StorageService } from '../services/StorageService';

interface PlaylistStore {
  playlists: Playlist[];
  activePlaylist: Playlist | null;
  isCreateModalOpen: boolean;
  addTrackModalTrack: Track | null;

  loadPlaylists: () => Promise<void>;
  createPlaylist: (name: string, description?: string) => Promise<Playlist>;
  deletePlaylist: (id: string) => Promise<void>;
  renamePlaylist: (id: string, newName: string) => Promise<void>;
  addTrackToPlaylist: (playlistId: string, trackId: string) => Promise<void>;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => Promise<void>;
  reorderPlaylistTracks: (playlistId: string, fromIndex: number, toIndex: number) => Promise<void>;
  setActivePlaylist: (playlist: Playlist | null) => void;
  setCreateModalOpen: (open: boolean) => void;
  setAddTrackModalTrack: (track: Track | null) => void;
}

export const usePlaylistStore = create<PlaylistStore>((set, get) => ({
  playlists: [],
  activePlaylist: null,
  isCreateModalOpen: false,
  addTrackModalTrack: null,

  loadPlaylists: async () => {
    try {
      const stored = await StorageService.getPlaylists();
      if (!stored || stored.length === 0) {
        // Create an initial default playlist
        const initialPlaylist: Playlist = {
          id: `pl_${Date.now()}`,
          name: 'Favorites & Road Trip',
          description: 'Best local collection tracks',
          createdAt: Date.now(),
          updatedAt: Date.now(),
          trackIds: ['starter_1', 'starter_2'],
        };
        await StorageService.savePlaylist(initialPlaylist);
        set({ playlists: [initialPlaylist] });
      } else {
        set({ playlists: stored });
      }
    } catch (err) {
      console.error('[PlaylistStore] Error loading playlists:', err);
    }
  },

  createPlaylist: async (name: string, description?: string) => {
    const newPlaylist: Playlist = {
      id: `pl_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: name.trim() || 'Untitled Playlist',
      description: description?.trim(),
      createdAt: Date.now(),
      updatedAt: Date.now(),
      trackIds: [],
    };

    await StorageService.savePlaylist(newPlaylist);
    set((state) => ({
      playlists: [newPlaylist, ...state.playlists],
      isCreateModalOpen: false,
    }));
    return newPlaylist;
  },

  deletePlaylist: async (id: string) => {
    await StorageService.deletePlaylist(id);
    set((state) => ({
      playlists: state.playlists.filter((p) => p.id !== id),
      activePlaylist: state.activePlaylist?.id === id ? null : state.activePlaylist,
    }));
  },

  renamePlaylist: async (id: string, newName: string) => {
    const playlist = get().playlists.find((p) => p.id === id);
    if (!playlist) return;

    const updated: Playlist = {
      ...playlist,
      name: newName.trim() || playlist.name,
      updatedAt: Date.now(),
    };

    await StorageService.savePlaylist(updated);
    set((state) => ({
      playlists: state.playlists.map((p) => (p.id === id ? updated : p)),
      activePlaylist: state.activePlaylist?.id === id ? updated : state.activePlaylist,
    }));
  },

  addTrackToPlaylist: async (playlistId: string, trackId: string) => {
    const playlist = get().playlists.find((p) => p.id === playlistId);
    if (!playlist || playlist.trackIds.includes(trackId)) return;

    const updated: Playlist = {
      ...playlist,
      trackIds: [...playlist.trackIds, trackId],
      updatedAt: Date.now(),
    };

    await StorageService.savePlaylist(updated);
    set((state) => ({
      playlists: state.playlists.map((p) => (p.id === playlistId ? updated : p)),
      activePlaylist: state.activePlaylist?.id === playlistId ? updated : state.activePlaylist,
    }));
  },

  removeTrackFromPlaylist: async (playlistId: string, trackId: string) => {
    const playlist = get().playlists.find((p) => p.id === playlistId);
    if (!playlist) return;

    const updated: Playlist = {
      ...playlist,
      trackIds: playlist.trackIds.filter((id) => id !== trackId),
      updatedAt: Date.now(),
    };

    await StorageService.savePlaylist(updated);
    set((state) => ({
      playlists: state.playlists.map((p) => (p.id === playlistId ? updated : p)),
      activePlaylist: state.activePlaylist?.id === playlistId ? updated : state.activePlaylist,
    }));
  },

  reorderPlaylistTracks: async (playlistId: string, fromIndex: number, toIndex: number) => {
    const playlist = get().playlists.find((p) => p.id === playlistId);
    if (!playlist) return;

    const newTrackIds = [...playlist.trackIds];
    const [moved] = newTrackIds.splice(fromIndex, 1);
    newTrackIds.splice(toIndex, 0, moved);

    const updated: Playlist = {
      ...playlist,
      trackIds: newTrackIds,
      updatedAt: Date.now(),
    };

    await StorageService.savePlaylist(updated);
    set((state) => ({
      playlists: state.playlists.map((p) => (p.id === playlistId ? updated : p)),
      activePlaylist: state.activePlaylist?.id === playlistId ? updated : state.activePlaylist,
    }));
  },

  setActivePlaylist: (playlist: Playlist | null) => set({ activePlaylist: playlist }),
  setCreateModalOpen: (open: boolean) => set({ isCreateModalOpen: open }),
  setAddTrackModalTrack: (track: Track | null) => set({ addTrackModalTrack: track }),
}));
