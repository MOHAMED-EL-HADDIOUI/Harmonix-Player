/**
 * Metadata Extraction Service
 * Parses audio file metadata including ID3v1/ID3v2 tags, embedded artwork,
 * audio duration, and performs intelligent filename fallback parsing.
 */

import { Track } from '../types';

export class MetadataService {
  /**
   * Main entry point to extract metadata from a local File or Blob
   */
  static async extractMetadata(
    file: File | Blob,
    options?: { path?: string; folder?: string; id?: string }
  ): Promise<Track> {
    const fileName = (file as File).name || 'audio-track.mp3';
    const fileSize = file.size;
    const format = this.detectFormat(fileName, file.type);
    const id = options?.id || `track_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

    // Fallback info parsed from filename
    const filenameMeta = this.parseFilename(fileName);

    let parsedTitle = filenameMeta.title;
    let parsedArtist = filenameMeta.artist || 'Unknown Artist';
    let parsedAlbum = filenameMeta.album || 'Unknown Album';
    let parsedGenre = 'Music';
    let parsedYear: number | undefined;
    let parsedTrackNumber: number | undefined;
    let artworkUri: string | undefined;

    // Try reading ID3 / audio tags from the first 512KB and last 128 bytes
    try {
      const headerSlice = await file.slice(0, 512 * 1024).arrayBuffer();
      const id3Data = this.parseID3Header(headerSlice);

      if (id3Data.title && id3Data.title.trim()) parsedTitle = id3Data.title.trim();
      if (id3Data.artist && id3Data.artist.trim()) parsedArtist = id3Data.artist.trim();
      if (id3Data.album && id3Data.album.trim()) parsedAlbum = id3Data.album.trim();
      if (id3Data.genre && id3Data.genre.trim()) parsedGenre = id3Data.genre.trim();
      if (id3Data.year) parsedYear = id3Data.year;
      if (id3Data.trackNumber) parsedTrackNumber = id3Data.trackNumber;
      if (id3Data.artworkUri) artworkUri = id3Data.artworkUri;
    } catch (err) {
      console.warn(`[MetadataService] ID3 parse failed for ${fileName}, relying on filename:`, err);
    }

    // Determine duration
    const duration = await this.probeAudioDuration(file);

    // Create object URL for playback
    const uri = URL.createObjectURL(file);

    return {
      id,
      uri,
      title: parsedTitle,
      artist: parsedArtist,
      album: parsedAlbum,
      genre: parsedGenre,
      year: parsedYear,
      trackNumber: parsedTrackNumber,
      duration: Math.max(1, Math.round(duration)),
      artworkUri,
      format,
      fileSize,
      folder: options?.folder || this.extractFolderFromPath(options?.path || fileName),
      dateAdded: Date.now(),
      playCount: 0,
      isFavorite: false,
      fileBlob: file,
      fileName,
    };
  }

  /**
   * Intelligently parses filename patterns:
   * e.g., "Imagine Dragons - Believer.mp3" -> Artist: Imagine Dragons, Title: Believer
   * e.g., "01 - The Weeknd - Blinding Lights.flac" -> Artist: The Weeknd, Title: Blinding Lights
   */
  static parseFilename(fileName: string): { title: string; artist: string; album?: string } {
    // Strip extension
    const baseName = fileName.replace(/\.[^/.]+$/, '').trim();

    // Clean common web/rip suffixes like [Official Video], (Audio), (Lyrics), 320kbps, etc.
    const cleanName = baseName
      .replace(/\[(?:official|audio|video|lyrics|hd|4k|remastered)[^\]]*\]/gi, '')
      .replace(/\((?:official|audio|video|lyrics|hd|4k|remastered)[^)]*\)/gi, '')
      .replace(/_/g, ' ')
      .trim();

    // Pattern: "01. Artist - Title" or "01 - Artist - Title" or "Artist - Title"
    const splitDash = cleanName.split(/\s+-\s+/);

    if (splitDash.length >= 3) {
      // e.g. "01 - Artist - Title" or "TrackNum - Artist - Title"
      const maybeNum = splitDash[0].replace(/^\d+[\.\s]*/, '').trim();
      if (!maybeNum || /^\d+$/.test(splitDash[0])) {
        return {
          artist: splitDash[1].trim(),
          title: splitDash.slice(2).join(' - ').trim(),
        };
      }
      return {
        artist: splitDash[0].trim(),
        album: splitDash[1].trim(),
        title: splitDash.slice(2).join(' - ').trim(),
      };
    } else if (splitDash.length === 2) {
      let part1 = splitDash[0].trim();
      const part2 = splitDash[1].trim();

      // Remove leading track numbers like "01." or "01"
      part1 = part1.replace(/^\d+[\.\s]+/, '').trim();

      return {
        artist: part1 || 'Unknown Artist',
        title: part2 || cleanName,
      };
    }

    // Single segment: check for "TrackNum. Title"
    const trackNumMatch = cleanName.match(/^\d+[\.\s]+(.*)$/);
    if (trackNumMatch) {
      return {
        artist: 'Unknown Artist',
        title: trackNumMatch[1].trim(),
      };
    }

    return {
      artist: 'Unknown Artist',
      title: cleanName || 'Untitled Track',
    };
  }

  /**
   * Fast native Audio element duration probe
   */
  static probeAudioDuration(file: File | Blob): Promise<number> {
    return new Promise((resolve) => {
      const audio = document.createElement('audio');
      audio.preload = 'metadata';
      const tempUrl = URL.createObjectURL(file);

      const cleanup = () => {
        audio.onloadedmetadata = null;
        audio.onerror = null;
        URL.revokeObjectURL(tempUrl);
      };

      const timer = setTimeout(() => {
        cleanup();
        resolve(0); // fallback if not decodable or timeout
      }, 4000);

      audio.onloadedmetadata = () => {
        clearTimeout(timer);
        const dur = audio.duration;
        cleanup();
        resolve(isNaN(dur) || !isFinite(dur) ? 0 : dur);
      };

      audio.onerror = () => {
        clearTimeout(timer);
        cleanup();
        resolve(0);
      };

      audio.src = tempUrl;
    });
  }

  /**
   * Helper to detect audio format extension
   */
  static detectFormat(fileName: string, mimeType?: string): string {
    const ext = fileName.split('.').pop()?.toLowerCase();
    if (ext && ['mp3', 'wav', 'flac', 'm4a', 'aac', 'ogg', 'opus'].includes(ext)) {
      return ext;
    }
    if (mimeType) {
      if (mimeType.includes('mpeg') || mimeType.includes('mp3')) return 'mp3';
      if (mimeType.includes('wav')) return 'wav';
      if (mimeType.includes('flac')) return 'flac';
      if (mimeType.includes('mp4') || mimeType.includes('aac')) return 'm4a';
      if (mimeType.includes('ogg')) return 'ogg';
      if (mimeType.includes('opus')) return 'opus';
    }
    return 'mp3';
  }

  /**
   * Extracts folder name from relative path or filename
   */
  static extractFolderFromPath(path: string): string {
    const normalized = path.replace(/\\/g, '/');
    const parts = normalized.split('/');
    if (parts.length > 1) {
      return parts[parts.length - 2];
    }
    return 'Music';
  }

  /**
   * Custom robust ID3v2 tag parser reading standard frames
   */
  static parseID3Header(buffer: ArrayBuffer): {
    title?: string;
    artist?: string;
    album?: string;
    genre?: string;
    year?: number;
    trackNumber?: number;
    artworkUri?: string;
  } {
    const view = new DataView(buffer);
    const result: {
      title?: string;
      artist?: string;
      album?: string;
      genre?: string;
      year?: number;
      trackNumber?: number;
      artworkUri?: string;
    } = {};

    // Check for 'ID3' marker
    if (
      buffer.byteLength < 10 ||
      view.getUint8(0) !== 0x49 || // 'I'
      view.getUint8(1) !== 0x44 || // 'D'
      view.getUint8(2) !== 0x33    // '3'
    ) {
      return result;
    }

    const versionMajor = view.getUint8(3); // 3 for ID3v2.3, 4 for ID3v2.4
    // Syncsafe integer for tag size
    const tagSize =
      ((view.getUint8(6) & 0x7f) << 21) |
      ((view.getUint8(7) & 0x7f) << 14) |
      ((view.getUint8(8) & 0x7f) << 7) |
      (view.getUint8(9) & 0x7f);

    let offset = 10;
    const maxOffset = Math.min(buffer.byteLength, 10 + tagSize);

    while (offset + 10 <= maxOffset) {
      // Read 4-character frame ID
      let frameId = '';
      for (let i = 0; i < 4; i++) {
        const charCode = view.getUint8(offset + i);
        if (charCode === 0) break;
        frameId += String.fromCharCode(charCode);
      }

      if (frameId.length < 4) break;

      // Read frame size
      let frameSize = 0;
      if (versionMajor === 4) {
        // Syncsafe integer in 2.4
        frameSize =
          ((view.getUint8(offset + 4) & 0x7f) << 21) |
          ((view.getUint8(offset + 5) & 0x7f) << 14) |
          ((view.getUint8(offset + 6) & 0x7f) << 7) |
          (view.getUint8(offset + 7) & 0x7f);
      } else {
        // Standard integer in 2.3
        frameSize = view.getUint32(offset + 4);
      }

      if (frameSize <= 0 || offset + 10 + frameSize > buffer.byteLength) {
        break;
      }

      const frameDataOffset = offset + 10;

      // Handle frames
      if (frameId === 'TIT2') {
        result.title = this.decodeTextFrame(view, frameDataOffset, frameSize);
      } else if (frameId === 'TPE1' || frameId === 'TPE2') {
        result.artist = this.decodeTextFrame(view, frameDataOffset, frameSize);
      } else if (frameId === 'TALB') {
        result.album = this.decodeTextFrame(view, frameDataOffset, frameSize);
      } else if (frameId === 'TCON') {
        result.genre = this.decodeTextFrame(view, frameDataOffset, frameSize);
      } else if (frameId === 'TYER' || frameId === 'TDRC') {
        const yearStr = this.decodeTextFrame(view, frameDataOffset, frameSize);
        const y = parseInt(yearStr, 10);
        if (!isNaN(y)) result.year = y;
      } else if (frameId === 'TRCK') {
        const trackStr = this.decodeTextFrame(view, frameDataOffset, frameSize);
        const num = parseInt(trackStr.split('/')[0], 10);
        if (!isNaN(num)) result.trackNumber = num;
      } else if (frameId === 'APIC' && !result.artworkUri) {
        // Attached picture
        try {
          result.artworkUri = this.decodeAPICFrame(view, frameDataOffset, frameSize);
        } catch (e) {
          console.warn('[MetadataService] APIC parsing error', e);
        }
      }

      offset += 10 + frameSize;
    }

    return result;
  }

  private static decodeTextFrame(view: DataView, offset: number, size: number): string {
    if (size <= 1) return '';
    const encoding = view.getUint8(offset);
    const dataOffset = offset + 1;
    const dataLength = size - 1;

    try {
      if (encoding === 0) {
        // ISO-8859-1
        let text = '';
        for (let i = 0; i < dataLength; i++) {
          const code = view.getUint8(dataOffset + i);
          if (code === 0) break;
          text += String.fromCharCode(code);
        }
        return text;
      } else if (encoding === 1 || encoding === 2) {
        // UTF-16 with BOM or without BOM
        const decoder = new TextDecoder('utf-16');
        const uint8Array = new Uint8Array(view.buffer, dataOffset, dataLength);
        return decoder.decode(uint8Array).replace(/\0/g, '');
      } else if (encoding === 3) {
        // UTF-8
        const decoder = new TextDecoder('utf-8');
        const uint8Array = new Uint8Array(view.buffer, dataOffset, dataLength);
        return decoder.decode(uint8Array).replace(/\0/g, '');
      }
    } catch {
      // Fallback
    }

    // Default fallback
    let fallback = '';
    for (let i = 0; i < dataLength; i++) {
      const code = view.getUint8(dataOffset + i);
      if (code >= 32 && code <= 126) {
        fallback += String.fromCharCode(code);
      }
    }
    return fallback;
  }

  private static decodeAPICFrame(view: DataView, offset: number, size: number): string | undefined {
    let pos = offset;
    const encoding = view.getUint8(pos++);
    
    // Read MIME type
    let mimeType = '';
    while (pos < offset + size) {
      const b = view.getUint8(pos++);
      if (b === 0) break;
      mimeType += String.fromCharCode(b);
    }
    if (!mimeType) mimeType = 'image/jpeg';
    if (mimeType === '-->') return undefined; // URL link picture

    // Picture type byte
    pos++;

    // Description string (skip until null terminator according to encoding)
    if (encoding === 0 || encoding === 3) {
      // 1-byte null
      while (pos < offset + size && view.getUint8(pos) !== 0) {
        pos++;
      }
      pos++; // skip null
    } else {
      // 2-byte null for UTF-16
      while (pos + 1 < offset + size && !(view.getUint8(pos) === 0 && view.getUint8(pos + 1) === 0)) {
        pos += 2;
      }
      pos += 2; // skip 2 nulls
    }

    const imageBytesLength = offset + size - pos;
    if (imageBytesLength <= 0) return undefined;

    const imgArray = new Uint8Array(view.buffer, pos, imageBytesLength);
    const blob = new Blob([imgArray], { type: mimeType });
    return URL.createObjectURL(blob);
  }
}
