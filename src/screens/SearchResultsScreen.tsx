import React from 'react';
import {
  Search,
  X,
  Music2,
  Disc3,
  Mic2,
  Tag,
  ListMusic,
  Folder,
  Play,
  Shuffle,
} from 'lucide-react';
import { useLibraryStore } from '../store/libraryStore';
import { usePlaylistStore } from '../store/playlistStore';
import { usePlayerStore } from '../store/playerStore';
import { searchLibrary, type SearchResults } from '../utils/search';
import { triggerHaptic } from '../utils/haptics';
import { TrackListItem } from '../components/TrackListItem';
import { AlbumCard } from '../components/AlbumCard';
import { ArtistCard } from '../components/ArtistCard';
import type { Album, Artist, Playlist } from '../types';

interface SearchResultsScreenProps {
  onClose: () => void;
}

export const SearchResultsScreen: React.FC<SearchResultsScreenProps> = ({ onClose }) => {
  const tracks = useLibraryStore((s) => s.tracks);
  const searchQuery = useLibraryStore((s) => s.searchQuery);
  const setSearchQuery = useLibraryStore((s) => s.setSearchQuery);
  const setSearchMode = useLibraryStore((s) => s.setSearchMode);
  const getAlbums = useLibraryStore((s) => s.getAlbums);
  const getArtists = useLibraryStore((s) => s.getArtists);
  const getGenres = useLibraryStore((s) => s.getGenres);
  const getFolders = useLibraryStore((s) => s.getFolders);

  const setSelectedAlbum = useLibraryStore((s) => s.setSelectedAlbum);
  const setSelectedArtist = useLibraryStore((s) => s.setSelectedArtist);
  const setSelectedFolder = useLibraryStore((s) => s.setSelectedFolder);
  const setActiveTab = useLibraryStore((s) => s.setActiveTab);
  const setLibrarySubTab = useLibraryStore((s) => s.setLibrarySubTab);

  const playlists = usePlaylistStore((s) => s.playlists);
  const playTrack = usePlayerStore((s) => s.playTrack);

  // Debounce typing → 120ms keeps input snappy while avoiding recompute thrash.
  const [debouncedQuery, setDebouncedQuery] = React.useState(searchQuery);
  React.useEffect(() => {
    const handle = window.setTimeout(() => setDebouncedQuery(searchQuery), 120);
    return () => window.clearTimeout(handle);
  }, [searchQuery]);

  const albums = React.useMemo(() => getAlbums(), [getAlbums, tracks]);
  const artists = React.useMemo(() => getArtists(), [getArtists, tracks]);
  const genres = React.useMemo(() => getGenres(), [getGenres, tracks]);
  const folders = React.useMemo(() => getFolders(), [getFolders, tracks]);

  const results: SearchResults = React.useMemo(
    () =>
      searchLibrary(debouncedQuery, {
        tracks,
        artists,
        albums,
        genres,
        playlists,
        folders,
      }),
    [debouncedQuery, tracks, artists, albums, genres, playlists, folders]
  );

  const handleClose = () => {
    triggerHaptic('light');
    setSearchMode(false);
    setSearchQuery('');
    onClose();
  };

  const handleClear = () => {
    triggerHaptic('light');
    setSearchQuery('');
  };

  // Esc closes the search overlay.
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePlayAllSongs = () => {
    if (results.songs.length === 0) return;
    triggerHaptic('medium');
    const context = results.songs.map((s) => s.item);
    playTrack(context[0], context, 0);
  };

  const handleShuffleSongs = () => {
    if (results.songs.length === 0) return;
    triggerHaptic('medium');
    const context = [...results.songs.map((s) => s.item)];
    for (let i = context.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [context[i], context[j]] = [context[j], context[i]];
    }
    playTrack(context[0], context, 0);
  };

  const handleAlbumTap = (album: Album) => {
    triggerHaptic('selection');
    setSelectedAlbum(album);
    setActiveTab('library');
    setLibrarySubTab('albums');
    setSearchMode(false);
  };

  const handleArtistTap = (artist: Artist) => {
    triggerHaptic('selection');
    setSelectedArtist(artist);
    setActiveTab('library');
    setLibrarySubTab('artists');
    setSearchMode(false);
  };

  const handlePlaylistTap = (playlist: Playlist) => {
    triggerHaptic('selection');
    setActiveTab('playlists');
    setSearchMode(false);
  };

  const handleFolderTap = (folderName: string) => {
    triggerHaptic('selection');
    setSelectedFolder(folderName);
    setActiveTab('library');
    setLibrarySubTab('folders');
    setSearchMode(false);
  };

  const handleGenreTap = (genreName: string) => {
    triggerHaptic('selection');
    // Genres are surfaced inside the library's songs list via text filter.
    setSearchQuery(genreName);
    setSearchMode(false);
    setActiveTab('library');
    setLibrarySubTab('songs');
  };

  return (
    <div className="space-y-7 pb-24">
      {/* Header */}
      <div className="flex items-center justify-between pt-3">
        <div>
          <span className="hx-eyebrow">Search</span>
          <h1
            className="text-3xl font-extrabold tracking-tight"
            style={{ color: 'var(--hx-text-1)', letterSpacing: '-0.02em' }}
          >
            Find your music
          </h1>
        </div>
        <button
          type="button"
          onClick={handleClose}
          className="flex h-10 w-10 items-center justify-center rounded-full transition active:scale-95"
          style={{
            background: 'var(--hx-bg-1)',
            border: '1px solid var(--hx-border-1)',
            color: 'var(--hx-text-2)',
          }}
          aria-label="Close search"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Search input */}
      <div className="relative">
        <Search
          className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4"
          style={{ color: 'var(--hx-text-3)' }}
        />
        <input
          type="text"
          autoFocus
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Songs, artists, albums, genres, playlists, folders…"
          className="w-full rounded-2xl py-3 pl-10 pr-10 text-sm transition"
          style={{
            border: '1px solid var(--hx-border-1)',
            background: 'var(--hx-bg-1)',
            color: 'var(--hx-text-1)',
            boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.2)',
          }}
          onFocus={(e) => {
            e.currentTarget.style.borderColor = 'var(--hx-amber)';
          }}
          onBlur={(e) => {
            e.currentTarget.style.borderColor = 'var(--hx-border-1)';
          }}
        />
        {searchQuery && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold"
            style={{ color: 'var(--hx-text-3)' }}
            aria-label="Clear search query"
          >
            Clear
          </button>
        )}
      </div>

      {/* Body */}
      {results.totalCount === 0 ? (
        <EmptyState query={debouncedQuery} />
      ) : (
        <>
          <ResultSummary results={results} />

          {results.songs.length > 0 && (
            <Section
              icon={<Music2 className="w-4 h-4" />}
              title="Songs"
              count={results.songs.length}
              actions={
                <>
                  <IconChip onClick={handlePlayAllSongs} label="Play all" icon={<Play className="w-3.5 h-3.5" />} />
                  <IconChip
                    onClick={handleShuffleSongs}
                    label="Shuffle"
                    icon={<Shuffle className="w-3.5 h-3.5" />}
                  />
                </>
              }
            >
              <div className="space-y-1.5">
                {results.songs.map((hit) => (
                  <TrackListItem
                    key={hit.item.id}
                    track={hit.item}
                    index={0}
                    contextQueue={results.songs.map((s) => s.item)}
                  />
                ))}
              </div>
            </Section>
          )}

          {results.artists.length > 0 && (
            <Section
              icon={<Mic2 className="w-4 h-4" />}
              title="Artists"
              count={results.artists.length}
            >
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {results.artists.map((hit) => (
                  <ArtistCard
                    key={hit.item.id}
                    artist={hit.item}
                    onClick={() => handleArtistTap(hit.item)}
                  />
                ))}
              </div>
            </Section>
          )}

          {results.albums.length > 0 && (
            <Section
              icon={<Disc3 className="w-4 h-4" />}
              title="Albums"
              count={results.albums.length}
            >
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {results.albums.map((hit) => (
                  <AlbumCard
                    key={hit.item.id}
                    album={hit.item}
                    onClick={() => handleAlbumTap(hit.item)}
                  />
                ))}
              </div>
            </Section>
          )}

          {results.playlists.length > 0 && (
            <Section
              icon={<ListMusic className="w-4 h-4" />}
              title="Playlists"
              count={results.playlists.length}
            >
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {results.playlists.map((hit) => (
                  <PlaylistRow
                    key={hit.item.id}
                    playlist={hit.item}
                    onClick={() => handlePlaylistTap(hit.item)}
                  />
                ))}
              </div>
            </Section>
          )}

          {results.genres.length > 0 && (
            <Section
              icon={<Tag className="w-4 h-4" />}
              title="Genres"
              count={results.genres.length}
            >
              <div className="flex flex-wrap gap-2">
                {results.genres.map((hit) => (
                  <button
                    key={hit.item.name}
                    type="button"
                    onClick={() => handleGenreTap(hit.item.name)}
                    className="flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold transition active:scale-95"
                    style={{
                      background: 'var(--hx-bg-1)',
                      border: '1px solid var(--hx-border-1)',
                      color: 'var(--hx-text-2)',
                    }}
                  >
                    <Tag className="w-3 h-3" style={{ color: 'var(--hx-amber)' }} />
                    <span>{hit.item.name}</span>
                    <span style={{ color: 'var(--hx-text-3)' }}>· {hit.item.count}</span>
                  </button>
                ))}
              </div>
            </Section>
          )}

          {results.folders.length > 0 && (
            <Section
              icon={<Folder className="w-4 h-4" />}
              title="Folders"
              count={results.folders.length}
            >
              <div className="grid grid-cols-1 gap-2">
                {results.folders.map((hit) => (
                  <FolderRow
                    key={hit.item.name}
                    name={hit.item.name}
                    count={hit.item.count}
                    onClick={() => handleFolderTap(hit.item.name)}
                  />
                ))}
              </div>
            </Section>
          )}
        </>
      )}
    </div>
  );
};

