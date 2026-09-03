/**
 * Global music search
 *
 * Performs accent-insensitive, case-insensitive partial matching across
 * songs, artists, albums, genres, playlists, and folders. Results are
 * ranked by relevance so a user searching "daft" surfaces the Daft Punk
 * artist ahead of a track merely containing the letters.
 *
 * The function is intentionally pure (no React/Zustand) so it can be
 * memoized at the call site and reused by both the global SearchScreen
 * and the AI command layer.
 */

import type { Track, Album, Artist, Playlist } from '../types';

export type SearchEntityType = 'songs' | 'artists' | 'albums' | 'genres' | 'playlists' | 'folders';

export interface SearchHit<T> {
  item: T;
  score: number;
  /** Lowercased haystack string used for highlighting. */
  matchField: string;
}

export interface SearchResults {
  query: string;
  normalizedQuery: string;
  songs: SearchHit<Track>[];
  artists: SearchHit<Artist>[];
  albums: SearchHit<Album>[];
  genres: SearchHit<{ name: string; count: number }>[];
  playlists: SearchHit<Playlist>[];
  folders: SearchHit<{ name: string; count: number; tracks: Track[] }>[];
  totalCount: number;
}

interface SearchInput {
  tracks: Track[];
  artists: Artist[];
  albums: Album[];
  genres: { name: string; count: number }[];
  playlists: Playlist[];
  folders: { name: string; count: number; tracks: Track[] }[];
}

/**
 * Normalize a string for accent- and case-insensitive matching.
 * Falls back to the original if `String.normalize` is unavailable.
 */
export function normalize(input: string): string {
  if (!input) return '';
  try {
    return input
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .trim();
  } catch {
    return input.toLowerCase().trim();
  }
}

/**
 * Split a query into its constituent terms (space-separated, lowercased,
 * accent-stripped). Empty terms are dropped.
 */
function tokenize(query: string): string[] {
  return normalize(query)
    .split(/\s+/)
    .filter((t) => t.length > 0);
}

/**
 * Score a single field against a tokenized query.
 *
 * - Exact match scores 100.
 * - Starts-with scores 60.
 * - Word-boundary match scores 40.
 * - Substring match scores 20.
 * - All terms must match at least once for the field to count.
 */
function scoreField(fieldValue: string, terms: string[]): number {
  const haystack = normalize(fieldValue);
  if (!haystack || terms.length === 0) return 0;

  let totalScore = 0;
  for (const term of terms) {
    if (haystack === term) {
      totalScore += 100;
    } else if (haystack.startsWith(term)) {
      totalScore += 60;
    } else if (new RegExp(`\\b${escapeRegExp(term)}`, 'i').test(haystack)) {
      totalScore += 40;
    } else if (haystack.includes(term)) {
      totalScore += 20;
    } else {
      // Term missing → field does not satisfy query.
      return 0;
    }
  }
  return totalScore;
}

