import React from 'react';
import { Play, Pause, SkipForward, Heart, Music } from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import { useLibraryStore } from '../store/libraryStore';
import { triggerHaptic } from '../utils/haptics';
import { TrackArtwork } from './TrackArtwork';

export const MiniPlayer: React.FC = () => {
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const position = usePlayerStore((s) => s.position);
  const duration = usePlayerStore((s) => s.duration);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const openFullPlayer = usePlayerStore((s) => s.openFullPlayer);
  const toggleFavorite = useLibraryStore((s) => s.toggleFavorite);

  if (!currentTrack) return null;

  const progressPercent = duration > 0 ? Math.min(100, (position / duration) * 100) : 0;

  const handleTogglePlay = () => {
    triggerHaptic('medium');
    togglePlay();
  };

  const handleNext = () => {
    triggerHaptic('light');
    nextTrack();
  };

  const handleToggleFavorite = () => {
    triggerHaptic('selection');
    toggleFavorite(currentTrack.id);
  };

  return (
    <div
      id="mini-player-container"
      className="sticky bottom-14 z-20 mx-auto w-full px-2 pt-1 pb-1 sm:px-4"
    >
      <button
        type="button"
        onClick={() => {
          triggerHaptic('light');
          openFullPlayer();
        }}
        className="group relative flex w-full items-center justify-between overflow-hidden rounded-2xl p-2 backdrop-blur-xl transition active:scale-[0.99] animate-fade-in"
        style={{
          background: 'var(--hx-bg-1)',
          border: '1px solid var(--hx-border-2)',
          boxShadow: 'var(--hx-shadow-elev)',
        }}
        aria-label={`Open player for ${currentTrack.title}`}
      >
        {/* Progress Bar at top edge */}
        <div
          className="absolute top-0 left-0 right-0 h-[2px]"
          style={{ background: 'var(--hx-border-1)' }}
        >
          <div
            className="h-full transition-all duration-200"
            style={{
              width: `${progressPercent}%`,
              background: 'linear-gradient(to right, var(--hx-amber), var(--hx-amber-soft))',
            }}
          />
        </div>

        {/* Left: Artwork & Info */}
        <div className="flex min-w-0 items-center gap-3 text-left">
          <TrackArtwork
            uri={currentTrack.artworkUri}
            seed={currentTrack.album + currentTrack.artist}
            alt={currentTrack.title}
            kind="track"
            className="h-11 w-11 rounded-lg border"
            style={{ borderColor: 'var(--hx-border-1)' }}
          />
          <div className="min-w-0 flex-1">
            <h4
              className="truncate text-sm font-semibold transition-colors group-hover:text-[var(--hx-amber)]"
              style={{ color: 'var(--hx-text-1)' }}
            >
              {currentTrack.title}
            </h4>
            <p
              className="truncate text-xs"
              style={{ color: 'var(--hx-text-3)' }}
            >
              {currentTrack.artist}
              <span style={{ color: 'var(--hx-text-4)' }}> • {currentTrack.album}</span>
            </p>
          </div>
        </div>

        {/* Right: Controls — isolated click surface so row open doesn't fire */}
        <div
          className="flex items-center gap-1 sm:gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            id="mini-player-fav-btn"
            aria-label="Toggle Favorite"
            aria-pressed={currentTrack.isFavorite}
            onClick={handleToggleFavorite}
            className="p-2 transition active:scale-90"
            style={{ color: currentTrack.isFavorite ? 'var(--hx-rose)' : 'var(--hx-text-3)' }}
          >
            <Heart
              className="w-4 h-4"
              style={currentTrack.isFavorite ? { fill: 'var(--hx-rose)' } : undefined}
            />
          </button>

          <button
            type="button"
            id="mini-player-play-btn"
            aria-label={isPlaying ? 'Pause' : 'Play'}
            onClick={handleTogglePlay}
            className="flex h-9 w-9 items-center justify-center rounded-full transition active:scale-90 hover:scale-105"
            style={{
              background: 'var(--hx-amber)',
              color: '#0A0909',
              boxShadow: '0 4px 12px -2px var(--hx-amber-glow)',
            }}
          >
            {isPlaying ? (
              <Pause className="w-4 h-4" style={{ fill: '#0A0909' }} />
            ) : (
              <Play className="w-4 h-4 ml-0.5" style={{ fill: '#0A0909' }} />
            )}
          </button>

          <button
            type="button"
            id="mini-player-next-btn"
            aria-label="Next Track"
            onClick={handleNext}
            className="p-2 transition active:scale-90"
            style={{ color: 'var(--hx-text-2)' }}
          >
            <SkipForward className="w-4 h-4" />
          </button>
        </div>
      </button>
    </div>
  );
};