// --- Helpers -------------------------------------------------------------

const Section: React.FC<{
  icon: React.ReactNode;
  title: string;
  count: number;
  actions?: React.ReactNode;
  children: React.ReactNode;
}> = ({ icon, title, count, actions, children }) => (
  <section className="space-y-3">
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <span style={{ color: 'var(--hx-amber)' }}>{icon}</span>
        <h2 className="text-sm font-bold uppercase tracking-wider" style={{ color: 'var(--hx-text-1)' }}>
          {title}
        </h2>
        <span
          className="rounded-full px-2 py-0.5 text-[10px] font-bold"
          style={{ background: 'var(--hx-bg-2)', color: 'var(--hx-text-3)' }}
        >
          {count}
        </span>
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
    {children}
  </section>
);

const IconChip: React.FC<{
  onClick: () => void;
  label: string;
  icon: React.ReactNode;
}> = ({ onClick, label, icon }) => (
  <button
    type="button"
    onClick={onClick}
    className="flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition active:scale-95"
    style={{
      background: 'rgba(200,155,88,0.10)',
      color: 'var(--hx-amber)',
      border: '1px solid rgba(200,155,88,0.30)',
    }}
  >
    {icon}
    <span>{label}</span>
  </button>
);

const PlaylistRow: React.FC<{
  playlist: Playlist;
  onClick: () => void;
}> = ({ playlist, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="flex items-center gap-3 rounded-2xl p-2.5 text-left transition active:scale-[0.98]"
    style={{
      background: 'var(--hx-bg-1)',
      border: '1px solid var(--hx-border-1)',
    }}
  >
    <div
      className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl"
      style={{
        background: 'linear-gradient(135deg, rgba(200,155,88,0.25), rgba(200,155,88,0.05))',
        border: '1px solid var(--hx-border-1)',
        color: 'var(--hx-amber)',
      }}
    >
      <ListMusic className="w-5 h-5" />
    </div>
    <div className="min-w-0 flex-1">
      <h3 className="truncate text-sm font-semibold" style={{ color: 'var(--hx-text-1)' }}>
        {playlist.name}
      </h3>
      <p className="truncate text-xs" style={{ color: 'var(--hx-text-3)' }}>
        {playlist.trackIds.length} {playlist.trackIds.length === 1 ? 'track' : 'tracks'}
        {playlist.description ? ` · ${playlist.description}` : ''}
      </p>
    </div>
  </button>
);

const FolderRow: React.FC<{
  name: string;
  count: number;
  onClick: () => void;
}> = ({ name, count, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="flex items-center gap-3 rounded-2xl p-2.5 text-left transition active:scale-[0.98]"
    style={{
      background: 'var(--hx-bg-1)',
      border: '1px solid var(--hx-border-1)',
    }}
  >
    <div
      className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl"
      style={{
        background: 'var(--hx-bg-2)',
        color: 'var(--hx-amber)',
      }}
    >
      <Folder className="w-5 h-5" />
    </div>
    <div className="min-w-0 flex-1">
      <h3 className="truncate text-sm font-semibold" style={{ color: 'var(--hx-text-1)' }}>
        {name}
      </h3>
      <p className="truncate text-xs" style={{ color: 'var(--hx-text-3)' }}>
        {count} {count === 1 ? 'track' : 'tracks'}
      </p>
    </div>
  </button>
);

const ResultSummary: React.FC<{ results: SearchResults }> = ({ results }) => (
  <p className="text-xs" style={{ color: 'var(--hx-text-3)' }}>
    {results.totalCount} {results.totalCount === 1 ? 'result' : 'results'} for &ldquo;{results.query}&rdquo;
  </p>
);

const EmptyState: React.FC<{ query: string }> = ({ query }) => (
  <div
    className="flex flex-col items-center justify-center rounded-3xl px-6 py-16 text-center"
    style={{
      background: 'var(--hx-bg-1)',
      border: '1px dashed var(--hx-border-1)',
    }}
  >
    <div
      className="mb-4 flex h-14 w-14 items-center justify-center rounded-full"
      style={{
        background: 'rgba(200,155,88,0.10)',
        color: 'var(--hx-amber)',
      }}
    >
      <Search className="w-6 h-6" />
    </div>
    <h3 className="text-base font-bold" style={{ color: 'var(--hx-text-1)' }}>
      {query ? `No results for &ldquo;${query}&rdquo;` : 'Search your library'}
    </h3>
    <p className="mt-1 text-xs" style={{ color: 'var(--hx-text-3)' }}>
      Try a different word, or browse the Library tab to find what you&rsquo;re looking for.
    </p>
  </div>
);
