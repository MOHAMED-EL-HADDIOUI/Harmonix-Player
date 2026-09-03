import { Track } from '../types';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

export interface LibrarySummary {
  totalTracks: number;
  sampleArtists: string[];
  sampleGenres: string[];
  sampleTracks: string[];
}

export interface AssistantResponse {
  reply: string;
  model: string;
  usage?: TokenUsage;
}

interface TokenUsage {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
}

/**
 * Subset of the Capacitor global that Harmonix reads. The real type lives
 * inside the Capacitor app package, so we mirror only what we need.
 */
interface CapacitorGlobal {
  isNativePlatform: () => boolean;
}

const MODEL_NAME = 'minimax/minimax-m3:free';
const OPENROUTER_BASE = 'https://openrouter.ai/api/v1';

/**
 * Build the system prompt with library + track context.
 * Mirrors the server-side prompt so responses are identical whether
 * the request goes through Express or directly to OpenRouter.
 */
function buildSystemPrompt(
  currentTrack: Track | null,
  librarySummary: LibrarySummary | null
): string {
  let prompt = `You are Harmonix AI Assistant, an elite music curator, audiophile expert, and smart playback advisor inside "Harmonix Player" — an offline-first native Android & Web music player.

You have deep knowledge of music genres, sound engineering, artist bios, lyrics interpretation, album histories, music theory, and smart playlist sequencing.

Your tone is warm, refined, helpful, and culturally informed. Keep answers concise, insightful, and readable on mobile screens.

Current App State:
`;

  if (currentTrack) {
    prompt += `\n- Currently Playing Track: "${currentTrack.title}" by "${currentTrack.artist}" (Album: "${currentTrack.album || 'Unknown'}", Genre: "${currentTrack.genre || 'Various'}", Duration: ${Math.floor((currentTrack.duration || 0) / 60)}m ${Math.round((currentTrack.duration || 0) % 60)}s)\n`;
  } else {
    prompt += `\n- Currently Playing: None (Player is idle)\n`;
  }

  if (librarySummary) {
    prompt += `
- User's Local Library:
  - Total Tracks: ${librarySummary.totalTracks || 0}
  - Sample Artists in library: ${librarySummary.sampleArtists?.join(', ') || 'None indexed yet'}
  - Sample Genres: ${librarySummary.sampleGenres?.join(', ') || 'Mixed'}
  - Sample Tracks: ${librarySummary.sampleTracks?.join(', ') || 'None'}
`;
  }

  prompt += `
Capabilities & Formatting:
1. When recommending songs from the user's library, reference their exact titles and artists.
2. You can suggest playlist concepts with a catchy Title, Mood, and ordered track flow.
3. If the user asks about the current song, analyze its vibe, mood, instrumentation, lyrical themes, and trivia.
4. You can provide tips for equalizer, audio settings, or Android offline playback.
5. Use clean Markdown with bullet points where appropriate.`;

  return prompt;
}

export class AIAssistantService {
  /**
   * Returns true when running inside a Capacitor native APK
   * (no Express server available — must call OpenRouter directly).
   */
  private static isNative(): boolean {
    const cap = (window as Window & { Capacitor?: CapacitorGlobal }).Capacitor;
    return !!cap?.isNativePlatform?.();
  }

  /**
   * Check connection status (browser-only, skipped in APK).
   */
  static async checkStatus(): Promise<{ status: string; model: string; provider: string } | null> {
    if (this.isNative()) return { status: 'connected', model: MODEL_NAME, provider: 'OpenRouter (direct)' };
    try {
      const res = await fetch('/api/assistant/status');
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }

  /**
   * Send a chat message.
   * - In browser: proxies through Express /api/assistant/chat (keeps key server-side).
   * - In APK: calls OpenRouter directly using the VITE_OPENROUTER_API_KEY baked into the bundle.
   */
  static async sendMessage(
    messages: { role: 'user' | 'assistant'; content: string }[],
    currentTrack: Track | null,
    librarySummary: LibrarySummary
  ): Promise<AssistantResponse> {

    // ── Native APK path: call OpenRouter directly ──────────────────────────
    if (this.isNative()) {
      const apiKey = import.meta.env.VITE_OPENROUTER_API_KEY as string;

      if (!apiKey) {
        throw new Error('OpenRouter API key not found. Please set VITE_OPENROUTER_API_KEY in .env and rebuild.');
      }

      const systemPrompt = buildSystemPrompt(currentTrack, librarySummary);

      const chatMessages = [
        { role: 'system' as const, content: systemPrompt },
        ...messages.map((m) => ({
          role: m.role === 'user' ? ('user' as const) : ('assistant' as const),
          content: m.content,
        })),
      ];

      const response = await fetch(`${OPENROUTER_BASE}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
          'HTTP-Referer': 'https://harmonix.player',
          'X-Title': 'Harmonix Player',
        },
        body: JSON.stringify({
          model: MODEL_NAME,
          messages: chatMessages,
          temperature: 0.7,
          max_tokens: 1200,
        }),
      });

      if (!response.ok) {
        let errorText = 'OpenRouter API error';
        try {
          const errorJson = await response.json();
          errorText = errorJson.error?.message || errorJson.error || errorText;
        } catch {
          errorText = `HTTP ${response.status}: ${response.statusText}`;
        }
        throw new Error(errorText);
      }

      const data = (await response.json()) as {
        choices?: { message?: { content?: string } }[];
        usage?: TokenUsage;
      };
      const reply = data.choices?.[0]?.message?.content || 'No response generated.';
      return { reply, model: MODEL_NAME, usage: data.usage };
    }

    // ── Browser path: proxy through Express server ─────────────────────────
    const response = await fetch('/api/assistant/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages,
        currentTrack: currentTrack
          ? {
              title: currentTrack.title,
              artist: currentTrack.artist,
              album: currentTrack.album,
              genre: currentTrack.genre,
              duration: currentTrack.duration,
            }
          : null,
        librarySummary,
      }),
    });

    if (!response.ok) {
      let errorText = 'AI assistant service error';
      try {
        const errorJson = await response.json();
        errorText = errorJson.error || errorText;
      } catch {
        errorText = `HTTP Error ${response.status}: ${response.statusText}`;
      }
      throw new Error(errorText);
    }

    return await response.json();
  }
}
