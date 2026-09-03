import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import OpenAI from 'openai';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json());

// OpenRouter OpenAI instance. The key is loaded from `.env` (gitignored)
// — never hard-code a fallback here, otherwise it gets baked into the
// Android APK and pushed to git.
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
if (!OPENROUTER_API_KEY) {
  console.warn('[server] OPENROUTER_API_KEY is not set — AI assistant will be unavailable.');
}

const MODEL_NAME = 'minimax/minimax-m3:free';

let openaiClient: OpenAI | null = null;

function getOpenAIClient(): OpenAI {
  if (!OPENROUTER_API_KEY) {
    throw new Error('OPENROUTER_API_KEY is not configured. Set it in .env.');
  }
  if (!openaiClient) {
    openaiClient = new OpenAI({
      baseURL: 'https://openrouter.ai/api/v1',
      apiKey: OPENROUTER_API_KEY,
      defaultHeaders: {
        'HTTP-Referer': 'https://harmonix.player',
        'X-Title': 'Harmonix Player',
      },
    });
  }
  return openaiClient;
}

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Assistant status endpoint
app.get('/api/assistant/status', (req, res) => {
  res.json({
    status: 'connected',
    provider: 'OpenRouter',
    baseURL: 'https://openrouter.ai/api/v1',
    model: MODEL_NAME,
    hasKey: Boolean(OPENROUTER_API_KEY),
  });
});

// Assistant Chat endpoint
app.post('/api/assistant/chat', async (req, res) => {
  try {
    const { messages, currentTrack, librarySummary } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'messages array is required' });
    }

    const client = getOpenAIClient();

    // Construct contextual system prompt
    let systemPrompt = `You are Harmonix AI Assistant, an elite music curator, audiophile expert, and smart playback advisor inside "Harmonix Player" — an offline-first native Android & Web music player.

You have deep knowledge of music genres, sound engineering, artist bios, lyrics interpretation, album histories, music theory, and smart playlist sequencing.

Your tone is warm, refined, helpful, and culturally informed. Keep answers concise, insightful, and readable on mobile screens.

Current App State:
`;

    if (currentTrack) {
      systemPrompt += `\n- Currently Playing Track: "${currentTrack.title}" by "${currentTrack.artist}" (Album: "${currentTrack.album || 'Unknown'}", Genre: "${currentTrack.genre || 'Various'}", Duration: ${Math.floor((currentTrack.duration || 0) / 60)}m ${Math.round((currentTrack.duration || 0) % 60)}s)\n`;
    } else {
      systemPrompt += `\n- Currently Playing: None (Player is idle)\n`;
    }

    if (librarySummary) {
      systemPrompt += `\n- User's Local Library:
  - Total Tracks: ${librarySummary.totalTracks || 0}
  - Sample Artists in library: ${librarySummary.sampleArtists?.join(', ') || 'None indexed yet'}
  - Sample Genres: ${librarySummary.sampleGenres?.join(', ') || 'Mixed'}
  - Sample Tracks: ${librarySummary.sampleTracks?.join(', ') || 'None'}
`;
    }

    systemPrompt += `\nCapabilities & Formatting:
1. When recommending songs from the user's library, reference their exact titles and artists.
2. You can suggest playlist concepts with a catchy Title, Mood, and ordered track flow.
3. If the user asks about the current song, analyze its vibe, mood, instrumentation, lyrical themes, and trivia.
4. You can provide tips for equalizer, audio settings, or Android offline playback.
5. Use clean Markdown with bullet points where appropriate.`;

    const chatMessages = [
      { role: 'system' as const, content: systemPrompt },
      ...messages.map((m: { role: string; content: string }) => ({
        role: m.role === 'user' ? ('user' as const) : ('assistant' as const),
        content: m.content,
      })),
    ];

    const response = await client.chat.completions.create({
      model: MODEL_NAME,
      messages: chatMessages,
      temperature: 0.7,
      max_tokens: 1200,
    });

    const reply = response.choices?.[0]?.message?.content || 'No response generated.';

    return res.json({
      reply,
      model: MODEL_NAME,
      usage: response.usage,
    });
  } catch (error: any) {
    console.error('Error in /api/assistant/chat:', error);

    const errorMessage = error?.message || 'Failed to process AI assistant request';
    return res.status(500).json({
      error: errorMessage,
      model: MODEL_NAME,
    });
  }
});

async function startServer() {
  // Vite middleware in dev, static files in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Harmonix Player server running on http://localhost:${PORT}`);
  });
}

startServer();
