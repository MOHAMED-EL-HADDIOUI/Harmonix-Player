import React, { useState, useEffect } from 'react';
import {
  ChevronDown,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  RotateCw,
  Shuffle,
  Repeat,
  Repeat1,
  Heart,
  ListMusic,
  Volume2,
  VolumeX,
  Clock,
  Gauge,
  Music,
  Activity,
} from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import { useLibraryStore } from '../store/libraryStore';
import { formatTime, formatFileSize, getGradientPlaceholder } from '../utils/formatters';
import { triggerHaptic } from '../utils/haptics';
import { AudioVisualizer } from './AudioVisualizer';

export const FullPlayerModal: React.FC = () => {
  const isFullPlayerOpen = usePlayerStore((s) => s.isFullPlayerOpen);
  const closeFullPlayer = usePlayerStore((s) => s.closeFullPlayer);
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const position = usePlayerStore((s) => s.position);
  const duration = usePlayerStore((s) => s.duration);
  const shuffle = usePlayerStore((s) => s.shuffle);
  const repeatMode = usePlayerStore((s) => s.repeatMode);
  const volume = usePlayerStore((s) => s.volume);
  const isMuted = usePlayerStore((s) => s.isMuted);
  const playbackRate = usePlayerStore((s) => s.playbackRate);
  const activeSleepTimer = usePlayerStore((s) => s.activeSleepTimer);

  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const seek = usePlayerStore((s) => s.seek);
  const seekRelative = usePlayerStore((s) => s.seekRelative);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const previousTrack = usePlayerStore((s) => s.previousTrack);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const cycleRepeatMode = usePlayerStore((s) => s.cycleRepeatMode);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const toggleMute = usePlayerStore((s) => s.toggleMute);
  const setPlaybackRate = usePlayerStore((s) => s.setPlaybackRate);
  const setQueueOpen = usePlayerStore((s) => s.setQueueOpen);
  const setSleepTimer = usePlayerStore((s) => s.setSleepTimer);

  const toggleFavorite = useLibraryStore((s) => s.toggleFavorite);

  // Local state for interactive dragging of seekbar
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [scrubPosition, setScrubPosition] = useState(0);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [showSleepMenu, setShowSleepMenu] = useState(false);
  const [showVisualizer, setShowVisualizer] = useState(true);

  if (!isFullPlayerOpen || !currentTrack) return null;

  const currentDisplayTime = isScrubbing ? scrubPosition : position;
  const remainingTime = Math.max(0, duration - currentDisplayTime);
  const progressPercent = duration > 0 ? (currentDisplayTime / duration) * 100 : 0;

  const gradient = getGradientPlaceholder(currentTrack.album + currentTrack.artist);

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setScrubPosition(val);
  };

  const handleSliderMouseDown = () => {
    setIsScrubbing(true);
    setScrubPosition(position);
  };

  const handleSliderMouseUp = (e: React.MouseEvent<HTMLInputElement> | React.TouchEvent<HTMLInputElement>) => {
    setIsScrubbing(false);
    const target = e.currentTarget as HTMLInputElement;
    seek(parseFloat(target.value));
  };

  const speeds = [0.75, 1.0, 1.25, 1.5, 2.0];
  const sleepDurations = [15, 30, 45, 60];

  return (
    <div
      id="full-player-modal"
      className="fixed inset-0 z-50 flex flex-col overflow-y-auto"
      style={{ background: 'var(--hx-bg-0)', color: 'var(--hx-text-1)' }}
    >
      {/* Atmospheric ambient glow — drifts with album color */}
      <div
        className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 h-[520px] w-[520px] rounded-full opacity-30 blur-[160px] transition-[background] duration-700"
        style={{ background: gradient.accentColor }}
      />
      <div
        className="pointer-events-none absolute -bottom-40 -right-20 h-[420px] w-[420px] rounded-full opacity-15 blur-[140px] transition-[background] duration-700"
        style={{ background: gradient.accentColor }}
      />

      {/* Top Header Bar */}
      <div className="relative z-10 flex items-center justify-between px-5 pt-5 pb-2 animate-fade-in">
        <button
          type="button"
          id="player-dismiss-btn"
          onClick={closeFullPlayer}
          className="hx-icon-btn"
          aria-label="Dismiss Player"
        >
          <ChevronDown className="w-6 h-6" />
        </button>

        <div className="flex flex-col items-center">
          <span className="hx-eyebrow">Now Playing</span>
          <p
            className="mt-0.5 max-w-[200px] truncate text-xs font-medium"
            style={{ color: 'var(--hx-text-2)' }}
          >
            {currentTrack.folder || currentTrack.album}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowVisualizer(!showVisualizer)}
            data-active={showVisualizer}
            className="hx-icon-btn"
            style={{ width: 36, height: 36 }}
            title="Toggle Live Visualizer"
            aria-label="Toggle visualizer"
          >
            <Activity className="w-4 h-4" />
          </button>
          <button
            type="button"
            id="player-queue-header-btn"
            onClick={() => setQueueOpen(true)}
            className="hx-icon-btn"
            style={{ width: 36, height: 36 }}
            aria-label="View Queue"
          >
            <ListMusic className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col justify-between px-6 py-4">
        {/* Album Artwork — large, breathing, with ring halo when playing */}
        <div className="my-auto flex flex-col items-center justify-center pt-2">
          <div
            className={`relative aspect-square w-full max-w-[320px] overflow-hidden rounded-3xl border transition-all duration-500 ease-out ${
              isPlaying ? 'scale-100' : 'scale-[0.97] opacity-90'
            }`}
            style={{
              background: !currentTrack.artworkUri ? gradient.background : undefined,
              borderColor: 'var(--hx-border-2)',
              boxShadow: isPlaying
                ? `0 25px 50px -12px rgba(0,0,0,0.7), 0 0 0 1px ${gradient.accentColor}33, 0 0 80px -10px ${gradient.accentColor}55`
                : '0 25px 50px -12px rgba(0,0,0,0.7)',
            }}
          >
            {currentTrack.artworkUri ? (
              <img
                src={currentTrack.artworkUri}
                alt={currentTrack.album}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
                <div
                  className="flex h-20 w-20 items-center justify-center rounded-full backdrop-blur-md"
                  style={{ background: 'rgba(0,0,0,0.4)' }}
                >
                  <Music className="w-10 h-10" style={{ color: 'var(--hx-text-1)' }} />
                </div>
                <span
                  className="mt-4 text-xs font-semibold tracking-wide uppercase"
                  style={{ color: 'rgba(250,247,244,0.8)' }}
                >
                  {currentTrack.genre || 'Local Audio'}
                </span>
              </div>
            )}

            {/* Format & bitrate pill */}
            <div
              className="absolute top-3 right-3 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider backdrop-blur-md"
              style={{
                background: 'rgba(0,0,0,0.7)',
                border: '1px solid var(--hx-border-2)',
                color: 'var(--hx-amber)',
              }}
            >
              {currentTrack.format || 'AUDIO'} • {formatFileSize(currentTrack.fileSize)}
            </div>
          </div>

          {/* Visualizer bars below artwork */}
          {showVisualizer && (
            <div className="mt-5 w-full max-w-[280px]">
              <AudioVisualizer isPlaying={isPlaying} accentColor={gradient.accentColor} />
            </div>
          )}
        </div>

        {/* Track Title + Favorite Row */}
        <div className="mt-5 flex items-center justify-between">
          <div className="min-w-0 flex-1 pr-3">
            <h2
              className="truncate text-2xl font-extrabold tracking-tight"
              style={{ color: 'var(--hx-text-1)', letterSpacing: '-0.02em' }}
            >
              {currentTrack.title}
            </h2>
            <p
              className="mt-0.5 truncate text-sm font-medium"
              style={{ color: 'var(--hx-text-3)' }}
            >
              {currentTrack.artist}
              <span style={{ color: 'var(--hx-text-4)' }}> • {currentTrack.album}</span>
            </p>
          </div>

          <button
            type="button"
            id="player-favorite-btn"
            onClick={() => {
              triggerHaptic('selection');
              toggleFavorite(currentTrack.id);
            }}
            className="flex h-12 w-12 items-center justify-center rounded-full transition active:scale-90"
            style={{
              background: currentTrack.isFavorite ? 'rgba(209,83,110,0.15)' : 'var(--hx-bg-2)',
              color: currentTrack.isFavorite ? 'var(--hx-rose)' : 'var(--hx-text-3)',
            }}
            aria-label="Toggle Favorite"
            aria-pressed={currentTrack.isFavorite}
          >
            <Heart
              className={`w-6 h-6 transition-transform ${
                currentTrack.isFavorite ? 'scale-110' : ''
              }`}
              style={currentTrack.isFavorite ? { fill: 'var(--hx-rose)' } : undefined}
            />
          </button>
        </div>

        {/* Scrubbing Progress */}
        <div className="mt-5 space-y-2">
          <input
            type="range"
            min={0}
            max={duration || 100}
            step={0.5}
            value={currentDisplayTime}
            onChange={handleSliderChange}
            onMouseDown={handleSliderMouseDown}
            onMouseUp={handleSliderMouseUp}
            onTouchStart={handleSliderMouseDown}
            onTouchEnd={handleSliderMouseUp}
            className="hx-range"
            style={{ ['--hx-progress' as string]: `${progressPercent}%` }}
            aria-label="Seek track position"
          />
          <div
            className="flex justify-between text-[11px] font-mono tabular-nums"
            style={{ color: 'var(--hx-text-3)' }}
          >
            <span>{formatTime(currentDisplayTime)}</span>
            <span>-{formatTime(remainingTime)}</span>
          </div>
        </div>

        {/* Primary Playback Controls */}
        <div className="mt-4 flex items-center justify-between">
          <button
            type="button"
            id="player-shuffle-btn"
            onClick={toggleShuffle}
            data-active={shuffle}
            className="hx-icon-btn"
            aria-label="Shuffle"
            title="Shuffle"
          >
            <Shuffle className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              seekRelative(-10);
            }}
            className="flex h-11 w-11 items-center justify-center rounded-full transition active:scale-90"
            style={{ color: 'var(--hx-text-2)' }}
            aria-label="Rewind 10 seconds"
            title="Rewind 10s"
          >
            <RotateCcw className="w-5 h-5" />
          </button>

          <button
            type="button"
            id="player-prev-btn"
            onClick={previousTrack}
            className="flex h-12 w-12 items-center justify-center rounded-full transition active:scale-90"
            style={{ color: 'var(--hx-text-1)' }}
            aria-label="Previous Track"
          >
            <SkipBack className="w-7 h-7" />
          </button>

          {/* Play / Pause Primary — large amber CTA */}
          <button
            type="button"
            id="player-play-pause-btn"
            onClick={() => {
              triggerHaptic('medium');
              togglePlay();
            }}
            className="flex h-[72px] w-[72px] items-center justify-center rounded-full transition active:scale-95 hover:scale-105 animate-pulse-amber"
            style={{
              background: 'var(--hx-amber)',
              color: '#0A0909',
              boxShadow: '0 16px 32px -8px var(--hx-amber-glow), inset 0 1px 0 rgba(255,255,255,0.2)',
            }}
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? (
              <Pause className="w-7 h-7" style={{ fill: '#0A0909' }} />
            ) : (
              <Play className="w-7 h-7 ml-1" style={{ fill: '#0A0909' }} />
            )}
          </button>

          <button
            type="button"
            id="player-next-btn"
            onClick={nextTrack}
            className="flex h-12 w-12 items-center justify-center rounded-full transition active:scale-90"
            style={{ color: 'var(--hx-text-1)' }}
            aria-label="Next Track"
          >
            <SkipForward className="w-7 h-7" />
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              seekRelative(10);
            }}
            className="flex h-11 w-11 items-center justify-center rounded-full transition active:scale-90"
            style={{ color: 'var(--hx-text-2)' }}
            aria-label="Forward 10 seconds"
            title="Forward 10s"
          >
            <RotateCw className="w-5 h-5" />
          </button>

          <button
            type="button"
            id="player-repeat-btn"
            onClick={cycleRepeatMode}
            data-active={repeatMode !== 'off'}
            className="hx-icon-btn"
            aria-label={`Repeat mode: ${repeatMode}`}
            title={`Repeat mode: ${repeatMode}`}
          >
            {repeatMode === 'one' ? <Repeat1 className="w-5 h-5" /> : <Repeat className="w-5 h-5" />}
          </button>
        </div>

        {/* Volume & Auxiliary */}
        <div
          className="mt-5 flex items-center justify-between pt-4"
          style={{ borderTop: '1px solid var(--hx-border-1)' }}
        >
          <div className="flex items-center gap-2 flex-1 max-w-[170px]">
            <button
              type="button"
              onClick={toggleMute}
              className="transition"
              style={{ color: isMuted || volume === 0 ? 'var(--hx-rose)' : 'var(--hx-text-3)' }}
              aria-label={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={isMuted ? 0 : volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="hx-range"
              style={{ ['--hx-progress' as string]: `${(isMuted ? 0 : volume) * 100}%` }}
              aria-label="Adjust volume"
            />
          </div>

          <div className="flex items-center gap-1.5">
            {/* Speed */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowSpeedMenu(!showSpeedMenu);
                  setShowSleepMenu(false);
                }}
                data-active={playbackRate !== 1.0}
                className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition"
                style={{
                  background: playbackRate !== 1.0 ? 'rgba(200,155,88,0.18)' : 'transparent',
                  color: playbackRate !== 1.0 ? 'var(--hx-amber)' : 'var(--hx-text-3)',
                }}
                title="Playback Speed"
              >
                <Gauge className="w-3.5 h-3.5" />
                <span>{playbackRate}x</span>
              </button>

              {showSpeedMenu && (
                <div
                  className="absolute bottom-9 right-0 z-20 flex flex-col rounded-xl p-1.5 shadow-2xl backdrop-blur-md min-w-[80px] animate-scale-in"
                  style={{
                    background: 'var(--hx-bg-1)',
                    border: '1px solid var(--hx-border-2)',
                  }}
                >
                  {speeds.map((s) => (
                    <button
                      key={s}
                      onClick={() => {
                        setPlaybackRate(s);
                        setShowSpeedMenu(false);
                      }}
                      className="rounded-md px-3 py-1.5 text-xs font-semibold text-left transition"
                      style={{
                        background: playbackRate === s ? 'var(--hx-amber)' : 'transparent',
                        color: playbackRate === s ? '#0A0909' : 'var(--hx-text-1)',
                      }}
                    >
                      {s}x
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Sleep Timer */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowSleepMenu(!showSleepMenu);
                  setShowSpeedMenu(false);
                }}
                data-active={activeSleepTimer !== null && activeSleepTimer !== undefined}
                className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition"
                style={{
                  background: activeSleepTimer ? 'rgba(200,155,88,0.18)' : 'transparent',
                  color: activeSleepTimer ? 'var(--hx-amber)' : 'var(--hx-text-3)',
                }}
                title="Sleep Timer"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>{activeSleepTimer ? `${activeSleepTimer}m` : 'Timer'}</span>
              </button>

              {showSleepMenu && (
                <div
                  className="absolute bottom-9 right-0 z-20 flex flex-col rounded-xl p-1.5 shadow-2xl backdrop-blur-md min-w-[140px] animate-scale-in"
                  style={{
                    background: 'var(--hx-bg-1)',
                    border: '1px solid var(--hx-border-2)',
                  }}
                >
                  <span
                    className="px-2 py-1 text-[10px] font-bold uppercase"
                    style={{ color: 'var(--hx-text-3)' }}
                  >
                    Sleep Timer
                  </span>
                  {sleepDurations.map((mins) => (
                    <button
                      key={mins}
                      onClick={() => {
                        setSleepTimer(mins);
                        setShowSleepMenu(false);
                      }}
                      className="rounded-md px-3 py-1.5 text-xs text-left transition"
                      style={{
                        background: activeSleepTimer === mins ? 'var(--hx-amber)' : 'transparent',
                        color: activeSleepTimer === mins ? '#0A0909' : 'var(--hx-text-1)',
                      }}
                    >
                      {mins} Minutes
                    </button>
                  ))}
                  {activeSleepTimer && (
                    <button
                      onClick={() => {
                        setSleepTimer(null);
                        setShowSleepMenu(false);
                      }}
                      className="mt-1 rounded-md px-3 py-1.5 text-xs text-left transition"
                      style={{
                        color: 'var(--hx-rose)',
                        borderTop: '1px solid var(--hx-border-1)',
                      }}
                    >
                      Turn Off
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
