import React, { useState } from 'react';
import {
  Play,
  Shuffle,
  ArrowUpDown,
  FolderSearch,
  ChevronLeft,
  Disc,
  User,
  Folder,
  Music2,
  Tags,
} from 'lucide-react';
import { useLibraryStore } from '../store/libraryStore';
import { usePlayerStore } from '../store/playerStore';
import { LibrarySubTab, SortOption, Track } from '../types';
import { TrackListItem } from '../components/TrackListItem';
import { AlbumCard } from '../components/AlbumCard';
import { ArtistCard } from '../components/ArtistCard';
import { TrackArtwork } from '../components/TrackArtwork';
import { formatTime } from '../utils/formatters';

export const LibraryScreen: React.FC = () => {
  const librarySubTab = useLibraryStore((s) => s.librarySubTab);
  const setLibrarySubTab = useLibraryStore((s) => s.setLibrarySubTab);
  const sortOption = useLibraryStore((s) => s.sortOption);
  const sortDirection = useLibraryStore((s) => s.sortDirection);
  const setSort = useLibraryStore((s) => s.setSort);
  const searchQuery = useLibraryStore((s) => s.searchQuery);
  const setSearchQuery = useLibraryStore((s) => s.setSearchQuery);
  const setPermissionModalOpen = useLibraryStore((s) => s.setPermissionModalOpen);

  const selectedAlbum = useLibraryStore((s) => s.selectedAlbum);
  const setSelectedAlbum = useLibraryStore((s) => s.setSelectedAlbum);
  const selectedArtist = useLibraryStore((s) => s.selectedArtist);
  const setSelectedArtist = useLibraryStore((s) => s.setSelectedArtist);
  const selectedFolder = useLibraryStore((s) => s.selectedFolder);
  const setSelectedFolder = useLibraryStore((s) => s.setSelectedFolder);

  const tracks = useLibraryStore((s) => s.tracks);
  const getSortedFilteredTracks = useLibraryStore((s) => s.getSortedFilteredTracks);
  const getAlbums = useLibraryStore((s) => s.getAlbums);
  const getArtists = useLibraryStore((s) => s.getArtists);
  const getGenres = useLibraryStore((s) => s.getGenres);
  const getFolders = useLibraryStore((s) => s.getFolders);

  const playTrack = usePlayerStore((s) => s.playTrack);

  const [selectedGenre, setSelectedGenre] = useState<string | null>(null);

  const subTabs: { id: LibrarySubTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'songs', label: 'All Songs', icon: Music2 },
    { id: 'albums', label: 'Albums', icon: Disc },
    { id: 'artists', label: 'Artists', icon: User },
    { id: 'genres', label: 'Genres', icon: Tags },
    { id: 'folders', label: 'Folders', icon: Folder },
  ];

  const sortOptions: { id: SortOption; label: string }[] = [
    { id: 'title', label: 'Title' },
    { id: 'artist', label: 'Artist' },
    { id: 'album', label: 'Album' },
    { id: 'dateAdded', label: 'Date Added' },
    { id: 'duration', label: 'Duration' },
    { id: 'playCount', label: 'Most Played' },
  ];

  const displayTracks = React.useMemo(() => {
    let list = getSortedFilteredTracks();
    if (selectedGenre) {
      list = list.filter((t) => t.genre === selectedGenre);
    }
    return list;
  }, [getSortedFilteredTracks, tracks, searchQuery, sortOption, sortDirection, selectedGenre]);

  const albums = React.useMemo(() => getAlbums(), [getAlbums, tracks]);
  const artists = React.useMemo(() => getArtists(), [getArtists, tracks]);
  const genres = React.useMemo(() => getGenres(), [getGenres, tracks]);
  const folders = React.useMemo(() => getFolders(), [getFolders, tracks]);

  const handlePlayAll = (trackList: Track[], shuffle: boolean = false) => {
    if (!trackList.length) return;
    let list = [...trackList];
    if (shuffle) {
      list = list.sort(() => Math.random() - 0.5);
    }
    playTrack(list[0], list, 0);
  };

  // --- Drill-down: Album Detail View ---
  if (selectedAlbum) {
    const totalDuration = selectedAlbum.tracks.reduce((acc, t) => acc + t.duration, 0);

    return (
      <div className="space-y-6 pb-24 animate-fade-in pt-3">
        <button
          type="button"
          onClick={() => setSelectedAlbum(null)}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition"
          style={{
            background: 'var(--hx-bg-1)',
            border: '1px solid var(--hx-border-1)',
            color: 'var(--hx-text-1)',
          }}
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to Albums</span>
        </button>

        <div className="flex flex-col sm:flex-row items-center sm:items-end gap-5">
          <TrackArtwork
            uri={selectedAlbum.artworkUri}
            seed={selectedAlbum.name + selectedAlbum.artist}
            alt={selectedAlbum.name}
            kind="album"
            className="relative aspect-square w-44 flex-shrink-0 overflow-hidden rounded-2xl shadow-2xl"
            style={{ border: '1px solid var(--hx-border-2)' }}
          />

          <div className="text-center sm:text-left flex-1 min-w-0">
            <span className="hx-eyebrow">Album</span>
            <h1 className="hx-h1 mt-1 truncate">{selectedAlbum.name}</h1>
            <p
              className="text-sm font-semibold mt-1"
              style={{ color: 'var(--hx-text-2)' }}
            >
              {selectedAlbum.artist}
            </p>
            <p
              className="text-xs mt-0.5"
              style={{ color: 'var(--hx-text-3)' }}
            >
              {selectedAlbum.trackCount} tracks • {formatTime(totalDuration)}
              {selectedAlbum.year ? ` • ${selectedAlbum.year}` : ''}
            </p>

            <div className="mt-4 flex items-center justify-center sm:justify-start gap-3">
              <button
                type="button"
                onClick={() => handlePlayAll(selectedAlbum.tracks, false)}
                className="flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold transition active:scale-95"
                style={{
                  background: 'var(--hx-amber)',
                  color: '#0A0909',
                  boxShadow: '0 8px 24px -8px rgba(200,155,88,0.45)',
                }}
              >
                <Play className="w-4 h-4" style={{ fill: '#0A0909' }} />
                <span>Play All</span>
              </button>

              <button
                type="button"
                onClick={() => handlePlayAll(selectedAlbum.tracks, true)}
                className="hx-pill"
                style={{
                  background: 'var(--hx-bg-1)',
                  border: '1px solid var(--hx-border-1)',
                  color: 'var(--hx-text-1)',
                  padding: '0.625rem 1rem',
                }}
              >
                <Shuffle className="w-4 h-4" />
                <span>Shuffle</span>
              </button>
            </div>
          </div>
        </div>

        <div
          className="rounded-2xl p-1 space-y-1"
          style={{ border: '1px solid var(--hx-border-1)', background: 'var(--hx-bg-1)' }}
        >
          {selectedAlbum.tracks.map((track, idx) => (
            <TrackListItem
              key={track.id}
              track={track}
              index={idx}
              showIndex
              contextQueue={selectedAlbum.tracks}
            />
          ))}
        </div>
      </div>
    );
  }

  // --- Drill-down: Artist Detail View ---
  if (selectedArtist) {
    return (
      <div className="space-y-6 pb-24 animate-fade-in pt-3">
        <button
          type="button"
          onClick={() => setSelectedArtist(null)}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition"
          style={{
            background: 'var(--hx-bg-1)',
            border: '1px solid var(--hx-border-1)',
            color: 'var(--hx-text-1)',
          }}
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to Artists</span>
        </button>

        <div className="flex flex-col sm:flex-row items-center sm:items-end gap-5">
          <TrackArtwork
            uri={selectedArtist.artworkUri}
            seed={selectedArtist.name}
            alt={selectedArtist.name}
            kind="artist"
            className="relative aspect-square w-40 flex-shrink-0 overflow-hidden rounded-full shadow-2xl"
            style={{ border: '2px solid var(--hx-border-2)' }}
          />

          <div className="text-center sm:text-left flex-1 min-w-0">
            <span className="hx-eyebrow">Artist</span>
            <h1 className="hx-h1 mt-1 truncate">{selectedArtist.name}</h1>
            <p
              className="text-xs mt-1"
              style={{ color: 'var(--hx-text-3)' }}
            >
              {selectedArtist.trackCount} {selectedArtist.trackCount === 1 ? 'song' : 'songs'} • {selectedArtist.albumCount} {selectedArtist.albumCount === 1 ? 'album' : 'albums'}
            </p>

            <div className="mt-4 flex items-center justify-center sm:justify-start gap-3">
              <button
                type="button"
                onClick={() => handlePlayAll(selectedArtist.tracks, false)}
                className="flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold transition active:scale-95"
                style={{
                  background: 'var(--hx-amber)',
                  color: '#0A0909',
                  boxShadow: '0 8px 24px -8px rgba(200,155,88,0.45)',
                }}
              >
                <Play className="w-4 h-4" style={{ fill: '#0A0909' }} />
                <span>Play All</span>
              </button>

              <button
                type="button"
                onClick={() => handlePlayAll(selectedArtist.tracks, true)}
                className="hx-pill"
                style={{
                  background: 'var(--hx-bg-1)',
                  border: '1px solid var(--hx-border-1)',
                  color: 'var(--hx-text-1)',
                  padding: '0.625rem 1rem',
                }}
              >
                <Shuffle className="w-4 h-4" />
                <span>Shuffle</span>
              </button>
            </div>
          </div>
        </div>

        <div
          className="rounded-2xl p-1 space-y-1"
          style={{ border: '1px solid var(--hx-border-1)', background: 'var(--hx-bg-1)' }}
        >
          {selectedArtist.tracks.map((track, idx) => (
            <TrackListItem
              key={track.id}
              track={track}
              index={idx}
              showIndex
              contextQueue={selectedArtist.tracks}
            />
          ))}
        </div>
      </div>
    );
  }

  // --- Drill-down: Folder Detail View ---
  if (selectedFolder) {
    const folders = getFolders();
    const folderData = folders.find((f) => f.name === selectedFolder);
    const folderTracks = folderData ? folderData.tracks : [];

    return (
      <div className="space-y-6 pb-24 animate-fade-in pt-3">
        <button
          type="button"
          onClick={() => setSelectedFolder(null)}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition"
          style={{
            background: 'var(--hx-bg-1)',
            border: '1px solid var(--hx-border-1)',
            color: 'var(--hx-text-1)',
          }}
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to Folders</span>
        </button>

        <div className="flex items-center gap-4">
          <div
            className="flex h-14 w-14 items-center justify-center rounded-2xl shadow-lg"
            style={{
              background: 'rgba(200,155,88,0.12)',
              color: 'var(--hx-amber)',
              border: '1px solid var(--hx-border-2)',
            }}
          >
            <Folder className="w-7 h-7" />
          </div>
          <div>
            <span className="hx-eyebrow">Folder</span>
            <h2
              className="text-xl font-black mt-0.5"
              style={{ color: 'var(--hx-text-1)' }}
            >
              {selectedFolder}
            </h2>
            <p className="text-xs" style={{ color: 'var(--hx-text-3)' }}>
              {folderTracks.length} audio files
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => handlePlayAll(folderTracks, false)}
            className="flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold transition active:scale-95"
            style={{
              background: 'var(--hx-amber)',
              color: '#0A0909',
              boxShadow: '0 8px 24px -8px rgba(200,155,88,0.45)',
            }}
          >
            <Play className="w-4 h-4" style={{ fill: '#0A0909' }} />
            <span>Play All</span>
          </button>
          <button
            type="button"
            onClick={() => handlePlayAll(folderTracks, true)}
            className="hx-pill"
            style={{
              background: 'var(--hx-bg-1)',
              border: '1px solid var(--hx-border-1)',
              color: 'var(--hx-text-1)',
              padding: '0.625rem 1rem',
            }}
          >
            <Shuffle className="w-4 h-4" />
            <span>Shuffle</span>
          </button>
        </div>

        <div
          className="rounded-2xl p-1 space-y-1"
          style={{ border: '1px solid var(--hx-border-1)', background: 'var(--hx-bg-1)' }}
        >
          {folderTracks.map((track, idx) => (
            <TrackListItem
              key={track.id}
              track={track}
              index={idx}
              showIndex
              contextQueue={folderTracks}
            />
          ))}
        </div>
      </div>
    );
  }

  // --- Main Library Subtabs ---
  return (
    <div className="space-y-5 pb-24 pt-3">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div>
          <span className="hx-eyebrow">Local Storage</span>
          <h1 className="hx-h1 mt-1">Your Library</h1>
        </div>

        <button
          type="button"
          onClick={() => setPermissionModalOpen(true)}
          className="hx-pill shrink-0"
        >
          <FolderSearch className="w-3.5 h-3.5" />
          <span>Scan Files</span>
        </button>
      </div>

      {/* Segmented Subtabs Bar */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
        {subTabs.map((tab) => {
          const isActive = librarySubTab === tab.id;
          const Icon = tab.icon;

          return (
            <button
              key={tab.id}
              type="button"
              id={`library-subtab-${tab.id}`}
              onClick={() => {
                setLibrarySubTab(tab.id);
                setSelectedGenre(null);
              }}
              className="flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-all"
              style={
                isActive
                  ? {
                      background: 'var(--hx-amber)',
                      color: '#0A0909',
                      border: '1px solid var(--hx-amber)',
                      boxShadow: '0 4px 16px -4px rgba(200,155,88,0.45)',
                    }
                  : {
                      background: 'var(--hx-bg-1)',
                      color: 'var(--hx-text-3)',
                      border: '1px solid var(--hx-border-1)',
                    }
              }
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Subtab: All Songs */}
      {librarySubTab === 'songs' && (
        <div className="space-y-3">
          {/* Controls Bar: Play All, Shuffle, Sort Selector */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                id="library-play-all-btn"
                onClick={() => handlePlayAll(displayTracks, false)}
                className="hx-cta"
              >
                <Play className="w-3.5 h-3.5" style={{ fill: '#0A0909' }} />
                <span>Play All</span>
              </button>

              <button
                type="button"
                id="library-shuffle-btn"
                onClick={() => handlePlayAll(displayTracks, true)}
                className="hx-pill"
                style={{
                  background: 'var(--hx-bg-1)',
                  border: '1px solid var(--hx-border-1)',
                  color: 'var(--hx-text-1)',
                }}
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Shuffle</span>
              </button>
            </div>

            {/* Sort Selector */}
            <div className="flex items-center gap-2">
              <ArrowUpDown
                className="w-3.5 h-3.5"
                style={{ color: 'var(--hx-text-3)' }}
              />
              <select
                value={sortOption}
                onChange={(e) => setSort(e.target.value as SortOption)}
                className="rounded-lg px-2.5 py-1 text-xs font-semibold focus:outline-none"
                style={{
                  border: '1px solid var(--hx-border-1)',
                  background: 'var(--hx-bg-1)',
                  color: 'var(--hx-text-1)',
                }}
              >
                {sortOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    Sort by: {opt.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setSort(sortOption, sortDirection === 'asc' ? 'desc' : 'asc')}
                className="rounded-lg px-2 py-1 text-xs font-bold transition"
                style={{
                  border: '1px solid var(--hx-border-1)',
                  background: 'var(--hx-bg-1)',
                  color: 'var(--hx-text-3)',
                }}
                title="Toggle Sort Direction"
              >
                {sortDirection.toUpperCase()}
              </button>
            </div>
          </div>

          {/* Songs List */}
          {displayTracks.length === 0 ? (
            <div
              className="flex flex-col items-center justify-center rounded-2xl p-10 text-center"
              style={{
                border: '1px dashed var(--hx-border-2)',
                background: 'var(--hx-bg-1)',
              }}
            >
              <div
                className="flex h-16 w-16 items-center justify-center rounded-full mb-3"
                style={{
                  background: 'rgba(200,155,88,0.12)',
                  color: 'var(--hx-amber)',
                }}
              >
                <Music2 className="w-8 h-8" />
              </div>
              <h3 className="text-base font-bold" style={{ color: 'var(--hx-text-1)' }}>
                No songs found
              </h3>
              <p
                className="text-xs mt-1 max-w-xs"
                style={{ color: 'var(--hx-text-3)' }}
              >
                {searchQuery
                  ? `No matches for "${searchQuery}"`
                  : 'Scan your device to index your local audio collection.'}
              </p>
              <button
                type="button"
                onClick={() => setPermissionModalOpen(true)}
                className="mt-4 hx-cta"
              >
                <FolderSearch className="w-3.5 h-3.5" />
                <span>Scan Local Files</span>
              </button>
            </div>
          ) : (
            <div
              className="rounded-2xl p-1 space-y-1"
              style={{ border: '1px solid var(--hx-border-1)', background: 'var(--hx-bg-1)' }}
            >
              <div
                className="text-[11px] font-semibold px-3 pt-2 pb-1"
                style={{ color: 'var(--hx-text-3)' }}
              >
                Showing {displayTracks.length} {displayTracks.length === 1 ? 'track' : 'tracks'}
              </div>
              {displayTracks.map((track, i) => (
                <TrackListItem
                  key={track.id}
                  track={track}
                  index={i}
                  showIndex
                  contextQueue={displayTracks}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Subtab: Albums */}
      {librarySubTab === 'albums' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {albums.map((album) => (
              <AlbumCard
                key={album.id}
                album={album}
                onClick={() => setSelectedAlbum(album)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Subtab: Artists */}
      {librarySubTab === 'artists' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {artists.map((artist) => (
              <ArtistCard
                key={artist.id}
                artist={artist}
                onClick={() => setSelectedArtist(artist)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Subtab: Genres */}
      {librarySubTab === 'genres' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {selectedGenre && (
              <button
                type="button"
                onClick={() => setSelectedGenre(null)}
                className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition"
                style={{
                  background: 'var(--hx-amber)',
                  color: '#0A0909',
                  border: '1px solid var(--hx-amber)',
                  boxShadow: '0 4px 16px -4px rgba(200,155,88,0.45)',
                }}
              >
                <span>✕ Clear:</span>
                <span style={{ opacity: 0.85 }}>{selectedGenre}</span>
              </button>
            )}
            {genres.map((genre) => {
              const isSelected = selectedGenre === genre.name;
              return (
                <button
                  key={genre.name}
                  type="button"
                  onClick={() => setSelectedGenre(isSelected ? null : genre.name)}
                  className="flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition"
                  style={
                    isSelected
                      ? {
                          background: 'var(--hx-amber)',
                          color: '#0A0909',
                          border: '1px solid var(--hx-amber)',
                        }
                      : {
                          background: 'var(--hx-bg-1)',
                          color: 'var(--hx-text-1)',
                          border: '1px solid var(--hx-border-1)',
                        }
                  }
                >
                  <span>{genre.name}</span>
                  <span
                    className="text-[10px] font-mono"
                    style={{ color: isSelected ? 'rgba(10,9,9,0.7)' : 'var(--hx-text-3)' }}
                  >
                    ({genre.count})
                  </span>
                </button>
              );
            })}
          </div>

          <div
            className="rounded-2xl p-1 space-y-1"
            style={{ border: '1px solid var(--hx-border-1)', background: 'var(--hx-bg-1)' }}
          >
            {displayTracks.map((track, i) => (
              <TrackListItem
                key={track.id}
                track={track}
                index={i}
                showIndex
                contextQueue={displayTracks}
              />
            ))}
          </div>
        </div>
      )}

      {/* Subtab: Folders */}
      {librarySubTab === 'folders' && (
        <div className="space-y-2">
          {folders.map((folder) => (
            <div
              key={folder.name}
              onClick={() => setSelectedFolder(folder.name)}
              className="flex items-center justify-between rounded-xl p-3.5 cursor-pointer transition active:scale-[0.99]"
              style={{
                border: '1px solid var(--hx-border-1)',
                background: 'var(--hx-bg-1)',
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-xl"
                  style={{
                    background: 'rgba(200,155,88,0.12)',
                    color: 'var(--hx-amber)',
                    border: '1px solid var(--hx-border-2)',
                  }}
                >
                  <Folder className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h4
                    className="text-sm font-bold truncate"
                    style={{ color: 'var(--hx-text-1)' }}
                  >
                    {folder.name}
                  </h4>
                  <p className="text-xs" style={{ color: 'var(--hx-text-3)' }}>
                    {folder.count} tracks
                  </p>
                </div>
              </div>
              <ChevronLeft
                className="w-4 h-4 rotate-180"
                style={{ color: 'var(--hx-text-3)' }}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
