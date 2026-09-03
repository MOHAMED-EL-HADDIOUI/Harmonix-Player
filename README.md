<div align="center">
<img width="120" height="120" alt="icon" src="https://github.com/user-attachments/assets/f7a237fa-c418-4d9a-96eb-12276b8f28d1" />
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#1A1816"/>
      <stop offset="100%" stop-color="#0A0908"/>
    </linearGradient>
    <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F2D194"/>
      <stop offset="50%" stop-color="#C89B58"/>
      <stop offset="100%" stop-color="#9C7338"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#C89B58" stop-opacity="0.25"/>
      <stop offset="100%" stop-color="#C89B58" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <!-- Background rounded rect -->
  <rect width="512" height="512" rx="112" fill="url(#bgGrad)"/>
  <rect width="508" height="508" x="2" y="2" rx="110" fill="none" stroke="#3D3224" stroke-width="4"/>

  <!-- Subtle glow -->
  <circle cx="256" cy="256" r="200" fill="url(#glow)"/>

  <!-- Stylized Vinyl / Audio Waves -->
  <circle cx="256" cy="256" r="160" fill="none" stroke="#28221B" stroke-width="8"/>
  <circle cx="256" cy="256" r="120" fill="none" stroke="#322B22" stroke-width="6"/>

  <!-- Music Note in Gold Gradient -->
  <g transform="translate(18, 0)">
    <!-- Note Head 1 -->
    <ellipse cx="190" cy="320" rx="42" ry="32" transform="rotate(-22 190 320)" fill="url(#goldGrad)"/>
    <!-- Note Head 2 -->
    <ellipse cx="300" cy="275" rx="42" ry="32" transform="rotate(-22 300 275)" fill="url(#goldGrad)"/>
    <!-- Stem 1 -->
    <rect x="214" y="150" width="14" height="165" rx="7" fill="url(#goldGrad)"/>
    <!-- Stem 2 -->
    <rect x="324" y="110" width="14" height="160" rx="7" fill="url(#goldGrad)"/>
    <!-- Beam -->
    <path d="M 214 150 L 338 110 L 338 138 L 214 178 Z" fill="url(#goldGrad)"/>
  </g>
</svg>


# Harmonix Player

### *Your library. Your sound. Everywhere — even offline.*

An offline-first music player that lives on your phone, in your browser, and on the lock screen. Built with React + TypeScript, served as a PWA, and packaged as a native Android app via Capacitor. Your audio stays on your device. Your AI assistant runs through OpenRouter. Nothing else.

<br />

