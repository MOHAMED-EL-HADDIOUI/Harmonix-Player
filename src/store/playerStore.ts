/**
 * Centralized Player State Store (Zustand)
 * Coordinates audio playback, queue management, shuffle/repeat, and MediaSession.
 */

import { create } from 'zustand';
import { Track, PlayerState } from '../types';
import { AudioService } from '../services/AudioService';
import { StorageService } from '../services/StorageService';

interface PlayerStore extends PlayerState {
  isFullPlayerOpen: boolean;
  isQueueOpen: boolean;
  activeSleepTimer: number | null; // minutes or null

  // Actions
  playTrack: (track: Track, contextQueue?: Track[], queueIndex?: number) => Promise<void>;
  togglePlay: () => void;
  pause: () => void;
  resume: () => void;
  seek: (seconds: number) => void;
  seekRelative: (delta: number) => void;
  nextTrack: () => void;
  previousTrack: () => void;
  toggleShuffle: () => void;
  cycleRepeatMode: () => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  setPlaybackRate: (rate: number) => void;
  openFullPlayer: () => void;
  closeFullPlayer: () => void;
  setQueueOpen: (open: boolean) => void;
  addToQueue: (track: Track) => void;
  playNext: (track: Track) => void;
  removeFromQueue: (index: number) => void;
  reorderQueue: (fromIndex: number, toIndex: number) => void;
  clearQueue: () => void;
  setSleepTimer: (minutes: number | null) => void;
  initPlayer: () => Promise<void>;
}

const audioService = AudioService.getInstance();

