/**
 * Persistent Storage Layer using IndexedDB
 * Indexes tracks, playlists, favorites, history, playback positions, and settings.
 * Supports storing audio blobs locally for true offline persistence.
 *
 * Schema versioning
 * ──────────────────────────────────────────────────────────────────────
 * v1 — initial: tracks, playlists, keyval.
 * v2 — added indices on the tracks store (no structural change).
 * v3 — added `playHistory` object store for per-event play log (used by
 *      smart recommendations). Migration is additive; existing data is
 *      untouched. New migrations should be added as a new branch in
 *      `migrate()` below — never edit an old branch in place.
 */

import { Track, Playlist, UserSettings } from '../types';

const DB_NAME = 'LocalMusicPlayerDB';
const DB_VERSION = 3;

const defaultSettings: UserSettings = {
  theme: 'dark',
  rememberPosition: true,
  gaplessPlayback: false,
  normalizeVolume: false,
  audioVisualizerEnabled: true,
  autoScanOnLaunch: true,
  deviceFrameMode: false,
};

/**
 * A single play event. Stored in the `playHistory` store (v3+) so the
 * recommendation engine can read it without re-deriving from tracks.
 */
export interface PlayHistoryEntry {
  id?: number; // autoIncrement
  trackId: string;
  playedAt: number;
}

export class StorageService {
  private static dbPromise: Promise<IDBDatabase> | null = null;

  static async getDB(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;

    this.dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        const oldVersion = event.oldVersion;
        StorageService.migrate(db, oldVersion);
      };

      request.onsuccess = (event) => {
        resolve((event.target as IDBOpenDBRequest).result);
      };

      request.onerror = (event) => {
        console.error('[StorageService] IndexedDB open error:', (event.target as IDBOpenDBRequest).error);
        reject((event.target as IDBOpenDBRequest).error);
      };

