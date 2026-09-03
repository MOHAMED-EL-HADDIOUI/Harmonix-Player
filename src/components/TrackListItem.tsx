import React, { useState } from 'react';
import { Play, MoreVertical, Heart, Plus, ListPlus, Disc, User, Trash2 } from 'lucide-react';
import { Track } from '../types';
import { usePlayerStore } from '../store/playerStore';
import { useLibraryStore } from '../store/libraryStore';
import { usePlaylistStore } from '../store/playlistStore';
import { formatTime } from '../utils/formatters';
import { TrackArtwork } from './TrackArtwork';

interface TrackListItemProps {
  track: Track;
  index?: number;
  showIndex?: boolean;
  contextQueue?: Track[];
}

export const TrackListItem: React.FC<TrackListItemProps> = ({
  track,
  index,
  showIndex = false,
  contextQueue,
}) => {
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const playNext = usePlayerStore((s) => s.playNext);
  const addToQueue = usePlayerStore((s) => s.addToQueue);

  const toggleFavorite = useLibraryStore((s) => s.toggleFavorite);
  const deleteTrack = useLibraryStore((s) => s.deleteTrack);
  const setSelectedAlbum = useLibraryStore((s) => s.setSelectedAlbum);
  const setSelectedArtist = useLibraryStore((s) => s.setSelectedArtist);
  const getAlbums = useLibraryStore((s) => s.getAlbums);
  const getArtists = useLibraryStore((s) => s.getArtists);
  const setActiveTab = useLibraryStore((s) => s.setActiveTab);

  const setAddTrackModalTrack = usePlaylistStore((s) => s.setAddTrackModalTrack);

  const [menuOpen, setMenuOpen] = useState(false);

  const isCurrent = currentTrack?.id === track.id;

  const handlePlay = () => {
    playTrack(track, contextQueue, index);
  };

  const handleGoToAlbum = () => {
    const albums = getAlbums();
    const found = albums.find((a) => a.name.toLowerCase() === track.album.toLowerCase());
    if (found) {
      setSelectedAlbum(found);
      setActiveTab('library');
    }
    setMenuOpen(false);
  };

  const handleGoToArtist = () => {
    const artists = getArtists();
    const found = artists.find((a) => a.name.toLowerCase() === track.artist.toLowerCase());
    if (found) {
      setSelectedArtist(found);
      setActiveTab('library');
    }
    setMenuOpen(false);
  };

  return (
    <div
      className="group relative flex items-center justify-between rounded-xl px-3 py-2 transition-all"
      style={
        isCurrent
          ? {
              background: 'rgba(200,155,88,0.08)',
              border: '1px solid rgba(200,155,88,0.35)',
              boxShadow: '0 2px 8px -4px rgba(200,155,88,0.25)',
            }
          : {
              border: '1px solid transparent',
            }
      }
    >
      {/* Left: Index/Artwork and Titles */}
      <div className="flex min-w-0 flex-1 items-center gap-3 cursor-pointer" onClick={handlePlay}>
        {showIndex && index !== undefined ? (
          <span
            className="w-5 text-center text-xs font-semibold"
            style={{ color: 'var(--hx-text-3)' }}
          >
            {isCurrent && isPlaying ? (
              <span
                className="flex h-2 w-2 mx-auto rounded-full animate-pulse"
                style={{ background: 'var(--hx-amber)' }}
              />
            ) : (
              index + 1
            )}
          </span>
        ) : null}

        <div
          className="relative h-10 w-10 flex-shrink-0 overflow-hidden rounded-lg"
        >
          <TrackArtwork
            uri={track.artworkUri}
            seed={track.album + track.artist}
            alt={track.title}
            kind="track"
            className="h-10 w-10"
          />

          {/* Hover Play Button */}
          <div
            className="absolute inset-0 flex items-center justify-center transition-opacity"
            style={{
              background: 'rgba(0,0,0,0.55)',
              opacity: isCurrent ? 1 : 0,
            }}
          >
            <Play
              className="w-4 h-4 ml-0.5"
              style={{ fill: '#FAF7F4', color: '#FAF7F4' }}
            />
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <h4
            className="truncate text-sm font-medium leading-snug"
            style={{
              color: isCurrent
                ? 'var(--hx-amber)'
                : 'var(--hx-text-1)',
              fontWeight: isCurrent ? 600 : 500,
            }}
          >
            {track.title}
          </h4>
          <p
            className="truncate text-xs"
            style={{ color: 'var(--hx-text-3)' }}
          >
            {track.artist} • <span style={{ color: 'var(--hx-text-3)', opacity: 0.7 }}>{track.album}</span>
          </p>
        </div>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2 pl-2">
        <span
          className="hidden sm:inline-block text-xs font-mono"
          style={{ color: 'var(--hx-text-3)' }}
        >
          {formatTime(track.duration)}
        </span>

        {/* Favorite Button */}
        <button
          type="button"
          onClick={() => toggleFavorite(track.id)}
          className="p-1.5 transition"
          style={{ color: 'var(--hx-text-3)' }}
          aria-label="Toggle Favorite"
        >
          <Heart
            className="w-4 h-4"
            style={
              track.isFavorite
                ? { fill: 'var(--hx-rose)', color: 'var(--hx-rose)' }
                : { opacity: 0.4 }
            }
          />
        </button>

        {/* More Options Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            className="p-1.5 transition rounded-lg"
            style={{ color: 'var(--hx-text-3)' }}
            aria-label="More Options"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {menuOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setMenuOpen(false)}
              />
              <div
                className="absolute right-0 top-8 z-50 w-48 rounded-xl p-1.5 shadow-2xl backdrop-blur-xl"
                style={{
                  border: '1px solid var(--hx-border-2)',
                  background: 'var(--hx-bg-1)',
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    playNext(track);
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition"
                  style={{ color: 'var(--hx-text-1)' }}
                >
                  <Plus className="w-3.5 h-3.5" style={{ color: 'var(--hx-amber)' }} />
                  Play Next
                </button>

                <button
                  type="button"
                  onClick={() => {
                    addToQueue(track);
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition"
                  style={{ color: 'var(--hx-text-1)' }}
                >
                  <ListPlus className="w-3.5 h-3.5" style={{ color: 'var(--hx-amber)' }} />
                  Add to Queue
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAddTrackModalTrack(track);
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition"
                  style={{ color: 'var(--hx-text-1)' }}
                >
                  <ListPlus className="w-3.5 h-3.5" style={{ color: 'var(--hx-amber)' }} />
                  Add to Playlist...
                </button>

                {track.album && (
                  <button
                    type="button"
                    onClick={handleGoToAlbum}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition"
                    style={{ color: 'var(--hx-text-1)' }}
                  >
                    <Disc className="w-3.5 h-3.5" style={{ color: 'var(--hx-text-3)' }} />
                    View Album
                  </button>
                )}

                {track.artist && (
                  <button
                    type="button"
                    onClick={handleGoToArtist}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition"
                    style={{ color: 'var(--hx-text-1)' }}
                  >
                    <User className="w-3.5 h-3.5" style={{ color: 'var(--hx-text-3)' }} />
                    View Artist
                  </button>
                )}

                <div
                  className="my-1"
                  style={{ borderTop: '1px solid var(--hx-border-1)' }}
                />

                <button
                  type="button"
                  onClick={() => {
                    deleteTrack(track.id);
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition"
                  style={{ color: 'var(--hx-rose)' }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete from Library
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
