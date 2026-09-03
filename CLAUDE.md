# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Harmonix Player is an offline-first local music player (PWA + Android via Capacitor). React 19 + TypeScript + Vite SPA, served by an Express server that also proxies AI Music Assistant requests to OpenRouter.

## Commands

- `npm run dev` — dev server (`tsx server.ts`): Express on port 3000 with Vite as middleware, so the frontend and `/api/*` endpoints share one origin
- `npm run build` — production build: `vite build` → `dist/`, then esbuild bundles `server.ts` → `dist/server.cjs`
- `npm start` — production server (`node dist/server.cjs`) serving `dist/` with SPA fallback
- `npm run lint` — `tsc --noEmit` type-check. This is the only check: there is no ESLint and no test framework
- `npm run clean` — remove `dist/` and stray `server.js`

## Environment

- `OPENROUTER_API_KEY` — server-side key for the AI assistant (Express proxy path)
- `VITE_OPENROUTER_API_KEY` — baked into the bundle for the Capacitor APK path, which calls OpenRouter directly since no Express server exists inside the APK
- `GEMINI_API_KEY` — legacy AI Studio variable; still in `.env.example` but unused by the assistant flow

## Architecture

### Dual-mode server (server.ts)

One Express app serves everything. In dev it runs Vite as middleware (`middlewareMode: 'spa'`); in production it serves `dist/` statically. `/api/assistant/chat` builds a system prompt from the client-sent `currentTrack` + `librarySummary` and calls OpenRouter (`minimax/minimax-m3:free`) via the OpenAI SDK. The client-side prompt builder in `AIAssistantService.ts` mirrors the server-side one so responses are identical on both paths — keep the two in sync when editing either.

### Stores orchestrate, services own side effects

- `src/store/` — four Zustand stores. `playerStore` wraps the `AudioService` singleton and owns queue/shuffle/repeat/sleep-timer logic plus MediaSession wiring. `libraryStore` owns tracks, settings, scan state, and derived queries. `playlistStore` and `aiStore` persist through `StorageService`.
- `src/services/` — singletons/static classes wrapping browser APIs: `AudioService` (HTMLAudioElement + lazy Web Audio AnalyserNode — WebAudio must init after a user gesture — + MediaSession lock-screen controls), `StorageService` (IndexedDB), `MediaScanner` (File System Access API directory picker, with `<input>` fallback), `MetadataService` (ID3 tags), `AIAssistantService` (dual-path: Express proxy in browser, direct OpenRouter in native APK via `window.Capacitor.isNativePlatform()`).
- `src/App.tsx` is the composition root. Tab routing is `libraryStore.activeTab` (home/library/playlists/favorites/settings) — there is no router library.

### Referential-stability caching in libraryStore — do not break

`libraryStore` keeps module-level caches (`cachedAlbums` etc., plus a `cachedFilterKey` for `getSortedFilteredTracks()`), invalidated only when the `tracks` array identity changes. This keeps snapshot references stable for consumers. Any new derived data in this store must follow the same pattern — cache and return stable references, invalidate on identity change — not rebuild arrays on every call.

### Persistence

`StorageService` wraps IndexedDB `LocalMusicPlayerDB` (v2), object stores `tracks`, `playlists`, `keyval` (userSettings, lastPlayback). Audio files are persisted as Blobs; `getAllTracks()` recreates ObjectURLs from `fileBlob` on load — this is what makes playback work fully offline. Playlists store only `trackIds`.

### First-launch seeding

On first launch `MediaScanner.generateInitialStarterLibrary()` seeds 5 synthesized tracks: `src/utils/audioSynthesizer.ts` renders real WAV files offline via `OfflineAudioContext` (lofi/synthwave/ambient progressions). `playlistStore.loadPlaylists()` likewise seeds a default playlist referencing `starter_1`/`starter_2`.

### Capacitor + PWA

- `android/` is a generated Capacitor project (appId `com.harmonix.player`, webDir `dist`). Rebuild web assets (`npm run build`) then `npx cap sync android` before opening in Android Studio.
- vite-plugin-pwa (`registerType: 'autoUpdate'`): workbox precaches the app shell with `navigateFallback: /index.html`, CacheFirst for Google Fonts.
- `vite.config.ts` sets `hmr: false` and disables file watching when `DISABLE_HMR=true` (AI Studio agent-edit mode) — do not remove.

## Conventions

- All UI feedback (modal opens, sends, errors) goes through `triggerHaptic()` from `src/utils/haptics.ts`.
- IDs are generated as `` `${prefix}_${Date.now()}` `` (tracks `track_`, playlists `pl_`); starter tracks use fixed IDs `starter_1`..`starter_5`.
