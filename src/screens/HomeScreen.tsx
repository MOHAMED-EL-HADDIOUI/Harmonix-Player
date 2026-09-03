import React from 'react';
import { Play, Shuffle, Search, FolderSearch, Clock, Sparkles, Flame, Heart, Disc, User, ChevronRight } from 'lucide-react';
import { useLibraryStore } from '../store/libraryStore';
import { usePlayerStore } from '../store/playerStore';
import { useAIStore } from '../store/aiStore';
import { TrackListItem } from '../components/TrackListItem';
import { TrackArtwork } from '../components/TrackArtwork';
import { triggerHaptic } from '../utils/haptics';

export const HomeScreen: React.FC = () => {
  const setAssistantOpen = useAIStore((s) => s.setAssistantOpen);
  const searchQuery = useLibraryStore((s) => s.searchQuery);
  const setSearchQuery = useLibraryStore((s) => s.setSearchQuery);
  const setPermissionModalOpen = useLibraryStore((s) => s.setPermissionModalOpen);
  const setActiveTab = useLibraryStore((s) => s.setActiveTab);
  const setLibrarySubTab = useLibraryStore((s) => s.setLibrarySubTab);
  const setSelectedAlbum = useLibraryStore((s) => s.setSelectedAlbum);
  const setSelectedArtist = useLibraryStore((s) => s.setSelectedArtist);

  const getRecentlyPlayed = useLibraryStore((s) => s.getRecentlyPlayed);
  const getRecentlyAdded = useLibraryStore((s) => s.getRecentlyAdded);
  const getMostPlayed = useLibraryStore((s) => s.getMostPlayed);
  const getFavorites = useLibraryStore((s) => s.getFavorites);
  const getAlbums = useLibraryStore((s) => s.getAlbums);
  const getArtists = useLibraryStore((s) => s.getArtists);
  const tracks = useLibraryStore((s) => s.tracks);
  const playTrack = usePlayerStore((s) => s.playTrack);

  const recentlyPlayed = React.useMemo(() => getRecentlyPlayed(), [getRecentlyPlayed, tracks]);
  const recentlyAdded = React.useMemo(() => getRecentlyAdded(), [getRecentlyAdded, tracks]);
  const mostPlayed = React.useMemo(() => getMostPlayed(), [getMostPlayed, tracks]);
  const favorites = React.useMemo(() => getFavorites(), [getFavorites, tracks]);
  const albums = React.useMemo(() => getAlbums().slice(0, 6), [getAlbums, tracks]);
  const artists = React.useMemo(() => getArtists().slice(0, 6), [getArtists, tracks]);

  const getTimeGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="space-y-7 pb-24">
      {/* Top Header & Search Bar */}
      <div className="space-y-4 pt-3">
        <div className="flex items-center justify-between">
          <div>
            <span className="hx-eyebrow">Harmonix Player</span>
            <h1 className="text-3xl font-extrabold tracking-tight" style={{ color: 'var(--hx-text-1)', letterSpacing: '-0.02em' }}>
              {getTimeGreeting()}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              id="home-ai-assist-btn"
              onClick={() => {
                triggerHaptic('light');
                setAssistantOpen(true);
              }}
              className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition active:scale-95"
              style={{
                border: '1px solid rgba(200,155,88,0.4)',
                background: 'rgba(200,155,88,0.12)',
                color: 'var(--hx-amber)',
                boxShadow: '0 2px 12px -2px var(--hx-amber-glow)',
              }}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Assist</span>
            </button>

            <button
              type="button"
              id="home-scan-music-btn"
              onClick={() => setPermissionModalOpen(true)}
              className="hx-pill"
            >
              <FolderSearch className="w-3.5 h-3.5" style={{ color: 'var(--hx-amber)' }} />
              <span>Scan Music</span>
            </button>
          </div>
        </div>

        {/* Search input with live filter */}
        <div className="relative">
          <Search
            className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4"
            style={{ color: 'var(--hx-text-3)' }}
          />
          <input
            type="text"
            id="home-search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search songs, artists, albums, or folders..."
            className="w-full rounded-2xl py-3 pl-10 pr-4 text-sm transition"
            style={{
              border: '1px solid var(--hx-border-1)',
              background: 'var(--hx-bg-1)',
              color: 'var(--hx-text-1)',
              boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.2)',
            }}
            onFocus={(e) => { e.currentTarget.style.borderColor = 'var(--hx-amber)'; }}
            onBlur={(e) => { e.currentTarget.style.borderColor = 'var(--hx-border-1)'; }}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold transition"
              style={{ color: 'var(--hx-text-3)' }}
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Quick Launch Cards Grid (Recently Played shortcuts) */}
      {recentlyPlayed.length > 0 && (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {recentlyPlayed.slice(0, 6).map((track) => (
            <div
              key={track.id}
              onClick={() => playTrack(track, recentlyPlayed)}
              className="group flex cursor-pointer items-center overflow-hidden rounded-xl pr-2 transition active:scale-[0.98]"
              style={{
                border: '1px solid var(--hx-border-1)',
                background: 'var(--hx-bg-1)',
              }}
            >
              <TrackArtwork
                uri={track.artworkUri}
                seed={track.album + track.artist}
                alt={track.title}
                kind="track"
                className="h-12 w-12 rounded-none"
                style={{ borderRight: '1px solid var(--hx-border-1)' }}
              />
              <div className="min-w-0 flex-1 pl-2.5">
                <h4
                  className="truncate text-xs font-bold transition-colors group-hover:text-[var(--hx-amber)]"
                  style={{ color: 'var(--hx-text-1)' }}
                >
                  {track.title}
                </h4>
                <p
                  className="truncate text-[10px]"
                  style={{ color: 'var(--hx-text-3)' }}
                >
                  {track.artist}
                </p>
              </div>
              <div
                className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full opacity-0 group-hover:opacity-100 transition"
                style={{ background: 'var(--hx-amber)', color: '#0A0909' }}
              >
                <Play className="w-3.5 h-3.5 ml-0.5" style={{ fill: '#0A0909' }} />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Offline Storage / Scan Banner */}
      <div
        className="relative overflow-hidden rounded-2xl p-4 shadow-lg"
        style={{
          border: '1px solid var(--hx-border-2)',
          background: 'linear-gradient(135deg, var(--hx-bg-2) 0%, var(--hx-bg-1) 100%)',
        }}
      >
        <div
          className="pointer-events-none absolute -top-12 -right-12 h-40 w-40 rounded-full opacity-20 blur-3xl"
          style={{ background: 'var(--hx-amber)' }}
        />
        <div className="relative flex items-center justify-between gap-3">
          <div>
            <span className="hx-eyebrow">Local Library Storage</span>
            <h3 className="mt-0.5 text-sm font-bold" style={{ color: 'var(--hx-text-1)' }}>
              {tracks.length} {tracks.length === 1 ? 'song' : 'songs'} indexed &amp; ready offline
            </h3>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--hx-text-3)' }}>
              Add more local MP3, FLAC, or WAV files anytime.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPermissionModalOpen(true)}
            className="hx-cta shrink-0"
          >
            <FolderSearch className="w-3.5 h-3.5" />
            <span>Scan</span>
          </button>
        </div>
      </div>

      {/* Jump Back In / Recently Played Carousel */}
      {recentlyPlayed.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4" style={{ color: 'var(--hx-amber)' }} />
              <h3 className="text-base font-bold" style={{ color: 'var(--hx-text-1)' }}>
                Recently Played
              </h3>
            </div>
            <button
              onClick={() => {
                setActiveTab('library');
                setLibrarySubTab('songs');
              }}
              className="text-xs font-semibold flex items-center transition hover:opacity-80"
              style={{ color: 'var(--hx-amber)' }}
            >
              See all <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none">
            {recentlyPlayed.map((track) => (
              <div
                key={track.id}
                onClick={() => playTrack(track, recentlyPlayed)}
                className="group w-32 flex-shrink-0 cursor-pointer rounded-xl p-2 transition active:scale-95 hover:bg-white/5"
              >
                <div
                  className="relative aspect-square w-full overflow-hidden rounded-xl shadow-md flex items-center justify-center"
                  style={{ border: '1px solid var(--hx-border-1)' }}
                >
                  <TrackArtwork
                    uri={track.artworkUri}
                    seed={track.album + track.artist}
                    alt={track.title}
                    kind="track"
                    className="h-full w-full rounded-none"
                    showOverlay
                  />
                  <div
                    className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition"
                    style={{ background: 'var(--hx-amber)', color: '#0A0909' }}
                  >
                    <Play className="w-3.5 h-3.5 ml-0.5" style={{ fill: '#0A0909' }} />
                  </div>
                </div>
                <h4
                  className="mt-2 truncate text-xs font-semibold transition-colors group-hover:text-[var(--hx-amber)]"
                  style={{ color: 'var(--hx-text-1)' }}
                >
                  {track.title}
                </h4>
                <p
                  className="truncate text-[11px]"
                  style={{ color: 'var(--hx-text-3)' }}
                >
                  {track.artist}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recently Added Section */}
      {recentlyAdded.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4" style={{ color: 'var(--hx-amber)' }} />
              <h3 className="text-base font-bold" style={{ color: 'var(--hx-text-1)' }}>
                Recently Added
              </h3>
            </div>
          </div>

          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none">
            {recentlyAdded.map((track) => (
              <div
                key={track.id}
                onClick={() => playTrack(track, recentlyAdded)}
                className="group w-32 flex-shrink-0 cursor-pointer rounded-xl p-2 transition active:scale-95 hover:bg-white/5"
              >
                <div
                  className="relative aspect-square w-full overflow-hidden rounded-xl shadow-md flex items-center justify-center"
                  style={{ border: '1px solid var(--hx-border-1)' }}
                >
                  <TrackArtwork
                    uri={track.artworkUri}
                    seed={track.album + track.artist}
                    alt={track.title}
                    kind="track"
                    className="h-full w-full rounded-none"
                    showOverlay
                  />
                  <div
                    className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition"
                    style={{ background: 'var(--hx-amber)', color: '#0A0909' }}
                  >
                    <Play className="w-3.5 h-3.5 ml-0.5" style={{ fill: '#0A0909' }} />
                  </div>
                </div>
                <h4
                  className="mt-2 truncate text-xs font-semibold transition-colors group-hover:text-[var(--hx-amber)]"
                  style={{ color: 'var(--hx-text-1)' }}
                >
                  {track.title}
                </h4>
                <p
                  className="truncate text-[11px]"
                  style={{ color: 'var(--hx-text-3)' }}
                >
                  {track.artist}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Most Played List */}
      {mostPlayed.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4" style={{ color: 'var(--hx-amber-soft)' }} />
              <h3 className="text-base font-bold" style={{ color: 'var(--hx-text-1)' }}>
                Most Played
              </h3>
            </div>
          </div>

          <div
            className="rounded-2xl p-1 space-y-1"
            style={{ border: '1px solid var(--hx-border-1)', background: 'var(--hx-bg-1)' }}
          >
            {mostPlayed.slice(0, 5).map((track, i) => (
              <TrackListItem
                key={track.id}
                track={track}
                index={i}
                showIndex
                contextQueue={mostPlayed}
              />
            ))}
          </div>
        </section>
      )}

      {/* Albums preview carousel */}
      {albums.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Disc className="w-4 h-4" style={{ color: 'var(--hx-amber)' }} />
              <h3 className="text-base font-bold" style={{ color: 'var(--hx-text-1)' }}>
                Albums
              </h3>
            </div>
            <button
              onClick={() => {
                setActiveTab('library');
                setLibrarySubTab('albums');
              }}
              className="text-xs font-semibold flex items-center transition hover:opacity-80"
              style={{ color: 'var(--hx-amber)' }}
            >
              See all <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none">
            {albums.map((album) => (
              <div
                key={album.id}
                onClick={() => {
                  setSelectedAlbum(album);
                  setActiveTab('library');
                  setLibrarySubTab('albums');
                }}
                className="group w-32 flex-shrink-0 cursor-pointer rounded-xl p-2 transition active:scale-95 hover:bg-white/5"
              >
                <div
                  className="relative aspect-square w-full overflow-hidden rounded-xl shadow-md flex items-center justify-center"
                  style={{ border: '1px solid var(--hx-border-1)' }}
                >
                  <TrackArtwork
                    uri={album.artworkUri}
                    seed={album.name + album.artist}
                    alt={album.name}
                    kind="album"
                    className="h-full w-full rounded-none"
                    showOverlay
                  />
                </div>
                <h4
                  className="mt-2 truncate text-xs font-semibold transition-colors group-hover:text-[var(--hx-amber)]"
                  style={{ color: 'var(--hx-text-1)' }}
                >
                  {album.name}
                </h4>
                <p
                  className="truncate text-[11px]"
                  style={{ color: 'var(--hx-text-3)' }}
                >
                  {album.artist}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Artists preview */}
      {artists.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4" style={{ color: 'var(--hx-amber)' }} />
              <h3 className="text-base font-bold" style={{ color: 'var(--hx-text-1)' }}>
                Artists
              </h3>
            </div>
            <button
              onClick={() => {
                setActiveTab('library');
                setLibrarySubTab('artists');
              }}
              className="text-xs font-semibold flex items-center transition hover:opacity-80"
              style={{ color: 'var(--hx-amber)' }}
            >
              See all <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none">
            {artists.map((artist) => (
              <div
                key={artist.id}
                onClick={() => {
                  setSelectedArtist(artist);
                  setActiveTab('library');
                  setLibrarySubTab('artists');
                }}
                className="group w-28 flex-shrink-0 flex flex-col items-center cursor-pointer rounded-xl p-2 text-center transition active:scale-95 hover:bg-white/5"
              >
                <div
                  className="relative aspect-square w-20 overflow-hidden rounded-full shadow-md flex items-center justify-center"
                  style={{ border: '1px solid var(--hx-border-2)' }}
                >
                  <TrackArtwork
                    uri={artist.artworkUri}
                    seed={artist.name}
                    alt={artist.name}
                    kind="artist"
                    className="h-full w-full rounded-full"
                  />
                </div>
                <h4
                  className="mt-2 truncate text-xs font-semibold w-full transition-colors group-hover:text-[var(--hx-amber)]"
                  style={{ color: 'var(--hx-text-1)' }}
                >
                  {artist.name}
                </h4>
                <span
                  className="text-[10px]"
                  style={{ color: 'var(--hx-text-3)' }}
                >
                  {artist.trackCount} {artist.trackCount === 1 ? 'song' : 'songs'}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Quick Play Favorites */}
      {favorites.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Heart
                className="w-4 h-4"
                style={{ color: 'var(--hx-rose)', fill: 'var(--hx-rose)' }}
              />
              <h3 className="text-base font-bold" style={{ color: 'var(--hx-text-1)' }}>
                Quick Play Favorites
              </h3>
            </div>
            <button
              onClick={() => setActiveTab('favorites')}
              className="text-xs font-semibold flex items-center transition hover:opacity-80"
              style={{ color: 'var(--hx-amber)' }}
            >
              View all ({favorites.length}) <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div
            className="rounded-2xl p-1 space-y-1"
            style={{ border: '1px solid var(--hx-border-1)', background: 'var(--hx-bg-1)' }}
          >
            {favorites.slice(0, 4).map((track, i) => (
              <TrackListItem
                key={track.id}
                track={track}
                index={i}
                contextQueue={favorites}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
