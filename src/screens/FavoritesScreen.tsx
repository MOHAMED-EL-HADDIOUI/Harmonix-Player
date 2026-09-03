import React from 'react';
import { Heart, Play, Shuffle, Music, Search } from 'lucide-react';
import { useLibraryStore } from '../store/libraryStore';
import { usePlayerStore } from '../store/playerStore';
import { TrackListItem } from '../components/TrackListItem';
import { formatTime } from '../utils/formatters';

export const FavoritesScreen: React.FC = () => {
  const tracks = useLibraryStore((s) => s.tracks);
  const favorites = React.useMemo(() => tracks.filter((t) => t.isFavorite), [tracks]);
  const setActiveTab = useLibraryStore((s) => s.setActiveTab);
  const playTrack = usePlayerStore((s) => s.playTrack);

  const totalDuration = favorites.reduce((sum, t) => sum + t.duration, 0);

  const handlePlayAll = (shuffle: boolean = false) => {
    if (!favorites.length) return;
    let list = [...favorites];
    if (shuffle) {
      list = list.sort(() => Math.random() - 0.5);
    }
    playTrack(list[0], list, 0);
  };

  return (
    <div className="space-y-6 pb-24 pt-3">
      {/* Header Banner */}
      <div
        className="relative overflow-hidden rounded-3xl p-6 shadow-2xl"
        style={{
          border: '1px solid var(--hx-border-2)',
          background:
            'linear-gradient(135deg, var(--hx-bg-2) 0%, var(--hx-bg-1) 60%, var(--hx-bg-0) 100%)',
        }}
      >
        <div
          className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full opacity-25 blur-3xl"
          style={{ background: 'var(--hx-rose)' }}
        />
        <div
          className="pointer-events-none absolute -bottom-12 -left-12 h-40 w-40 rounded-full opacity-15 blur-3xl"
          style={{ background: 'var(--hx-amber)' }}
        />
        <div className="relative flex flex-col sm:flex-row items-center sm:items-end gap-5">
          <div
            className="flex h-28 w-28 flex-shrink-0 items-center justify-center rounded-2xl shadow-xl"
            style={{
              background:
                'linear-gradient(135deg, rgba(209,83,110,0.25) 0%, rgba(209,83,110,0.45) 100%)',
              border: '1px solid var(--hx-rose)',
            }}
          >
            <Heart
              className="w-14 h-14"
              style={{ fill: 'var(--hx-rose)', color: 'var(--hx-rose)' }}
            />
          </div>

          <div className="text-center sm:text-left flex-1 min-w-0">
            <span className="hx-eyebrow">Collection</span>
            <h1 className="text-2xl sm:text-3xl font-black mt-1" style={{ color: 'var(--hx-text-1)' }}>
              Liked Songs
            </h1>
            <p
              className="text-xs mt-1"
              style={{ color: 'var(--hx-text-3)' }}
            >
              {favorites.length} {favorites.length === 1 ? 'favorite song' : 'favorite songs'}
              {favorites.length > 0 && ` • ${formatTime(totalDuration)}`}
            </p>

            {favorites.length > 0 && (
              <div className="mt-4 flex items-center justify-center sm:justify-start gap-3">
                <button
                  type="button"
                  id="favorites-play-all-btn"
                  onClick={() => handlePlayAll(false)}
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
                  id="favorites-shuffle-btn"
                  onClick={() => handlePlayAll(true)}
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
            )}
          </div>
        </div>
      </div>

      {/* Favorites Track List */}
      {favorites.length === 0 ? (
        <div
          className="flex flex-col items-center justify-center rounded-2xl p-12 text-center"
          style={{
            border: '1px dashed var(--hx-border-2)',
            background: 'var(--hx-bg-1)',
          }}
        >
          <div
            className="flex h-16 w-16 items-center justify-center rounded-full mb-3"
            style={{
              background: 'rgba(209,83,110,0.15)',
              color: 'var(--hx-rose)',
              border: '1px solid var(--hx-rose)',
            }}
          >
            <Heart className="w-8 h-8" />
          </div>
          <h3 className="text-base font-bold" style={{ color: 'var(--hx-text-1)' }}>
            No favorites yet
          </h3>
          <p
            className="text-xs mt-1 max-w-xs"
            style={{ color: 'var(--hx-text-3)' }}
          >
            Tap the heart icon on any song to add it to your Liked Songs collection.
          </p>
          <button
            type="button"
            onClick={() => setActiveTab('library')}
            className="mt-4 hx-pill"
            style={{
              background: 'var(--hx-bg-1)',
              border: '1px solid var(--hx-border-1)',
              color: 'var(--hx-text-1)',
            }}
          >
            <Search className="w-3.5 h-3.5" />
            <span>Explore Library</span>
          </button>
        </div>
      ) : (
        <div
          className="rounded-2xl p-1 space-y-1"
          style={{ border: '1px solid var(--hx-border-1)', background: 'var(--hx-bg-1)' }}
        >
          {favorites.map((track, i) => (
            <TrackListItem
              key={track.id}
              track={track}
              index={i}
              showIndex
              contextQueue={favorites}
            />
          ))}
        </div>
      )}
    </div>
  );
};