export const usePlayerStore = create<PlayerStore>((set, get) => {
  // Listen to audio service state updates
  audioService.onStateChange((partial) => {
    set(partial);
  });

  // Track ended handler
  audioService.onTrackEnded(() => {
    const { repeatMode, currentTrack, queue, queueIndex } = get();

    if (repeatMode === 'one' && currentTrack) {
      // Replay same track
      audioService.seek(0);
      audioService.play();
      return;
    }

    if (queueIndex < queue.length - 1) {
      get().nextTrack();
    } else if (repeatMode === 'all' && queue.length > 0) {
      // Loop back to start
      get().playTrack(queue[0], queue, 0);
    } else {
      set({ isPlaying: false, position: 0 });
    }
  });

  // Wire MediaSession next/prev hardware buttons
  audioService.setMediaSessionHandlers(
    () => get().previousTrack(),
    () => get().nextTrack()
  );

  return {
    currentTrack: null,
    queue: [],
    queueIndex: -1,
    isPlaying: false,
    position: 0,
    duration: 0,
    shuffle: false,
    repeatMode: 'off',
    volume: 1.0,
    isMuted: false,
    playbackRate: 1.0,
    sleepTimerEnd: null,
    isFullPlayerOpen: false,
    isQueueOpen: false,
    activeSleepTimer: null,

    playTrack: async (track: Track, contextQueue?: Track[], index?: number) => {
      let nextQueue = contextQueue ? [...contextQueue] : get().queue;
      let nextIndex = index !== undefined ? index : nextQueue.findIndex((t) => t.id === track.id);

      if (nextIndex === -1) {
        // Not in current queue, append it
        nextQueue = [...nextQueue, track];
        nextIndex = nextQueue.length - 1;
      }

      set({
        currentTrack: track,
        queue: nextQueue,
        queueIndex: nextIndex,
        isPlaying: true,
        position: 0,
        duration: track.duration,
      });

      await audioService.loadTrack(track, true, 0);

      // Record play count and last playback state
      StorageService.recordPlay(track.id);
      StorageService.saveLastPlayback({
        currentTrackId: track.id,
        position: 0,
        queueIds: nextQueue.map((t) => t.id),
        queueIndex: nextIndex,
      });
    },

    togglePlay: () => {
      const { isPlaying, currentTrack, queue } = get();
      if (!currentTrack && queue.length > 0) {
        get().playTrack(queue[0], queue, 0);
        return;
      }
      if (isPlaying) {
        audioService.pause();
      } else {
        audioService.play();
      }
    },

    pause: () => {
      audioService.pause();
    },

    resume: () => {
      audioService.play();
    },

    seek: (seconds: number) => {
      audioService.seek(seconds);
    },

    seekRelative: (delta: number) => {
      audioService.seekRelative(delta);
    },

    nextTrack: () => {
      const { queue, queueIndex, repeatMode, shuffle } = get();
      if (!queue.length) return;

      if (shuffle) {
        const randomIndex = Math.floor(Math.random() * queue.length);
        get().playTrack(queue[randomIndex], queue, randomIndex);
        return;
      }

      if (queueIndex < queue.length - 1) {
        const nextIdx = queueIndex + 1;
        get().playTrack(queue[nextIdx], queue, nextIdx);
      } else if (repeatMode === 'all') {
        get().playTrack(queue[0], queue, 0);
      }
    },

    previousTrack: () => {
      const { queue, queueIndex, position } = get();
      if (!queue.length) return;

      // If more than 3 seconds into the track, restart it
      if (position > 3) {
        audioService.seek(0);
        return;
      }

      if (queueIndex > 0) {
        const prevIdx = queueIndex - 1;
        get().playTrack(queue[prevIdx], queue, prevIdx);
      } else {
        audioService.seek(0);
      }
    },

    toggleShuffle: () => {
      set((state) => ({ shuffle: !state.shuffle }));
    },

    cycleRepeatMode: () => {
      const modes: ('off' | 'all' | 'one')[] = ['off', 'all', 'one'];
      set((state) => {
        const currentIdx = modes.indexOf(state.repeatMode);
        const nextMode = modes[(currentIdx + 1) % modes.length];
        return { repeatMode: nextMode };
      });
    },

    setVolume: (vol: number) => {
      audioService.setVolume(vol);
      set({ volume: vol, isMuted: vol === 0 });
    },

    toggleMute: () => {
      const { isMuted, volume } = get();
      if (isMuted) {
        audioService.setVolume(volume || 0.8);
        set({ isMuted: false });
      } else {
        audioService.setVolume(0);
        set({ isMuted: true });
      }
    },

    setPlaybackRate: (rate: number) => {
      audioService.setPlaybackRate(rate);
      set({ playbackRate: rate });
    },

    openFullPlayer: () => {
      set({ isFullPlayerOpen: true });
    },

    closeFullPlayer: () => {
      set({ isFullPlayerOpen: false });
    },

    setQueueOpen: (open: boolean) => {
      set({ isQueueOpen: open });
    },

    addToQueue: (track: Track) => {
      set((state) => {
        const newQueue = [...state.queue, track];
        return { queue: newQueue };
      });
    },

    playNext: (track: Track) => {
      set((state) => {
        const newQueue = [...state.queue];
        const insertIndex = state.queueIndex + 1;
        newQueue.splice(insertIndex, 0, track);
        return { queue: newQueue };
      });
    },

    removeFromQueue: (index: number) => {
      set((state) => {
        const newQueue = [...state.queue];
        newQueue.splice(index, 1);
        let newIndex = state.queueIndex;
        if (index < state.queueIndex) {
          newIndex = Math.max(0, state.queueIndex - 1);
        } else if (index === state.queueIndex) {
          if (newQueue.length === 0) {
            audioService.pause();
            return { queue: [], queueIndex: -1, currentTrack: null, isPlaying: false };
          }
          newIndex = Math.min(newIndex, newQueue.length - 1);
          audioService.loadTrack(newQueue[newIndex], state.isPlaying);
        }
        return { queue: newQueue, queueIndex: newIndex };
      });
    },

    reorderQueue: (fromIndex: number, toIndex: number) => {
      set((state) => {
        const newQueue = [...state.queue];
        const [movedItem] = newQueue.splice(fromIndex, 1);
        newQueue.splice(toIndex, 0, movedItem);

        let newQueueIndex = state.queueIndex;
        if (state.queueIndex === fromIndex) {
          newQueueIndex = toIndex;
        } else if (fromIndex < state.queueIndex && toIndex >= state.queueIndex) {
          newQueueIndex--;
        } else if (fromIndex > state.queueIndex && toIndex <= state.queueIndex) {
          newQueueIndex++;
        }

        return { queue: newQueue, queueIndex: newQueueIndex };
      });
    },

    clearQueue: () => {
      const { currentTrack } = get();
      if (currentTrack) {
        set({ queue: [currentTrack], queueIndex: 0 });
      } else {
        set({ queue: [], queueIndex: -1 });
      }
    },

    setSleepTimer: (minutes: number | null) => {
      set({ activeSleepTimer: minutes });
      audioService.setSleepTimer(minutes, () => {
        set({ isPlaying: false, activeSleepTimer: null });
      });
    },

    initPlayer: async () => {
      try {
        const last = await StorageService.getLastPlayback();
        const settings = await StorageService.getUserSettings();
        if (last && last.currentTrackId && settings.rememberPosition) {
          const track = await StorageService.getTrack(last.currentTrackId);
          if (track) {
            audioService.loadTrack(track, false);
            if (last.position > 0) {
              audioService.seek(last.position);
            }
            set({
              currentTrack: track,
              position: last.position,
              queue: [track],
              queueIndex: 0,
            });
          }
        }
      } catch (err) {
        console.error('[PlayerStore] Failed to restore playback:', err);
      }
    },
  };
});
