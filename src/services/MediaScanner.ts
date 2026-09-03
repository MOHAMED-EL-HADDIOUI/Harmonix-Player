/**
 * Media Scanner Service
 * Scans local storage for audio files (MP3, WAV, FLAC, M4A, OGG, OPUS)
 * using the File System Access API, directory input, and drag-and-drop.
 */

import { Track } from '../types';
import { MetadataService } from './MetadataService';
import { synthesizeTrackAudio } from '../utils/audioSynthesizer';

export type ScanProgressCallback = (current: number, total: number, fileName: string) => void;

export type PermissionStatus = 'prompt' | 'granted' | 'denied' | 'permanently_denied';

export class MediaScanner {
  private static permissionStatus: PermissionStatus = 'prompt';

  static getPermissionStatus(): PermissionStatus {
    const saved = localStorage.getItem('music_player_permission_status') as PermissionStatus;
    if (saved) {
      this.permissionStatus = saved;
    }
    return this.permissionStatus;
  }

  static setPermissionStatus(status: PermissionStatus) {
    this.permissionStatus = status;
    localStorage.setItem('music_player_permission_status', status);
  }

  /**
   * Scans a directory using the File System Access API (showDirectoryPicker)
   */
  static async scanWithDirectoryPicker(
    onProgress?: ScanProgressCallback
  ): Promise<{ tracks: Track[]; errors: string[] }> {
    if (!('showDirectoryPicker' in window)) {
      throw new Error('Directory Picker is not supported in this browser. Please use file selection.');
    }

    try {
      // Prompt user to pick directory
      const dirHandle = await (window as unknown as {
        showDirectoryPicker: (options?: { mode?: 'read' | 'readwrite' }) => Promise<FileSystemDirectoryHandle>;
      }).showDirectoryPicker({ mode: 'read' });

      this.setPermissionStatus('granted');

      const audioFiles: { file: File; path: string; folder: string }[] = [];
      await this.readDirectoryRecursive(dirHandle, dirHandle.name, audioFiles);

      const tracks: Track[] = [];
      const errors: string[] = [];

      for (let i = 0; i < audioFiles.length; i++) {
        const item = audioFiles[i];
        if (onProgress) {
          onProgress(i + 1, audioFiles.length, item.file.name);
        }

        try {
          const track = await MetadataService.extractMetadata(item.file, {
            path: item.path,
            folder: item.folder,
          });
          tracks.push(track);
        } catch (err) {
          console.warn(`[MediaScanner] Failed to process ${item.file.name}:`, err);
          errors.push(item.file.name);
        }
      }

      return { tracks, errors };
    } catch (err: unknown) {
      if ((err as Error).name === 'AbortError') {
        return { tracks: [], errors: [] };
      }
      this.setPermissionStatus('denied');
      throw err;
    }
  }

  private static async readDirectoryRecursive(
    dirHandle: FileSystemDirectoryHandle,
    currentPath: string,
    results: { file: File; path: string; folder: string }[]
  ) {
    const handle = dirHandle as FileSystemDirectoryHandle & {
      values(): AsyncIterableIterator<FileSystemHandle>;
    };
    for await (const entry of handle.values()) {
      if (entry.kind === 'file') {
        const fileName = entry.name.toLowerCase();
        if (this.isAudioFile(fileName)) {
          try {
            const file = await (entry as FileSystemFileHandle).getFile();
            results.push({
              file,
              path: `${currentPath}/${entry.name}`,
              folder: dirHandle.name,
            });
          } catch (e) {
            console.warn(`[MediaScanner] Could not read file ${entry.name}`, e);
          }
        }
      } else if (entry.kind === 'directory') {
        // Skip hidden or system folders
        if (!entry.name.startsWith('.') && !['node_modules', 'System Volume Information'].includes(entry.name)) {
          await this.readDirectoryRecursive(
            entry as FileSystemDirectoryHandle,
            `${currentPath}/${entry.name}`,
            results
          );
        }
      }
    }
  }

