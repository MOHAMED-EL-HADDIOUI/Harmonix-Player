/**
 * Core normalized data models for Harmonix Player
 */

export interface Track {
  id: string;
  uri: string;
  title: string;
  artist: string;
  album: string;
  albumArtist?: string;
  genre?: string;
  year?: number;
  trackNumber?: number;
  duration: number; // Duration in seconds
  artworkUri?: string;
  format?: string; // 'mp3' | 'flac' | 'wav' | 'm4a' | 'ogg' | 'opus'
  fileSize?: number; // In bytes
  folder?: string;
  dateAdded: number; // Timestamp ms
  playCount: number;
  lastPlayedAt?: number;
  isFavorite: boolean;
  // Local file reference when available in browser
  fileBlob?: Blob | File;
  fileName?: string;
}

export interface PlayerState {
  currentTrack: Track | null;
  queue: Track[];
  queueIndex: number;
  isPlaying: boolean;
  position: number; // Current playback time in seconds
  duration: number; // Total duration in seconds
  shuffle: boolean;
  repeatMode: 'off' | 'one' | 'all';
  volume: number; // 0.0 to 1.0
  isMuted: boolean;
  playbackRate: number; // 0.75, 1.0, 1.25, 1.5, 2.0
  sleepTimerEnd: number | null; // Timestamp ms or null
}

export interface Playlist {
  id: string;
  name: string;
  description?: string;
  createdAt: number;
  updatedAt: number;
  trackIds: string[];
  coverArtwork?: string;
}

export interface Album {
  id: string;
  name: string;
  artist: string;
  artworkUri?: string;
  year?: number;
  trackCount: number;
  tracks: Track[];
}

export interface Artist {
  id: string;
  name: string;
  trackCount: number;
  albumCount: number;
  artworkUri?: string;
  albums: string[];
  tracks: Track[];
}

export interface FolderNode {
  name: string;
  path: string;
  tracks: Track[];
  subfolders: Record<string, FolderNode>;
}

export type NavigationTab = 'home' | 'library' | 'playlists' | 'favorites' | 'settings';

export type LibrarySubTab = 'songs' | 'albums' | 'artists' | 'genres' | 'folders';

export type SortOption = 'title' | 'artist' | 'album' | 'dateAdded' | 'duration' | 'playCount';
export type SortDirection = 'asc' | 'desc';

export interface UserSettings {
  theme: 'dark' | 'light' | 'amoled';
  rememberPosition: boolean;
  gaplessPlayback: boolean;
  normalizeVolume: boolean;
  audioVisualizerEnabled: boolean;
  autoScanOnLaunch: boolean;
  deviceFrameMode: boolean;
}
