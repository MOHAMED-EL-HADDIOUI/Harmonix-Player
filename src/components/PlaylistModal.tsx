import React, { useState } from 'react';
import { X, ListMusic, Plus, Check } from 'lucide-react';
import { usePlaylistStore } from '../store/playlistStore';

export const PlaylistModal: React.FC = () => {
  const isCreateModalOpen = usePlaylistStore((s) => s.isCreateModalOpen);
  const setCreateModalOpen = usePlaylistStore((s) => s.setCreateModalOpen);
  const addTrackModalTrack = usePlaylistStore((s) => s.addTrackModalTrack);
  const setAddTrackModalTrack = usePlaylistStore((s) => s.setAddTrackModalTrack);
  const playlists = usePlaylistStore((s) => s.playlists);
  const createPlaylist = usePlaylistStore((s) => s.createPlaylist);
  const addTrackToPlaylist = usePlaylistStore((s) => s.addTrackToPlaylist);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [addedPlaylists, setAddedPlaylists] = useState<Set<string>>(new Set());

  // Show nothing if neither modal is triggered
  if (!isCreateModalOpen && !addTrackModalTrack) return null;

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const newPl = await createPlaylist(name.trim(), description.trim());
    if (addTrackModalTrack) {
      await addTrackToPlaylist(newPl.id, addTrackModalTrack.id);
    }
    setName('');
    setDescription('');
    setCreateModalOpen(false);
  };

  const handleToggleTrackInPlaylist = async (playlistId: string) => {
    if (!addTrackModalTrack) return;
    await addTrackToPlaylist(playlistId, addTrackModalTrack.id);
    setAddedPlaylists((prev) => new Set(prev).add(playlistId));
  };

  return (
    <div
      id="playlist-modal-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xl animate-fade-in"
      style={{ background: 'rgba(0,0,0,0.75)' }}
      onClick={() => {
        setCreateModalOpen(false);
        setAddTrackModalTrack(null);
      }}
    >
      <div
        className="relative w-full max-w-md overflow-hidden rounded-3xl p-6 shadow-2xl"
        style={{
          border: '1px solid var(--hx-border-2)',
          background: 'var(--hx-bg-1)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => {
            setCreateModalOpen(false);
            setAddTrackModalTrack(null);
          }}
          className="absolute top-5 right-5 flex h-9 w-9 items-center justify-center rounded-full active:scale-95 transition"
          style={{
            background: 'var(--hx-bg-2)',
            color: 'var(--hx-text-3)',
            border: '1px solid var(--hx-border-1)',
          }}
        >
          <X className="w-5 h-5" />
        </button>

        {/* If adding a track to an existing playlist */}
        {addTrackModalTrack && !isCreateModalOpen ? (
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div
                className="flex h-11 w-11 items-center justify-center rounded-xl"
                style={{
                  background: 'rgba(200,155,88,0.15)',
                  border: '1px solid rgba(200,155,88,0.4)',
                  color: 'var(--hx-amber)',
                }}
              >
                <ListMusic className="w-6 h-6" />
              </div>
              <div>
                <h3
                  className="text-base font-bold"
                  style={{ color: 'var(--hx-text-1)' }}
                >
                  Add to Playlist
                </h3>
                <p
                  className="text-xs truncate max-w-[240px]"
                  style={{ color: 'var(--hx-text-3)' }}
                >
                  &quot;{addTrackModalTrack.title}&quot; by {addTrackModalTrack.artist}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setCreateModalOpen(true)}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed p-3 text-xs font-semibold transition mb-4"
              style={{
                borderColor: 'rgba(200,155,88,0.4)',
                background: 'var(--hx-bg-2)',
                color: 'var(--hx-text-1)',
              }}
            >
              <Plus className="w-4 h-4" style={{ color: 'var(--hx-amber)' }} />
              <span>Create New Playlist</span>
            </button>

            <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
              {playlists.map((pl) => {
                const isAlreadyIn = pl.trackIds.includes(addTrackModalTrack.id) || addedPlaylists.has(pl.id);

                return (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => !isAlreadyIn && handleToggleTrackInPlaylist(pl.id)}
                    className="flex w-full items-center justify-between rounded-xl border p-3 text-left transition"
                    style={
                      isAlreadyIn
                        ? {
                            borderColor: 'rgba(200,155,88,0.45)',
                            background: 'rgba(200,155,88,0.1)',
                          }
                        : {
                            borderColor: 'var(--hx-border-1)',
                            background: 'var(--hx-bg-2)',
                          }
                    }
                  >
                    <div>
                      <h4
                        className="text-sm font-semibold"
                        style={{ color: 'var(--hx-text-1)' }}
                      >
                        {pl.name}
                      </h4>
                      <p
                        className="text-xs"
                        style={{ color: 'var(--hx-text-3)' }}
                      >
                        {pl.trackIds.length} tracks
                      </p>
                    </div>

                    {isAlreadyIn ? (
                      <span
                        className="flex items-center gap-1 text-xs font-semibold"
                        style={{ color: 'var(--hx-amber)' }}
                      >
                        <Check className="w-4 h-4" />
                        Added
                      </span>
                    ) : (
                      <span
                        className="text-xs font-semibold"
                        style={{ color: 'var(--hx-text-3)' }}
                      >
                        + Add
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          /* Creating a new playlist */
          <form onSubmit={handleCreateSubmit}>
            <div className="flex items-center gap-3 mb-4">
              <div
                className="flex h-11 w-11 items-center justify-center rounded-xl"
                style={{
                  background: 'rgba(200,155,88,0.15)',
                  border: '1px solid rgba(200,155,88,0.4)',
                  color: 'var(--hx-amber)',
                }}
              >
                <ListMusic className="w-6 h-6" />
              </div>
              <div>
                <h3
                  className="text-base font-bold"
                  style={{ color: 'var(--hx-text-1)' }}
                >
                  Create New Playlist
                </h3>
                <p
                  className="text-xs"
                  style={{ color: 'var(--hx-text-3)' }}
                >
                  Organize your local songs
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label
                  className="block text-xs font-semibold mb-1.5"
                  style={{ color: 'var(--hx-text-1)' }}
                >
                  Playlist Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Workout Hits, Chill Beats..."
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl px-3.5 py-2.5 text-sm focus:outline-none"
                  style={{
                    border: '1px solid var(--hx-border-1)',
                    background: 'var(--hx-bg-2)',
                    color: 'var(--hx-text-1)',
                  }}
                  autoFocus
                />
              </div>

              <div>
                <label
                  className="block text-xs font-semibold mb-1.5"
                  style={{ color: 'var(--hx-text-1)' }}
                >
                  Description (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Notes or theme for this playlist..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl px-3.5 py-2 text-sm focus:outline-none resize-none"
                  style={{
                    border: '1px solid var(--hx-border-1)',
                    background: 'var(--hx-bg-2)',
                    color: 'var(--hx-text-1)',
                  }}
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setCreateModalOpen(false);
                    setName('');
                    setDescription('');
                  }}
                  className="rounded-xl px-4 py-2.5 text-xs font-semibold transition"
                  style={{ color: 'var(--hx-text-3)' }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={!name.trim()}
                  className="rounded-xl px-5 py-2.5 text-xs font-semibold transition"
                  style={{
                    background: 'var(--hx-amber)',
                    color: '#0A0908',
                    boxShadow: '0 4px 16px -6px rgba(200,155,88,0.5)',
                    opacity: name.trim() ? 1 : 0.4,
                  }}
                >
                  Create Playlist
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
