import React, { useState } from 'react';
import {
  Plus,
  Play,
  Shuffle,
  Trash2,
  Edit2,
  ChevronLeft,
  ListMusic,
  Music,
  ArrowUp,
  ArrowDown,
  X,
} from 'lucide-react';
import { usePlaylistStore } from '../store/playlistStore';
import { useLibraryStore } from '../store/libraryStore';
import { usePlayerStore } from '../store/playerStore';
import { Playlist, Track } from '../types';
import { TrackArtwork } from '../components/TrackArtwork';
import { formatTime } from '../utils/formatters';

export const PlaylistsScreen: React.FC = () => {
  const playlists = usePlaylistStore((s) => s.playlists);
  const activePlaylist = usePlaylistStore((s) => s.activePlaylist);
  const setActivePlaylist = usePlaylistStore((s) => s.setActivePlaylist);
  const setCreateModalOpen = usePlaylistStore((s) => s.setCreateModalOpen);
  const deletePlaylist = usePlaylistStore((s) => s.deletePlaylist);
  const renamePlaylist = usePlaylistStore((s) => s.renamePlaylist);
  const removeTrackFromPlaylist = usePlaylistStore((s) => s.removeTrackFromPlaylist);
  const reorderPlaylistTracks = usePlaylistStore((s) => s.reorderPlaylistTracks);

  const tracks = useLibraryStore((s) => s.tracks);
  const playTrack = usePlayerStore((s) => s.playTrack);

  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState('');

  // Map track IDs in the active playlist to actual Track objects
  const getPlaylistTracks = (pl: Playlist): Track[] => {
    const trackMap = new Map(tracks.map((t) => [t.id, t]));
    return pl.trackIds
      .map((id) => trackMap.get(id))
      .filter((t): t is Track => t !== undefined);
  };

  const handlePlayAll = (plTracks: Track[], shuffle: boolean = false) => {
    if (!plTracks.length) return;
    let list = [...plTracks];
    if (shuffle) {
      list = list.sort(() => Math.random() - 0.5);
    }
    playTrack(list[0], list, 0);
  };

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (activePlaylist && editedName.trim()) {
      await renamePlaylist(activePlaylist.id, editedName.trim());
      setIsEditingName(false);
    }
  };

  // --- Active Playlist Detail View ---
  if (activePlaylist) {
    const plTracks = getPlaylistTracks(activePlaylist);
    const totalDuration = plTracks.reduce((sum, t) => sum + t.duration, 0);

    return (
      <div className="space-y-6 pb-24 animate-fade-in pt-3">
        <button
          type="button"
          onClick={() => {
            setActivePlaylist(null);
            setIsEditingName(false);
          }}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition"
          style={{
            background: 'var(--hx-bg-1)',
            border: '1px solid var(--hx-border-1)',
            color: 'var(--hx-text-1)',
          }}
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to Playlists</span>
        </button>

        <div className="flex flex-col sm:flex-row items-center sm:items-end gap-5">
          <TrackArtwork
            uri={undefined}
            seed={activePlaylist.name}
            alt={activePlaylist.name}
            kind="playlist"
            className="relative aspect-square w-44 flex-shrink-0 overflow-hidden rounded-2xl shadow-2xl"
            style={{ border: '1px solid var(--hx-border-2)' }}
          />

          <div className="text-center sm:text-left flex-1 min-w-0">
            <span className="hx-eyebrow">Playlist</span>

            {isEditingName ? (
              <form onSubmit={handleRenameSubmit} className="mt-1 flex items-center gap-2">
                <input
                  type="text"
                  value={editedName}
                  onChange={(e) => setEditedName(e.target.value)}
                  className="rounded-xl px-3 py-1.5 text-lg font-bold focus:outline-none"
                  style={{
                    border: '1px solid var(--hx-border-2)',
                    background: 'var(--hx-bg-1)',
                    color: 'var(--hx-text-1)',
                  }}
                  autoFocus
                />
                <button type="submit" className="hx-cta">
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditingName(false)}
                  className="text-xs transition hover:opacity-80"
                  style={{ color: 'var(--hx-text-3)' }}
                >
                  Cancel
                </button>
              </form>
            ) : (
              <div className="flex items-center justify-center sm:justify-start gap-2 mt-0.5">
                <h1 className="hx-h1 truncate">{activePlaylist.name}</h1>
                <button
                  type="button"
                  onClick={() => {
                    setEditedName(activePlaylist.name);
                    setIsEditingName(true);
                  }}
                  className="p-1 transition hover:opacity-80"
                  style={{ color: 'var(--hx-text-3)' }}
                  title="Rename playlist"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
              </div>
            )}

            {activePlaylist.description && (
              <p className="text-xs mt-1" style={{ color: 'var(--hx-text-3)' }}>
                {activePlaylist.description}
              </p>
            )}

            <p className="text-xs mt-0.5" style={{ color: 'var(--hx-text-3)' }}>
              {plTracks.length} tracks • {formatTime(totalDuration)}
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
              <button
                type="button"
                disabled={plTracks.length === 0}
                onClick={() => handlePlayAll(plTracks, false)}
                className="flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold transition active:scale-95 disabled:opacity-50"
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
                disabled={plTracks.length === 0}
                onClick={() => handlePlayAll(plTracks, true)}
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

              <button
                type="button"
                onClick={() => {
                  if (confirm(`Delete playlist "${activePlaylist.name}"?`)) {
                    deletePlaylist(activePlaylist.id);
                  }
                }}
                className="p-2.5 rounded-full transition"
                style={{ color: 'var(--hx-text-3)' }}
                title="Delete playlist"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Tracks List with Reordering */}
        {plTracks.length === 0 ? (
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
              <Music className="w-8 h-8" />
            </div>
            <p
              className="text-sm font-semibold"
              style={{ color: 'var(--hx-text-1)' }}
            >
              This playlist has no songs yet
            </p>
            <p
              className="text-xs mt-1 max-w-xs"
              style={{ color: 'var(--hx-text-3)' }}
            >
              Go to Library or Home, click the three dots on any song, and select &quot;Add to Playlist&quot;.
            </p>
          </div>
        ) : (
          <div
            className="rounded-2xl p-1 space-y-1"
            style={{ border: '1px solid var(--hx-border-1)', background: 'var(--hx-bg-1)' }}
          >
            {plTracks.map((track, idx) => (
              <div
                key={`${track.id}_${idx}`}
                className="group flex items-center justify-between rounded-xl p-2.5 transition"
                style={{ border: '1px solid transparent' }}
              >
                <div
                  className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer"
                  onClick={() => playTrack(track, plTracks, idx)}
                >
                  <span
                    className="w-5 text-center text-xs font-mono"
                    style={{ color: 'var(--hx-text-3)' }}
                  >
                    {idx + 1}
                  </span>

                  <div className="relative h-10 w-10 flex-shrink-0">
                    <TrackArtwork
                      uri={track.artworkUri}
                      seed={track.album + track.artist}
                      alt={track.title}
                      kind="track"
                      className="h-full w-full rounded-lg"
                      style={{ border: '1px solid var(--hx-border-1)' }}
                    />
                    <div
                      className="absolute inset-0 flex items-center justify-center rounded-lg opacity-0 group-hover:opacity-100 transition"
                      style={{ background: 'rgba(0,0,0,0.5)' }}
                    >
                      <Play
                        className="w-4 h-4 ml-0.5"
                        style={{ fill: '#FAF7F4', color: '#FAF7F4' }}
                      />
                    </div>
                  </div>

                  <div className="min-w-0 flex-1">
                    <h4
                      className="truncate text-sm font-medium transition-colors group-hover:text-[var(--hx-amber)]"
                      style={{ color: 'var(--hx-text-1)' }}
                    >
                      {track.title}
                    </h4>
                    <p
                      className="truncate text-xs"
                      style={{ color: 'var(--hx-text-3)' }}
                    >
                      {track.artist}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 pl-2">
                  {/* Reorder Buttons */}
                  <div className="flex flex-col">
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => reorderPlaylistTracks(activePlaylist.id, idx, idx - 1)}
                        className="p-1 transition hover:opacity-80"
                        style={{ color: 'var(--hx-text-3)' }}
                        title="Move Up"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                    )}
                    {idx < plTracks.length - 1 && (
                      <button
                        type="button"
                        onClick={() => reorderPlaylistTracks(activePlaylist.id, idx, idx + 1)}
                        className="p-1 transition hover:opacity-80"
                        style={{ color: 'var(--hx-text-3)' }}
                        title="Move Down"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  <span
                    className="text-xs font-mono px-1 hidden sm:inline"
                    style={{ color: 'var(--hx-text-3)' }}
                  >
                    {formatTime(track.duration)}
                  </span>

                  <button
                    type="button"
                    onClick={() => removeTrackFromPlaylist(activePlaylist.id, track.id)}
                    className="p-1.5 transition hover:opacity-80"
                    style={{ color: 'var(--hx-rose)' }}
                    title="Remove from playlist"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // --- Playlists Index View ---
  return (
    <div className="space-y-5 pb-24 pt-3">
      <div className="flex items-center justify-between">
        <div>
          <span className="hx-eyebrow">Local Collections</span>
          <h1 className="hx-h1 mt-1">Playlists</h1>
        </div>

        <button
          type="button"
          id="new-playlist-btn"
          onClick={() => setCreateModalOpen(true)}
          className="hx-cta"
        >
          <Plus className="w-4 h-4" />
          <span>New Playlist</span>
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {playlists.map((pl) => {
          const plTracks = getPlaylistTracks(pl);

          return (
            <div
              key={pl.id}
              onClick={() => setActivePlaylist(pl)}
              className="group relative flex flex-col cursor-pointer rounded-2xl p-3 transition active:scale-[0.99]"
              style={{
                border: '1px solid var(--hx-border-1)',
                background: 'var(--hx-bg-1)',
              }}
            >
              <div className="relative aspect-square w-full overflow-hidden rounded-xl shadow-md">
                <TrackArtwork
                  uri={undefined}
                  seed={pl.name}
                  alt={pl.name}
                  kind="playlist"
                  className="h-full w-full rounded-xl"
                  style={{ border: '1px solid var(--hx-border-1)' }}
                />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePlayAll(plTracks, false);
                  }}
                  className="absolute bottom-2.5 right-2.5 flex h-9 w-9 items-center justify-center rounded-full shadow-xl opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all hover:scale-110 active:scale-95"
                  style={{ background: 'var(--hx-amber)', color: '#0A0909' }}
                >
                  <Play className="w-4 h-4 ml-0.5" style={{ fill: '#0A0909' }} />
                </button>
              </div>

              <div className="mt-2.5 min-w-0">
                <h4
                  className="truncate text-sm font-semibold transition-colors group-hover:text-[var(--hx-amber)]"
                  style={{ color: 'var(--hx-text-1)' }}
                >
                  {pl.name}
                </h4>
                <p
                  className="text-xs truncate"
                  style={{ color: 'var(--hx-text-3)' }}
                >
                  {plTracks.length} {plTracks.length === 1 ? 'track' : 'tracks'}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
