/**
 * Structured local actions for the AI assistant.
 *
 * The assistant is conversational, but most of the time a user says
 * "play jazz" or "shuffle my favorites" they want the app to actually
 * do it — not write a paragraph about jazz. This module detects simple
 * intents from the user's text and executes them locally, returning a
 * short reply string the chat can show instead of (or before) the LLM.
 *
 * If no intent matches, returns `null` and the caller should fall back
 * to the network LLM.
 */

import type { Track } from '../types';
import { searchLibrary } from '../utils/search';
import { usePlayerStore } from '../store/playerStore';
import { useLibraryStore } from '../store/libraryStore';
import { usePlaylistStore } from '../store/playlistStore';
import { triggerHaptic } from '../utils/haptics';

export type AssistantAction =
  | { kind: 'playTrack'; track: Track; reply: string }
  | { kind: 'playList'; tracks: Track[]; reply: string }
  | { kind: 'pause'; reply: string }
  | { kind: 'resume'; reply: string }
  | { kind: 'next'; reply: string }
  | { kind: 'previous'; reply: string }
  | { kind: 'shuffleOn'; reply: string }
  | { kind: 'shuffleOff'; reply: string }
  | { kind: 'repeat'; mode: 'off' | 'all' | 'one'; reply: string }
  | { kind: 'recommend'; tracks: Track[]; reply: string }
  | { kind: 'noMatch' };

/**
 * Try to extract a structured intent from `input` and execute it.
 * Returns either the executed action (with a user-facing reply) or
 * `null` to let the caller fall back to the LLM.
 */