      // If the connection is later closed (browser GC, manual close, etc.)
      // allow a fresh open on the next call.
      request.onblocked = () => {
        console.warn('[StorageService] IndexedDB open blocked by another connection.');
      };
    });

    return this.dbPromise;
  }

  /**
   * Sequential migrations. Each branch is responsible for going from
   * `oldVersion` (or earlier) up to the next version. Always run them in
   * order; never assume a fresh install (oldVersion can be 0).
   */
  private static migrate(db: IDBDatabase, oldVersion: number): void {
    // v1: tracks, playlists, keyval.
    if (oldVersion < 1) {
      const trackStore = db.createObjectStore('tracks', { keyPath: 'id' });
      trackStore.createIndex('title', 'title', { unique: false });
      trackStore.createIndex('artist', 'artist', { unique: false });
      trackStore.createIndex('album', 'album', { unique: false });
      trackStore.createIndex('genre', 'genre', { unique: false });
      trackStore.createIndex('isFavorite', 'isFavorite', { unique: false });
      trackStore.createIndex('lastPlayedAt', 'lastPlayedAt', { unique: false });
      trackStore.createIndex('playCount', 'playCount', { unique: false });
      trackStore.createIndex('dateAdded', 'dateAdded', { unique: false });

      const playlistStore = db.createObjectStore('playlists', { keyPath: 'id' });
      playlistStore.createIndex('name', 'name', { unique: false });

      db.createObjectStore('keyval', { keyPath: 'key' });
    }

    // v2: same shape, no schema change. Reserved for future index additions.

    // v3: playHistory store for per-event play log.
    if (oldVersion < 3) {
      if (!db.objectStoreNames.contains('playHistory')) {
        const store = db.createObjectStore('playHistory', {
          keyPath: 'id',
          autoIncrement: true,
        });
        store.createIndex('trackId', 'trackId', { unique: false });
        store.createIndex('playedAt', 'playedAt', { unique: false });
      }
    }
  }

  // --- Track Storage ---

  static async getAllTracks(): Promise<Track[]> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('tracks', 'readonly');
      const store = tx.objectStore('tracks');
      const request = store.getAll();

      request.onsuccess = () => {
        const tracks: Track[] = request.result || [];
        // Reconstruct blob ObjectURLs for playback if blob was saved
        const reconstructed = tracks.map((t) => {
          if (t.fileBlob) {
            try {
              t.uri = URL.createObjectURL(t.fileBlob);
            } catch (e) {
              console.warn(`[StorageService] Could not recreate object URL for ${t.id}`, e);
            }
          }
          return t;
        });
        resolve(reconstructed);
      };

      request.onerror = () => reject(request.error);
    });
  }

  static async getTrack(id: string): Promise<Track | null> {
    const db = await this.getDB();
    return new Promise((resolve) => {
      const tx = db.transaction('tracks', 'readonly');
      const store = tx.objectStore('tracks');
      const request = store.get(id);

      request.onsuccess = () => {
        const track: Track | undefined = request.result;
        if (!track) {
          resolve(null);
          return;
        }
        if (track.fileBlob && !track.uri) {
          track.uri = URL.createObjectURL(track.fileBlob);
        }
        resolve(track);
      };

      request.onerror = () => resolve(null);
    });
  }

  static async saveTrack(track: Track): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('tracks', 'readwrite');
      const store = tx.objectStore('tracks');
      const request = store.put(track);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  static async saveTracks(tracks: Track[]): Promise<void> {
    if (!tracks.length) return;
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('tracks', 'readwrite');
      const store = tx.objectStore('tracks');

      tracks.forEach((track) => store.put(track));

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  static async deleteTrack(id: string): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('tracks', 'readwrite');
      const store = tx.objectStore('tracks');
      const request = store.delete(id);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  static async toggleFavorite(id: string): Promise<boolean> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('tracks', 'readwrite');
      const store = tx.objectStore('tracks');
      const getReq = store.get(id);

      getReq.onsuccess = () => {
        const track: Track = getReq.result;
        if (!track) {
          resolve(false);
          return;
        }
        track.isFavorite = !track.isFavorite;
        store.put(track);
        resolve(track.isFavorite);
      };

      getReq.onerror = () => reject(getReq.error);
    });
  }

  static async recordPlay(id: string): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve) => {
      const tx = db.transaction(['tracks', 'playHistory'], 'readwrite');
      const tracks = tx.objectStore('tracks');
      const history = tx.objectStore('playHistory');
      const getReq = tracks.get(id);

      getReq.onsuccess = () => {
        const track: Track = getReq.result;
        if (track) {
          track.playCount = (track.playCount || 0) + 1;
          track.lastPlayedAt = Date.now();
          tracks.put(track);
        }
        // Mirror to the per-event history log (v3+).
        try {
          history.add({ trackId: id, playedAt: Date.now() } satisfies PlayHistoryEntry);
        } catch {
          /* playHistory may not exist on very old databases mid-upgrade */
        }
        resolve();
      };

      getReq.onerror = () => resolve(); // Non-blocking
    });
  }

  // --- Play history (v3+) ---

  static async getRecentPlays(limit: number = 50): Promise<PlayHistoryEntry[]> {
    const db = await this.getDB();
    if (!db.objectStoreNames.contains('playHistory')) return [];
    return new Promise((resolve) => {
      const tx = db.transaction('playHistory', 'readonly');
      const store = tx.objectStore('playHistory');
      const index = store.index('playedAt');
      const req = index.openCursor(null, 'prev');
      const out: PlayHistoryEntry[] = [];
      req.onsuccess = () => {
        const cursor = req.result;
        if (cursor && out.length < limit) {
          out.push(cursor.value as PlayHistoryEntry);
          cursor.continue();
        } else {
          resolve(out);
        }
      };
      req.onerror = () => resolve([]);
    });
  }

  static async clearPlayHistory(): Promise<void> {
    const db = await this.getDB();
    if (!db.objectStoreNames.contains('playHistory')) return;
    return new Promise((resolve, reject) => {
      const tx = db.transaction('playHistory', 'readwrite');
      const store = tx.objectStore('playHistory');
      const req = store.clear();
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  // --- Playlist Storage ---

  static async getPlaylists(): Promise<Playlist[]> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('playlists', 'readonly');
      const store = tx.objectStore('playlists');
      const request = store.getAll();

      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  }

  static async savePlaylist(playlist: Playlist): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('playlists', 'readwrite');
      const store = tx.objectStore('playlists');
      const request = store.put(playlist);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  static async deletePlaylist(id: string): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('playlists', 'readwrite');
      const store = tx.objectStore('playlists');
      const request = store.delete(id);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // --- Settings & State Storage ---

  static async getSettings(): Promise<UserSettings> {
    const db = await this.getDB();
    return new Promise((resolve) => {
      const tx = db.transaction('keyval', 'readonly');
      const store = tx.objectStore('keyval');
      const request = store.get('userSettings');

      request.onsuccess = () => {
        resolve(request.result ? { ...defaultSettings, ...request.result.value } : defaultSettings);
      };

      request.onerror = () => resolve(defaultSettings);
    });
  }

  static async getUserSettings(): Promise<UserSettings> {
    return this.getSettings();
  }

  static async saveSettings(settings: UserSettings): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('keyval', 'readwrite');
      const store = tx.objectStore('keyval');
      const request = store.put({ key: 'userSettings', value: settings });

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  static async saveUserSettings(settings: UserSettings): Promise<void> {
    return this.saveSettings(settings);
  }

  static async getLastPlayback(): Promise<{
    currentTrackId: string | null;
    position: number;
    queueIds: string[];
    queueIndex: number;
  } | null> {
    const db = await this.getDB();
    return new Promise((resolve) => {
      const tx = db.transaction('keyval', 'readonly');
      const store = tx.objectStore('keyval');
      const request = store.get('lastPlayback');

      request.onsuccess = () => {
        resolve(request.result ? request.result.value : null);
      };

      request.onerror = () => resolve(null);
    });
  }

  static async saveLastPlayback(data: {
    currentTrackId: string | null;
    position: number;
    queueIds: string[];
    queueIndex: number;
  }): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('keyval', 'readwrite');
      const store = tx.objectStore('keyval');
      const request = store.put({ key: 'lastPlayback', value: data });

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  static async clearAll(): Promise<void> {
    return this.clearAllData();
  }

  static async clearAllData(): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const stores: string[] = ['tracks', 'playlists', 'keyval'];
      if (db.objectStoreNames.contains('playHistory')) stores.push('playHistory');
      const tx = db.transaction(stores, 'readwrite');
      stores.forEach((name) => tx.objectStore(name).clear());

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
}