  /**
   * Scans an array or FileList of Files (from <input type="file" webkitdirectory> or Drag & Drop)
   */
  static async scanFiles(
    files: FileList | File[],
    onProgress?: ScanProgressCallback
  ): Promise<{ tracks: Track[]; errors: string[] }> {
    const fileArray = Array.from(files).filter((f) => this.isAudioFile(f.name.toLowerCase()));
    const tracks: Track[] = [];
    const errors: string[] = [];

    this.setPermissionStatus('granted');

    for (let i = 0; i < fileArray.length; i++) {
      const file = fileArray[i];
      if (onProgress) {
        onProgress(i + 1, fileArray.length, file.name);
      }

      try {
        const relativePath = (file as unknown as { webkitRelativePath?: string }).webkitRelativePath || file.name;
        const folder = MetadataService.extractFolderFromPath(relativePath);
        const track = await MetadataService.extractMetadata(file, {
          path: relativePath,
          folder,
        });
        tracks.push(track);
      } catch (err) {
        console.warn(`[MediaScanner] Failed to parse ${file.name}:`, err);
        errors.push(file.name);
      }
    }

    return { tracks, errors };
  }

  /**
   * Generates initial offline starter library so the app is instantly rich with real audio
   */
  static async generateInitialStarterLibrary(): Promise<Track[]> {
    const initialDefinitions = [
      {
        title: 'Midnight Reverie',
        artist: 'Aetheria',
        album: 'Neon Horizons',
        genre: 'Synthwave',
        year: 2024,
        type: 'synthwave' as const,
        duration: 24,
        folder: 'Electronic',
      },
      {
        title: 'Sunday Morning Coffee',
        artist: 'Urban Chillout',
        album: 'Coffee Shop Sessions',
        genre: 'Lo-Fi',
        year: 2023,
        type: 'lofi' as const,
        duration: 32,
        folder: 'Chill',
      },
      {
        title: 'Starlight Drift',
        artist: 'Cosmic Drift',
        album: 'Infinite Void',
        genre: 'Ambient',
        year: 2024,
        type: 'ambient' as const,
        duration: 28,
        folder: 'Atmospheric',
      },
      {
        title: 'Golden Sunset Acoustic',
        artist: 'Mountain Echoes',
        album: 'Timberline Road',
        genre: 'Acoustic',
        year: 2023,
        type: 'acoustic' as const,
        duration: 26,
        folder: 'Acoustic',
      },
      {
        title: 'Pulse of the Neon City',
        artist: 'Cyber Runner',
        album: 'Neon Horizons',
        genre: 'Synthwave',
        year: 2024,
        type: 'synthwave' as const,
        duration: 30,
        folder: 'Electronic',
      },
    ];

    const generatedTracks: Track[] = [];

    for (let i = 0; i < initialDefinitions.length; i++) {
      const def = initialDefinitions[i];
      try {
        const audioBlob = await synthesizeTrackAudio(def.type, def.duration);
        const uri = URL.createObjectURL(audioBlob);

        generatedTracks.push({
          id: `starter_${i + 1}`,
          uri,
          title: def.title,
          artist: def.artist,
          album: def.album,
          genre: def.genre,
          year: def.year,
          trackNumber: i + 1,
          duration: def.duration,
          format: 'wav',
          fileSize: audioBlob.size,
          folder: def.folder,
          dateAdded: Date.now() - (i * 3600000 * 24),
          playCount: i === 0 ? 3 : 0,
          isFavorite: i === 0,
          fileBlob: audioBlob,
          fileName: `${def.artist} - ${def.title}.wav`,
        });
      } catch (err) {
        console.warn(`[MediaScanner] Failed to synthesize initial track ${def.title}:`, err);
      }
    }

    return generatedTracks;
  }

  static isAudioFile(fileName: string): boolean {
    const ext = fileName.split('.').pop()?.toLowerCase();
    return ['mp3', 'wav', 'flac', 'm4a', 'aac', 'ogg', 'opus'].includes(ext || '');
  }
}
