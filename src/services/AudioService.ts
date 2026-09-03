/**
 * Core Audio Service
 * Manages HTMLAudioElement playback, Web Audio AnalyserNode for audio visualization,
 * and navigator.mediaSession for background audio, lock-screen controls, and Android notifications.
 */

import { Track, PlayerState } from '../types';

type PlaybackEventCallback = (state: Partial<PlayerState>) => void;
type TrackEndCallback = () => void;

export class AudioService {
  private static instance: AudioService;
  private audio: HTMLAudioElement;
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private currentTrack: Track | null = null;

  private onStateChangeCallbacks: Set<PlaybackEventCallback> = new Set();
  private onTrackEndedCallback: TrackEndCallback | null = null;
  private sleepTimerTimeout: number | null = null;

  private constructor() {
    this.audio = new Audio();
    this.audio.preload = 'auto';

    this.setupAudioListeners();
    this.setupMediaSession();
  }

  static getInstance(): AudioService {
    if (!this.instance) {
      this.instance = new AudioService();
    }
    return this.instance;
  }

  private setupAudioListeners() {
    this.audio.addEventListener('timeupdate', () => {
      this.notifyStateChange({
        position: this.audio.currentTime,
        duration: this.audio.duration || 0,
      });
      this.updateMediaSessionPosition();
    });

    this.audio.addEventListener('play', () => {
      this.notifyStateChange({ isPlaying: true });
      if ('mediaSession' in navigator) {
        navigator.mediaSession.playbackState = 'playing';
      }
    });

    this.audio.addEventListener('pause', () => {
      this.notifyStateChange({ isPlaying: false });
      if ('mediaSession' in navigator) {
        navigator.mediaSession.playbackState = 'paused';
      }
    });

    this.audio.addEventListener('ended', () => {
      if (this.onTrackEndedCallback) {
        this.onTrackEndedCallback();
      }
    });

    this.audio.addEventListener('loadedmetadata', () => {
      this.notifyStateChange({
        duration: this.audio.duration || 0,
      });
      this.updateMediaSessionPosition();
    });

    this.audio.addEventListener('error', (e) => {
      console.warn('[AudioService] Playback error encountered:', e);
      this.notifyStateChange({ isPlaying: false });
    });
  }