[![MIT License](https://img.shields.io/badge/License-MIT-0A0908?style=for-the-badge&logo=opensourceinitiative&logoColor=C89B58&labelColor=1B1917)](LICENSE)
[![React 19](https://img.shields.io/badge/React-19-0A0908?style=for-the-badge&logo=react&logoColor=C89B58&labelColor=1B1917)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-0A0908?style=for-the-badge&logo=typescript&logoColor=C89B58&labelColor=1B1917)](https://www.typescriptlang.org)
[![Capacitor](https://img.shields.io/badge/Capacitor-Android-0A0908?style=for-the-badge&logo=capacitor&logoColor=C89B58&labelColor=1B1917)](https://capacitorjs.com)
[![PWA](https://img.shields.io/badge/PWA-Ready-0A0908?style=for-the-badge&logo=pwa&logoColor=C89B58&labelColor=1B1917)](#)
[![Offline First](https://img.shields.io/badge/Offline_First-Yes-0A0908?style=for-the-badge&logo=cloudflare&logoColor=C89B58&labelColor=1B1917)](#)

<br />

[**Features**](#-features) · [**Quick Start**](#-quick-start) · [**Stack**](#-stack) · [**Build APK**](#-build-the-android-apk) · [**Roadmap**](#-roadmap) · [**License**](#-license)

</div>

---

## ✨ Features

| | |
|---|---|
| 🎵 **Folder-aware library scanner** | Drop in a directory — Harmonix indexes tracks, albums, artists, genres, and folders in seconds. |
| 🔍 **Global search** | One search box, six entity types. Accent-insensitive, multi-word, ranked by relevance. |
| 📋 **Playlists with intent** | Create, rename, reorder, shuffle, repeat — and your queue survives a relaunch. |
| ❤️ **Favorites** | Heart tracks, jump back to your Liked Songs, queue them all in one tap. |
| 🎚️ **Transport that just works** | Lock-screen controls, MediaSession, sleep timer, gapless playback, gapless skip, queue reorder. |
| 🤖 **AI Music Assistant** | *"Play something jazzy for a road trip"* — intent detection runs locally, OpenRouter fills the gaps. |
| 📊 **Smart recommendations** | Built from your favorites and recent listening — no third-party service, no tracking. |
| 🪪 **Offline by default** | Tracks persist as Blobs in IndexedDB. Re-open the app on a plane — your music is there. |
| 🌗 **Dark / Light / AMOLED themes** | One-token system, instant swap, respects your system preference. |
| 🛡️ **Type-safe** | Zero `any`. Zero `unknown` leaks. `tsc --noEmit` clean. |
| 🧱 **Error boundary** | A render-time exception shows a calm fallback, not a blank screen. |
| 📱 **Capacitor APK** | Real Android app, real file access, real background playback. |

---

## 🚀 Quick Start

### Prerequisites

- **Node.js 18+**
- A phone or emulator for the Android build (optional — the PWA works on any browser)

### 1. Install

```bash
git clone https://github.com/MOHAMED-EL-HADDIOUI/Harmonix-Player.git
cd Harmonix-Player
npm install
```

### 2. Configure

Copy the env template and add your OpenRouter key (the AI assistant uses it; everything else works without it):

```bash
cp .env.example .env
```

```env
OPENROUTER_API_KEY=sk-or-v1-...
VITE_OPENROUTER_API_KEY=sk-or-v1-...
```

> The Express server reads `OPENROUTER_API_KEY` at runtime. The Capacitor APK bakes `VITE_OPENROUTER_API_KEY` into the bundle. Use the same key for both, or two separate keys if you want to scope them.

### 3. Run the dev server

```bash
npm run dev
```

Open <http://localhost:3000> — the Vite dev server proxies `/api/assistant/*` to the in-process Express server, so the AI assistant works without a build.

### 4. Build for production

```bash
npm run build      # → dist/  (web)
npm start          # → node dist/server.mjs  (Express serves dist + /api)
```

---

## 🧱 Stack

| Layer | Choice | Why |
|---|---|---|
| UI | **React 19 + Tailwind 4** | Server components, modern hooks, token-driven styling. |
| State | **Zustand** | Tiny, no boilerplate, snapshots stay referentially stable for `useSyncExternalStore`. |
| Storage | **IndexedDB** (raw, via `StorageService`) | Blobs persist offline. Schema-versioned with a real migration ladder. |
| Audio | **HTMLAudioElement + Web Audio AnalyserNode** | Browser-native; AnalyserNode initializes after first user gesture. |
| Search | **Pure in-memory ranker** | Custom — accent-insensitive, multi-word, weighted. No server. |
| AI | **OpenRouter → `minimax/minimax-m3:free`** | Free model, dual path (Express proxy in browser, direct in APK). |
| PWA | **vite-plugin-pwa** (Workbox) | `registerType: 'autoUpdate'`, `CacheFirst` for Google Fonts, navigate fallback. |
| Native | **Capacitor 8** | `webDir: 'dist'`, sync to `android/`, opens in Android Studio. |

---

## 📱 Build the Android APK

```bash
# 1. Make sure your web bundle is fresh
npm run build

# 2. Copy dist/ into android/app/src/main/assets/public
npx cap sync android

# 3. Two options from here:
```

**Option A — Android Studio (recommended for first build):**
```bash
npx cap open android
```
Then hit the green ▶ Run button.

**Option B — CLI build:**
```bash
cd android
gradlew.bat assembleDebug          # Windows
# or
./gradlew assembleDebug            # macOS / Linux

adb install -r app/build/outputs/apk/debug/app-debug.apk
```

> First gradle run takes 3–6 minutes (it downloads the Android Gradle Plugin + dependencies). Subsequent runs are seconds.
>
> The APK targets `minSdk 23` (Android 6.0+) and ships an embedded WebView — no Play Services, no Google dependencies, no analytics SDK.

---

## 🎨 Design System

All UI is built on a **token layer** so dark, light, and AMOLED themes swap without touching component code:

```
--hx-bg-0  #0A0909   page background
--hx-bg-1  #121110   cards
--hx-bg-2  #1B1917   elevated surfaces
--hx-text-1 #FAF7F4  primary text
--hx-text-2 #B5ADA6  secondary
--hx-text-3 #8E8882  tertiary / placeholders
--hx-amber  #C89B58  accent / brand
--hx-rose   #C76A6A  destructive
```

Every interactive control surfaces feedback through `triggerHaptic()` so the UI feels physical, not just visual.

---

## 🗺️ Roadmap

- [ ] Crossfade between tracks
- [ ] Lyrics view (`.lrc` sidecar)
- [ ] Smart sleep timer (auto-stop when headphones disconnect)
- [ ] Last.fm scrobbling (opt-in)
- [ ] Equalizer presets
- [ ] Sync between devices over LAN (no cloud)
- [ ] Home-screen widget (Android)
- [ ] Android Auto integration

---

## 🤝 Contributing

Issues and PRs welcome. Before you open one:

1. `npm run lint` — must report zero errors.
2. `npm run build` — must produce `dist/server.mjs` with no warnings.
3. Don't add `any`. Use the existing types; add a new one in `src/types/` if you need a new shape.
4. Don't push a key. `.env*` is gitignored for a reason.

---

## 📄 License

[MIT](LICENSE) — do what you want, just keep the attribution.

---

<div align="center">

<sub>Built with focus and long sessions of music.</sub>
<br />
<sub><code>🟠</code> = the amber accent you keep seeing in the screenshots.</sub>

</div>