export function tryHandleLocalAction(input: string): AssistantAction | null {
  const text = input.trim().toLowerCase();
  if (!text) return null;

  // ── Pause / resume / skip — direct transport controls ──────────────
  if (matches(text, ['pause', 'pause the music', 'pause playback', 'stop the music'])) {
    usePlayerStore.getState().pause();
    return { kind: 'pause', reply: '⏸ Paused.' };
  }
  if (matches(text, ['resume', 'continue', 'play on', 'keep playing'])) {
    usePlayerStore.getState().resume();
    return { kind: 'resume', reply: '▶️ Resumed.' };
  }
  if (matches(text, ['next', 'next track', 'next song', 'skip', 'skip this'])) {
    usePlayerStore.getState().nextTrack();
    return { kind: 'next', reply: '⏭ Skipped to the next track.' };
  }
  if (matches(text, ['previous', 'previous track', 'previous song', 'go back'])) {
    usePlayerStore.getState().previousTrack();
    return { kind: 'previous', reply: '⏮ Back to the previous track.' };
  }

  // ── Shuffle toggle ─────────────────────────────────────────────────
  if (matches(text, ['shuffle on', 'turn on shuffle', 'enable shuffle', 'start shuffling'])) {
    if (!usePlayerStore.getState().shuffle) usePlayerStore.getState().toggleShuffle();
    return { kind: 'shuffleOn', reply: '🔀 Shuffle is on.' };
  }
  if (matches(text, ['shuffle off', 'turn off shuffle', 'disable shuffle', 'stop shuffling'])) {
    if (usePlayerStore.getState().shuffle) usePlayerStore.getState().toggleShuffle();
    return { kind: 'shuffleOff', reply: '➡️ Shuffle is off.' };
  }

  // ── Repeat ─────────────────────────────────────────────────────────
  if (matches(text, ['repeat on', 'repeat all', 'loop the queue', 'loop all'])) {
    usePlayerStore.getState().cycleRepeatMode();
    return { kind: 'repeat', mode: 'all', reply: '🔁 Repeat set to all.' };
  }
  if (matches(text, ['repeat one', 'repeat this', 'loop this', 'loop this song'])) {
    const player = usePlayerStore.getState();
    if (player.repeatMode !== 'one') player.cycleRepeatMode();
    if (player.repeatMode !== 'one') player.cycleRepeatMode();
    return { kind: 'repeat', mode: 'one', reply: '🔂 Repeat set to one.' };
  }

  // ── "Play X" / "Play some jazz" — search the library ───────────────
  const playMatch = text.match(/^(?:play|put on|queue up|queue)\s+(.+)$/);
  if (playMatch) {
    const query = playMatch[1].trim();
    const tracks = useLibraryStore.getState().tracks;
    const result = searchLibrary(query, {
      tracks,
      artists: useLibraryStore.getState().getArtists(),
      albums: useLibraryStore.getState().getAlbums(),
      genres: useLibraryStore.getState().getGenres(),
      playlists: usePlaylistStore.getState().playlists,
      folders: useLibraryStore.getState().getFolders(),
    });

    if (result.songs.length > 0) {
      const context = result.songs.map((s) => s.item);
      const idx = result.songs[0].item.title.toLowerCase() === query.toLowerCase() ? 0 : 0;
      usePlayerStore.getState().playTrack(context[idx], context, idx);
      triggerHaptic('medium');
      return {
        kind: 'playList',
        tracks: context,
        reply: `🎵 Playing **${result.songs[0].item.title}** by ${result.songs[0].item.artist} (${context.length} matches).`,
      };
    }
    if (result.albums.length > 0) {
      const album = result.albums[0].item;
      if (album.tracks.length > 0) {
        usePlayerStore.getState().playTrack(album.tracks[0], album.tracks, 0);
        triggerHaptic('medium');
        return {
          kind: 'playList',
          tracks: album.tracks,
          reply: `💿 Queued album **${album.name}** by ${album.artist} (${album.tracks.length} tracks).`,
        };
      }
    }
    if (result.artists.length > 0) {
      const artist = result.artists[0].item;
      if (artist.tracks.length > 0) {
        usePlayerStore.getState().playTrack(artist.tracks[0], artist.tracks, 0);
        triggerHaptic('medium');
        return {
          kind: 'playList',
          tracks: artist.tracks,
          reply: `🎤 Queued ${artist.tracks.length} tracks by **${artist.name}**.`,
        };
      }
    }
    if (result.playlists.length > 0) {
      const playlist = result.playlists[0].item;
      const playlistTracks = playlist.trackIds
        .map((id) => tracks.find((t) => t.id === id))
        .filter((t): t is Track => !!t);
      if (playlistTracks.length > 0) {
        usePlayerStore.getState().playTrack(playlistTracks[0], playlistTracks, 0);
        triggerHaptic('medium');
        return {
          kind: 'playList',
          tracks: playlistTracks,
          reply: `📋 Queued playlist **${playlist.name}** (${playlistTracks.length} tracks).`,
        };
      }
    }
    if (result.folders.length > 0) {
      const folder = result.folders[0].item;
      if (folder.tracks.length > 0) {
        usePlayerStore.getState().playTrack(folder.tracks[0], folder.tracks, 0);
        triggerHaptic('medium');
        return {
          kind: 'playList',
          tracks: folder.tracks,
          reply: `📁 Queued folder **${folder.name}** (${folder.tracks.length} tracks).`,
        };
      }
    }
  }

  // ── "Play my favorites / liked songs" ──────────────────────────────
  if (matches(text, ['play my favorites', 'play favorites', 'play liked songs', 'play liked', 'play my liked songs'])) {
    const favs = useLibraryStore.getState().getFavorites();
    if (favs.length > 0) {
      usePlayerStore.getState().playTrack(favs[0], favs, 0);
      triggerHaptic('medium');
      return { kind: 'playList', tracks: favs, reply: `❤️ Queued your ${favs.length} favorites.` };
    }
  }

  // ── "Shuffle my favorites" / "shuffle all" ─────────────────────────
  const shuffleMatch = text.match(/^shuffle\s+(?:my\s+)?(.+)$/);
  if (shuffleMatch) {
    const query = shuffleMatch[1].trim();
    const player = usePlayerStore.getState();
    if (!player.shuffle) player.toggleShuffle();

    if (matches(query, ['all', 'everything', 'library', 'my music', 'my songs'])) {
      const tracks = useLibraryStore.getState().tracks;
      if (tracks.length > 0) {
        player.playTrack(tracks[0], tracks, 0);
        triggerHaptic('medium');
        return { kind: 'playList', tracks, reply: `🔀 Shuffling your entire library (${tracks.length} tracks).` };
      }
    }
    if (matches(query, ['favorites', 'liked', 'liked songs', 'my favorites'])) {
      const favs = useLibraryStore.getState().getFavorites();
      if (favs.length > 0) {
        player.playTrack(favs[0], favs, 0);
        triggerHaptic('medium');
        return { kind: 'playList', tracks: favs, reply: `🔀 Shuffling your ${favs.length} favorites.` };
      }
    }
    // "shuffle jazz" → search + shuffle
    const tracks = useLibraryStore.getState().tracks;
    const result = searchLibrary(query, {
      tracks,
      artists: useLibraryStore.getState().getArtists(),
      albums: useLibraryStore.getState().getAlbums(),
      genres: useLibraryStore.getState().getGenres(),
      playlists: usePlaylistStore.getState().playlists,
      folders: useLibraryStore.getState().getFolders(),
    });
    const context = result.songs.map((s) => s.item);
    if (context.length > 0) {
      player.playTrack(context[0], context, 0);
      triggerHaptic('medium');
      return {
        kind: 'playList',
        tracks: context,
        reply: `🔀 Shuffling ${context.length} ${result.songs[0] ? 'matches' : 'tracks'} for **${query}**.`,
      };
    }
  }

  // ── "Recommend something" / "what should I listen to" ──────────────
  if (matches(text, ['recommend', 'recommend something', 'suggest something', 'what should i listen to', 'what should i play'])) {
    const tracks = useLibraryStore.getState().tracks;
    if (tracks.length === 0) return null;
    const favs = useLibraryStore.getState().getFavorites();
    const recent = useLibraryStore.getState().getRecentlyPlayed();
    const pool = favs.length > 0 ? favs : recent.length > 0 ? recent : tracks;
    const picks: Track[] = [];
    const seen = new Set<string>();
    while (picks.length < Math.min(5, pool.length) && seen.size < pool.length) {
      const candidate = pool[Math.floor(Math.random() * pool.length)];
      if (seen.has(candidate.id)) continue;
      seen.add(candidate.id);
      picks.push(candidate);
    }
    return {
      kind: 'recommend',
      tracks: picks,
      reply: `✨ Based on your ${favs.length > 0 ? 'favorites' : 'recent listening'}, try:\n\n${picks
        .map((t, i) => `${i + 1}. **${t.title}** — ${t.artist}`)
        .join('\n')}`,
    };
  }

  return null;
}

// --- helpers -------------------------------------------------------------

function matches(input: string, candidates: string[]): boolean {
  return candidates.some((c) => input === c || input.includes(c));
}