  /**
   * Initializes Web Audio AnalyserNode (must be triggered after user gesture)
   */
  private initWebAudio() {
    if (this.audioContext && this.analyser) return;

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      this.audioContext = new AudioCtx();
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 64;
      this.analyser.smoothingTimeConstant = 0.8;

      if (!this.sourceNode) {
        this.sourceNode = this.audioContext.createMediaElementSource(this.audio);
        this.sourceNode.connect(this.analyser);
        this.analyser.connect(this.audioContext.destination);
      }
    } catch (err) {
      console.warn('[AudioService] Web Audio Context init error (possibly CORS or autoplay policy):', err);
    }
  }

  getFrequencyData(): Uint8Array | null {
    if (!this.analyser) {
      this.initWebAudio();
    }
    if (!this.analyser) return null;

    const bufferLength = this.analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    this.analyser.getByteFrequencyData(dataArray);
    return dataArray;
  }

  /**
   * Configures Native Lock-screen & Media Notification controls via MediaSession API
   */
  private setupMediaSession() {
    if (!('mediaSession' in navigator)) return;

    try {
      navigator.mediaSession.setActionHandler('play', () => {
        this.play();
      });

      navigator.mediaSession.setActionHandler('pause', () => {
        this.pause();
      });

      navigator.mediaSession.setActionHandler('seekbackward', (details) => {
        const skipTime = details.seekOffset || 10;
        this.seek(Math.max(0, this.audio.currentTime - skipTime));
      });

      navigator.mediaSession.setActionHandler('seekforward', (details) => {
        const skipTime = details.seekOffset || 10;
        this.seek(Math.min(this.audio.duration || 0, this.audio.currentTime + skipTime));
      });

      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (details.seekTime !== undefined && details.seekTime !== null) {
          this.seek(details.seekTime);
        }
      });
    } catch (e) {
      console.warn('[AudioService] MediaSession handler registration error:', e);
    }
  }

  setMediaSessionHandlers(onPrevious: () => void, onNext: () => void) {
    if (!('mediaSession' in navigator)) return;

    try {
      navigator.mediaSession.setActionHandler('previoustrack', onPrevious);
      navigator.mediaSession.setActionHandler('nexttrack', onNext);
    } catch (e) {
      console.warn('[AudioService] MediaSession next/prev registration error:', e);
    }
  }

  private updateMediaSessionMetadata(track: Track) {
    if (!('mediaSession' in navigator)) return;

    try {
      const artwork = track.artworkUri
        ? [{ src: track.artworkUri, sizes: '512x512', type: 'image/png' }]
        : [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }];

      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artist,
        album: track.album,
        artwork,
      });
    } catch (e) {
      console.warn('[AudioService] MediaSession metadata update error:', e);
    }
  }

  private updateMediaSessionPosition() {
    if (!('mediaSession' in navigator) || !('setPositionState' in navigator.mediaSession)) return;

    try {
      const duration = this.audio.duration;
      if (duration && !isNaN(duration) && isFinite(duration) && duration > 0) {
        navigator.mediaSession.setPositionState({
          duration: duration,
          playbackRate: this.audio.playbackRate,
          position: Math.min(this.audio.currentTime, duration),
        });
      }
    } catch (e) {
      // Ignored if position state is invalid
    }
  }

  // --- Public Playback Controls ---

  async loadTrack(track: Track, startPlaying: boolean = true, initialPosition: number = 0): Promise<void> {
    this.currentTrack = track;
    this.audio.src = track.uri;
    this.updateMediaSessionMetadata(track);

    if (this.audioContext && this.audioContext.state === 'suspended') {
      try {
        await this.audioContext.resume();
      } catch {
        // Ignored
      }
    }

    if (initialPosition > 0) {
      this.audio.currentTime = initialPosition;
    }

    if (startPlaying) {
      await this.play();
    }
  }

  async play(): Promise<void> {
    this.initWebAudio();
    if (this.audioContext && this.audioContext.state === 'suspended') {
      try {
        await this.audioContext.resume();
      } catch {
        // Ignored
      }
    }

    try {
      await this.audio.play();
      this.notifyStateChange({ isPlaying: true });
    } catch (err) {
      console.warn('[AudioService] Play interrupted or blocked by autoplay policy:', err);
      this.notifyStateChange({ isPlaying: false });
    }
  }

  pause(): void {
    this.audio.pause();
    this.notifyStateChange({ isPlaying: false });
  }

  togglePlay(): void {
    if (this.audio.paused) {
      this.play();
    } else {
      this.pause();
    }
  }

  seek(seconds: number): void {
    if (isFinite(seconds) && !isNaN(seconds)) {
      this.audio.currentTime = Math.max(0, Math.min(seconds, this.audio.duration || seconds));
      this.notifyStateChange({ position: this.audio.currentTime });
      this.updateMediaSessionPosition();
    }
  }

  seekRelative(deltaSeconds: number): void {
    this.seek(this.audio.currentTime + deltaSeconds);
  }

  setVolume(vol: number): void {
    const clamped = Math.max(0, Math.min(1, vol));
    this.audio.volume = clamped;
    this.notifyStateChange({ volume: clamped, isMuted: clamped === 0 });
  }

  setPlaybackRate(rate: number): void {
    this.audio.playbackRate = rate;
    this.notifyStateChange({ playbackRate: rate });
    this.updateMediaSessionPosition();
  }

  // --- Sleep Timer ---

  setSleepTimer(minutes: number | null, onTimerTrigger: () => void) {
    if (this.sleepTimerTimeout) {
      window.clearTimeout(this.sleepTimerTimeout);
      this.sleepTimerTimeout = null;
    }

    if (!minutes || minutes <= 0) {
      this.notifyStateChange({ sleepTimerEnd: null });
      return;
    }

    const endTime = Date.now() + minutes * 60 * 1000;
    this.notifyStateChange({ sleepTimerEnd: endTime });

    this.sleepTimerTimeout = window.setTimeout(() => {
      this.pause();
      this.notifyStateChange({ sleepTimerEnd: null });
      onTimerTrigger();
    }, minutes * 60 * 1000);
  }

  // --- Callbacks & Subscriptions ---

  onStateChange(cb: PlaybackEventCallback): () => void {
    this.onStateChangeCallbacks.add(cb);
    return () => this.onStateChangeCallbacks.delete(cb);
  }

  onTrackEnded(cb: TrackEndCallback): void {
    this.onTrackEndedCallback = cb;
  }

  private notifyStateChange(state: Partial<PlayerState>) {
    this.onStateChangeCallbacks.forEach((cb) => cb(state));
  }

  getCurrentTime(): number {
    return this.audio.currentTime;
  }

  getDuration(): number {
    return this.audio.duration || 0;
  }

  isPaused(): boolean {
    return this.audio.paused;
  }
}
