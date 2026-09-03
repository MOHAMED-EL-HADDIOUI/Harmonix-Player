/**
 * Music Library State Store (Zustand)
 * Indexes songs, albums, artists, genres, folders, and handles scanning.
 */

import { create } from 'zustand';
import {
  Track,
  Album,
  Artist,
  NavigationTab,
  LibrarySubTab,
  SortOption,
  SortDirection,
  UserSettings,
} from '../types';
import { StorageService } from '../services/StorageService';
import { MediaScanner } from '../services/MediaScanner';

interface LibraryStore {
  tracks: Track[];
  settings: UserSettings;
  isLoading: boolean;
  isScanning: boolean;
  scanProgress: { current: number; total: number; fileName: string } | null;
  scanErrors: string[];
  searchQuery: string;
  searchMode: boolean;
  activeTab: NavigationTab;
  librarySubTab: LibrarySubTab;
  sortOption: SortOption;
  sortDirection: SortDirection;
  isPermissionModalOpen: boolean;

  // Selected drill-down views
  selectedAlbum: Album | null;
  selectedArtist: Artist | null;
  selectedFolder: string | null;

  // Actions
  initLibrary: () => Promise<void>;
  updateSettings: (partial: Partial<UserSettings>) => Promise<void>;
  addStarterTracks: () => Promise<void>;
  scanWithPicker: () => Promise<void>;
  scanFiles: (files: FileList | File[]) => Promise<void>;
  toggleFavorite: (trackId: string) => Promise<void>;
  deleteTrack: (trackId: string) => Promise<void>;
  setSearchQuery: (q: string) => void;
  setSearchMode: (on: boolean) => void;
  setActiveTab: (tab: NavigationTab) => void;
  setLibrarySubTab: (subTab: LibrarySubTab) => void;
  setSort: (option: SortOption, direction?: SortDirection) => void;
  setSelectedAlbum: (album: Album | null) => void;
  setSelectedArtist: (artist: Artist | null) => void;
  setSelectedFolder: (folder: string | null) => void;
  setPermissionModalOpen: (open: boolean) => void;
  rescanLibrary: () => Promise<void>;
  resetLibrary: () => Promise<void>;

  // Computed helper getters
  getAlbums: () => Album[];
  getArtists: () => Artist[];
  getGenres: () => { name: string; count: number }[];
  getFolders: () => { name: string; count: number; tracks: Track[] }[];
  getFavorites: () => Track[];
  getRecentlyPlayed: () => Track[];
  getRecentlyAdded: () => Track[];
  getMostPlayed: () => Track[];
  getSortedFilteredTracks: () => Track[];
}

// Module-level caches to guarantee referential stability for getSnapshot
let cachedTracksRef: Track[] | null = null;
let cachedAlbums: Album[] | null = null;
let cachedArtists: Artist[] | null = null;
let cachedGenres: { name: string; count: number }[] | null = null;
let cachedFolders: { name: string; count: number; tracks: Track[] }[] | null = null;
let cachedFavorites: Track[] | null = null;
let cachedRecentlyPlayed: Track[] | null = null;
let cachedRecentlyAdded: Track[] | null = null;
let cachedMostPlayed: Track[] | null = null;

let cachedFilterKey = '';
let cachedFilteredTracks: Track[] | null = null;

const ensureTrackCacheValid = (currentTracks: Track[]) => {
  if (currentTracks !== cachedTracksRef) {
    cachedTracksRef = currentTracks;
    cachedAlbums = null;
    cachedArtists = null;
    cachedGenres = null;
    cachedFolders = null;
    cachedFavorites = null;
    cachedRecentlyPlayed = null;
    cachedRecentlyAdded = null;
    cachedMostPlayed = null;
    cachedFilteredTracks = null;
    cachedFilterKey = '';
  }
};