function escapeRegExp(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function bestHit<T extends { name: string }>(
  item: T,
  terms: string[],
  fields: { value: string; weight: number }[]
): SearchHit<T> | null {
  let bestScore = 0;
  let bestField = '';
  for (const f of fields) {
    const s = scoreField(f.value, terms) * f.weight;
    if (s > bestScore) {
      bestScore = s;
      bestField = f.value;
    }
  }
  if (bestScore === 0) return null;
  return { item, score: bestScore, matchField: bestField };
}

function dedupeAndRank<T>(hits: SearchHit<T>[], limit: number): SearchHit<T>[] {
  const seen = new Set<string>();
  const unique: SearchHit<T>[] = [];
  for (const h of hits) {
    const key = getHitKey(h.item);
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(h);
  }
  unique.sort((a, b) => b.score - a.score);
  return unique.slice(0, limit);
}

function getHitKey(item: unknown): string {
  if (typeof item === 'object' && item !== null) {
    const obj = item as Record<string, unknown>;
    if (typeof obj.name === 'string') return obj.name.toLowerCase();
    if (typeof obj.title === 'string' && typeof obj.id === 'string') {
      return `${obj.id}:${obj.title}`.toLowerCase();
    }
    if (typeof obj.id === 'string') return obj.id.toLowerCase();
  }
  return '';
}

/**
 * Search the user's library. Returns ranked hits per entity type plus a
 * convenience `totalCount` for empty-state UX.
 *
 * @param query - Raw user input. Empty strings return an empty result.
 * @param input - Library snapshot to search.
 * @param perTypeLimit - Cap on hits per entity type (defaults to 25).
 */
export function searchLibrary(
  query: string,
  input: SearchInput,
  perTypeLimit: number = 25
): SearchResults {
  const empty: SearchResults = {
    query,
    normalizedQuery: '',
    songs: [],
    artists: [],
    albums: [],
    genres: [],
    playlists: [],
    folders: [],
    totalCount: 0,
  };

  if (!query || !query.trim()) return empty;

  const terms = tokenize(query);
  if (terms.length === 0) return empty;

  // Songs — title/artist/album/genre/folder.
  const songHits: SearchHit<Track>[] = [];
  for (const t of input.tracks) {
    const hit = bestHit(
      { name: t.title } as never,
      terms,
      [
        { value: t.title, weight: 1.0 },
        { value: t.artist, weight: 0.8 },
        { value: t.album, weight: 0.6 },
        ...(t.genre ? [{ value: t.genre, weight: 0.4 }] : []),
        ...(t.folder ? [{ value: t.folder, weight: 0.3 }] : []),
      ]
    );
    if (hit) songHits.push({ ...hit, item: t });
  }

  // Artists.
  const artistHits: SearchHit<Artist>[] = [];
  for (const a of input.artists) {
    const hit = bestHit(
      a,
      terms,
      [
        { value: a.name, weight: 1.0 },
        { value: a.albums.join(' '), weight: 0.5 },
      ]
    );
    if (hit) artistHits.push({ ...hit, item: a });
  }

  // Albums.
  const albumHits: SearchHit<Album>[] = [];
  for (const al of input.albums) {
    const hit = bestHit(
      al,
      terms,
      [
        { value: al.name, weight: 1.0 },
        { value: al.artist, weight: 0.7 },
      ]
    );
    if (hit) albumHits.push({ ...hit, item: al });
  }

  // Genres (string only).
  const genreHits: SearchHit<{ name: string; count: number }>[] = [];
  for (const g of input.genres) {
    const hit = bestHit(
      { name: g.name },
      terms,
      [{ value: g.name, weight: 1.0 }]
    );
    if (hit) genreHits.push({ ...hit, item: g });
  }

  // Playlists.
  const playlistHits: SearchHit<Playlist>[] = [];
  for (const p of input.playlists) {
    const hit = bestHit(
      p,
      terms,
      [
        { value: p.name, weight: 1.0 },
        ...(p.description ? [{ value: p.description, weight: 0.5 }] : []),
      ]
    );
    if (hit) playlistHits.push({ ...hit, item: p });
  }

  // Folders.
  const folderHits: SearchHit<{ name: string; count: number; tracks: Track[] }>[] = [];
  for (const f of input.folders) {
    const hit = bestHit(
      f,
      terms,
      [{ value: f.name, weight: 1.0 }]
    );
    if (hit) folderHits.push({ ...hit, item: f });
  }

  const songs = dedupeAndRank(songHits, perTypeLimit);
  const artists = dedupeAndRank(artistHits, perTypeLimit);
  const albums = dedupeAndRank(albumHits, perTypeLimit);
  const genres = dedupeAndRank(genreHits, perTypeLimit);
  const playlists = dedupeAndRank(playlistHits, perTypeLimit);
  const folders = dedupeAndRank(folderHits, perTypeLimit);

  return {
    query,
    normalizedQuery: terms.join(' '),
    songs,
    artists,
    albums,
    genres,
    playlists,
    folders,
    totalCount:
      songs.length + artists.length + albums.length + genres.length + playlists.length + folders.length,
  };
}