export const useLibraryStore = create<LibraryStore>((set, get) => ({
  tracks: [],
  isLoading: true,
  isScanning: false,
  scanProgress: null,
  scanErrors: [],
  searchQuery: '',
  searchMode: false,
  activeTab: 'home',
  librarySubTab: 'songs',
  sortOption: 'title',
  sortDirection: 'asc',
  isPermissionModalOpen: false,
  selectedAlbum: null,
  selectedArtist: null,
  selectedFolder: null,
  settings: {
    theme: 'dark',
    rememberPosition: true,
    gaplessPlayback: true,
    normalizeVolume: false,
    audioVisualizerEnabled: true,
    autoScanOnLaunch: false,
    deviceFrameMode: false,
  },

  initLibrary: async () => {
    set({ isLoading: true });
    try {
      let storedTracks = await StorageService.getAllTracks();
      const userSettings = await StorageService.getUserSettings();

      // If empty on first launch, load initial starter offline tracks
      if (!storedTracks || storedTracks.length === 0) {
        const starter = await MediaScanner.generateInitialStarterLibrary();
        await StorageService.saveTracks(starter);
        storedTracks = starter;
      }

      set({
        tracks: storedTracks,
        settings: userSettings,
        isLoading: false,
      });
    } catch (err) {
      console.error('[LibraryStore] Failed to initialize library:', err);
      set({ isLoading: false });
    }
  },

  updateSettings: async (partial: Partial<UserSettings>) => {
    const updated = { ...get().settings, ...partial };
    await StorageService.saveUserSettings(updated);
    set({ settings: updated });
  },

  addStarterTracks: async () => {
    set({ isScanning: true, scanProgress: { current: 1, total: 3, fileName: 'Synthesizing offline audio samples...' } });
    try {
      const samples = await MediaScanner.generateInitialStarterLibrary();
      await StorageService.saveTracks(samples);
      const existing = get().tracks;
      const trackMap = new Map<string, Track>();
      existing.forEach((t) => trackMap.set(t.id, t));
      samples.forEach((s) => trackMap.set(s.id, s));
      set({ tracks: Array.from(trackMap.values()), isScanning: false, scanProgress: null });
    } catch (err) {
      console.error('[LibraryStore] Error adding sample tracks:', err);
      set({ isScanning: false, scanProgress: null });
    }
  },

  scanWithPicker: async () => {
    set({ isScanning: true, scanProgress: { current: 0, total: 0, fileName: 'Opening directory picker...' }, scanErrors: [] });
    try {
      const { tracks: newTracks, errors } = await MediaScanner.scanWithDirectoryPicker(
        (current, total, fileName) => {
          set({ scanProgress: { current, total, fileName } });
        }
      );

      if (newTracks.length > 0) {
        await StorageService.saveTracks(newTracks);
        // Combine with existing tracks avoiding duplicates by ID/path
        const existing = get().tracks;
        const trackMap = new Map<string, Track>();
        existing.forEach((t) => trackMap.set(t.fileName || t.title + t.artist, t));
        newTracks.forEach((t) => trackMap.set(t.fileName || t.title + t.artist, t));

        set({ tracks: Array.from(trackMap.values()), isScanning: false, scanProgress: null, scanErrors: errors });
      } else {
        set({ isScanning: false, scanProgress: null, scanErrors: errors });
      }
    } catch (err: unknown) {
      if ((err as Error).name !== 'AbortError') {
        console.error('[LibraryStore] Scan directory error:', err);
      }
      set({ isScanning: false, scanProgress: null });
    }
  },

  scanFiles: async (files: FileList | File[]) => {
    set({ isScanning: true, scanProgress: { current: 0, total: files.length, fileName: 'Reading audio files...' }, scanErrors: [] });
    try {
      const { tracks: newTracks, errors } = await MediaScanner.scanFiles(
        files,
        (current, total, fileName) => {
          set({ scanProgress: { current, total, fileName } });
        }
      );

      if (newTracks.length > 0) {
        await StorageService.saveTracks(newTracks);
        const existing = get().tracks;
        const trackMap = new Map<string, Track>();
        existing.forEach((t) => trackMap.set(t.fileName || t.title + t.artist, t));
        newTracks.forEach((t) => trackMap.set(t.fileName || t.title + t.artist, t));

        set({ tracks: Array.from(trackMap.values()), isScanning: false, scanProgress: null, scanErrors: errors });
      } else {
        set({ isScanning: false, scanProgress: null, scanErrors: errors });
      }
    } catch (err) {
      console.error('[LibraryStore] Scan files error:', err);
      set({ isScanning: false, scanProgress: null });
    }
  },

  toggleFavorite: async (trackId: string) => {
    try {
      const isFav = await StorageService.toggleFavorite(trackId);
      set((state) => ({
        tracks: state.tracks.map((t) => (t.id === trackId ? { ...t, isFavorite: isFav } : t)),
      }));
    } catch (err) {
      console.error('[LibraryStore] Toggle favorite error:', err);
    }
  },

  deleteTrack: async (trackId: string) => {
    try {
      await StorageService.deleteTrack(trackId);
      set((state) => ({
        tracks: state.tracks.filter((t) => t.id !== trackId),
      }));
    } catch (err) {
      console.error('[LibraryStore] Delete track error:', err);
    }
  },

  setSearchQuery: (q: string) => {
    set({ searchQuery: q, searchMode: q.trim().length > 0 });
  },

  setSearchMode: (on: boolean) => {
    set({ searchMode: on, searchQuery: on ? get().searchQuery : '' });
  },

  setActiveTab: (tab: NavigationTab) => {
    set({ activeTab: tab, selectedAlbum: null, selectedArtist: null, selectedFolder: null, searchMode: false, searchQuery: '' });
  },

  setLibrarySubTab: (subTab: LibrarySubTab) => {
    set({ librarySubTab: subTab, selectedAlbum: null, selectedArtist: null, selectedFolder: null, searchMode: false, searchQuery: '' });
  },

  setSort: (option: SortOption, direction?: SortDirection) => {
    set((state) => {
      const nextDir = direction || (state.sortOption === option && state.sortDirection === 'asc' ? 'desc' : 'asc');
      return { sortOption: option, sortDirection: nextDir };
    });
  },

  setSelectedAlbum: (album: Album | null) => set({ selectedAlbum: album }),
  setSelectedArtist: (artist: Artist | null) => set({ selectedArtist: artist }),
  setSelectedFolder: (folder: string | null) => set({ selectedFolder: folder }),
  setPermissionModalOpen: (open: boolean) => set({ isPermissionModalOpen: open }),

  rescanLibrary: async () => {
    await get().scanWithPicker();
  },

  resetLibrary: async () => {
    await StorageService.clearAllData();
    const starter = await MediaScanner.generateInitialStarterLibrary();
    await StorageService.saveTracks(starter);
    set({ tracks: starter, selectedAlbum: null, selectedArtist: null, selectedFolder: null });
  },

  // Computed helper getters (cached for referential stability)
  getAlbums: () => {
    const { tracks } = get();
    ensureTrackCacheValid(tracks);
    if (cachedAlbums) return cachedAlbums;

    const albumMap = new Map<string, Album>();

    tracks.forEach((track) => {
      const albumKey = `${track.album || 'Unknown Album'}___${track.artist || 'Unknown Artist'}`;
      if (!albumMap.has(albumKey)) {
        albumMap.set(albumKey, {
          id: `album_${albumKey}`,
          name: track.album || 'Unknown Album',
          artist: track.albumArtist || track.artist || 'Unknown Artist',
          artworkUri: track.artworkUri,
          year: track.year,
          trackCount: 0,
          tracks: [],
        });
      }
      const album = albumMap.get(albumKey)!;
      album.trackCount += 1;
      album.tracks.push(track);
      if (!album.artworkUri && track.artworkUri) {
        album.artworkUri = track.artworkUri;
      }
    });

    cachedAlbums = Array.from(albumMap.values()).sort((a, b) => a.name.localeCompare(b.name));
    return cachedAlbums;
  },

  getArtists: () => {
    const { tracks } = get();
    ensureTrackCacheValid(tracks);
    if (cachedArtists) return cachedArtists;

    const artistMap = new Map<string, Artist>();

    tracks.forEach((track) => {
      const artistName = track.artist || 'Unknown Artist';
      if (!artistMap.has(artistName)) {
        artistMap.set(artistName, {
          id: `artist_${artistName}`,
          name: artistName,
          trackCount: 0,
          albumCount: 0,
          artworkUri: track.artworkUri,
          albums: [],
          tracks: [],
        });
      }
      const artist = artistMap.get(artistName)!;
      artist.trackCount += 1;
      artist.tracks.push(track);
      if (!artist.artworkUri && track.artworkUri) {
        artist.artworkUri = track.artworkUri;
      }
      if (track.album && !artist.albums.includes(track.album)) {
        artist.albums.push(track.album);
        artist.albumCount += 1;
      }
    });

    cachedArtists = Array.from(artistMap.values()).sort((a, b) => a.name.localeCompare(b.name));
    return cachedArtists;
  },

  getGenres: () => {
    const { tracks } = get();
    ensureTrackCacheValid(tracks);
    if (cachedGenres) return cachedGenres;

    const map = new Map<string, number>();

    tracks.forEach((t) => {
      const g = t.genre || 'Music';
      map.set(g, (map.get(g) || 0) + 1);
    });

    cachedGenres = Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
    return cachedGenres;
  },

  getFolders: () => {
    const { tracks } = get();
    ensureTrackCacheValid(tracks);
    if (cachedFolders) return cachedFolders;

    const map = new Map<string, Track[]>();

    tracks.forEach((t) => {
      const f = t.folder || 'Music';
      if (!map.has(f)) map.set(f, []);
      map.get(f)!.push(t);
    });

    cachedFolders = Array.from(map.entries()).map(([name, folderTracks]) => ({
      name,
      count: folderTracks.length,
      tracks: folderTracks,
    }));
    return cachedFolders;
  },

  getFavorites: () => {
    const { tracks } = get();
    ensureTrackCacheValid(tracks);
    if (cachedFavorites) return cachedFavorites;
    cachedFavorites = tracks.filter((t) => t.isFavorite);
    return cachedFavorites;
  },

  getRecentlyPlayed: () => {
    const { tracks } = get();
    ensureTrackCacheValid(tracks);
    if (cachedRecentlyPlayed) return cachedRecentlyPlayed;
    cachedRecentlyPlayed = tracks
      .filter((t) => !!t.lastPlayedAt)
      .sort((a, b) => (b.lastPlayedAt || 0) - (a.lastPlayedAt || 0))
      .slice(0, 15);
    return cachedRecentlyPlayed;
  },

  getRecentlyAdded: () => {
    const { tracks } = get();
    ensureTrackCacheValid(tracks);
    if (cachedRecentlyAdded) return cachedRecentlyAdded;
    cachedRecentlyAdded = [...tracks].sort((a, b) => b.dateAdded - a.dateAdded).slice(0, 15);
    return cachedRecentlyAdded;
  },

  getMostPlayed: () => {
    const { tracks } = get();
    ensureTrackCacheValid(tracks);
    if (cachedMostPlayed) return cachedMostPlayed;
    cachedMostPlayed = tracks
      .filter((t) => t.playCount > 0)
      .sort((a, b) => b.playCount - a.playCount)
      .slice(0, 15);
    return cachedMostPlayed;
  },

  getSortedFilteredTracks: () => {
    const { tracks, searchQuery, sortOption, sortDirection } = get();
    ensureTrackCacheValid(tracks);

    const filterKey = `${tracks.length}_${searchQuery}_${sortOption}_${sortDirection}`;
    if (cachedFilteredTracks && cachedFilterKey === filterKey) {
      return cachedFilteredTracks;
    }

    let filtered = tracks;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      filtered = tracks.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.artist.toLowerCase().includes(q) ||
          t.album.toLowerCase().includes(q) ||
          (t.genre && t.genre.toLowerCase().includes(q)) ||
          (t.folder && t.folder.toLowerCase().includes(q))
      );
    }

    const mult = sortDirection === 'asc' ? 1 : -1;
    const sorted = [...filtered].sort((a, b) => {
      switch (sortOption) {
        case 'title':
          return mult * a.title.localeCompare(b.title);
        case 'artist':
          return mult * a.artist.localeCompare(b.artist);
        case 'album':
          return mult * a.album.localeCompare(b.album);
        case 'duration':
          return mult * (a.duration - b.duration);
        case 'playCount':
          return mult * (a.playCount - b.playCount);
        case 'dateAdded':
        default:
          return mult * (a.dateAdded - b.dateAdded);
      }
    });

    cachedFilterKey = filterKey;
    cachedFilteredTracks = sorted;
    return sorted;
  },
}));
