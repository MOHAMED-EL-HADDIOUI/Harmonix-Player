import { create } from 'zustand';
import { AIAssistantService, ChatMessage } from '../services/AIAssistantService';
import { tryHandleLocalAction } from '../services/AIActions';
import { usePlayerStore } from './playerStore';
import { useLibraryStore } from './libraryStore';
import { triggerHaptic } from '../utils/haptics';

interface AIStore {
  isAssistantOpen: boolean;
  messages: ChatMessage[];
  isLoading: boolean;
  error: string | null;

  setAssistantOpen: (open: boolean) => void;
  sendMessage: (content: string) => Promise<void>;
  clearChat: () => void;
}

const INITIAL_MESSAGE: ChatMessage = {
  id: 'welcome-msg',
  role: 'assistant',
  content: `👋 **Welcome to Harmonix AI Assistant**!

I am powered by **MiniMax M3** via **OpenRouter**, connected directly to your Harmonix Player.

Here is what I can do:
• 🎧 **Analyze the current track** (vibe, mood, musical elements, lyrics)
• 💡 **Smart recommendations** from your local library
• 📋 **Curate custom playlists** for workouts, focus, relaxing, or road trips
• 🎸 **Artist & album trivia** and music history
• 🎚️ **Equalizer & listening tips** for optimal acoustics

Tap a prompt below or type anything!`,
  timestamp: Date.now(),
};

export const useAIStore = create<AIStore>((set, get) => ({
  isAssistantOpen: false,
  messages: [INITIAL_MESSAGE],
  isLoading: false,
  error: null,

  setAssistantOpen: (open: boolean) => {
    triggerHaptic('light');
    set({ isAssistantOpen: open });
  },

  clearChat: () => {
    triggerHaptic('selection');
    set({
      messages: [INITIAL_MESSAGE],
      error: null,
    });
  },

  sendMessage: async (content: string) => {
    const trimmed = content.trim();
    if (!trimmed || get().isLoading) return;

    triggerHaptic('medium');

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: Date.now(),
    };

    set((state) => ({
      messages: [...state.messages, userMessage],
      isLoading: true,
      error: null,
    }));

    // Try a structured local action first — fast, offline, deterministic.
    // If it returns a reply we short-circuit the LLM call entirely.
    const localAction = tryHandleLocalAction(trimmed);
    if (localAction && localAction.kind !== 'noMatch') {
      const assistantMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: localAction.reply,
        timestamp: Date.now(),
      };
      set((state) => ({
        messages: [...state.messages, assistantMessage],
        isLoading: false,
      }));
      triggerHaptic('light');
      return;
    }

    try {
      // Gather context
      const currentTrack = usePlayerStore.getState().currentTrack;
      const allTracks = useLibraryStore.getState().tracks;

      const sampleArtists = Array.from(new Set(allTracks.map((t) => t.artist))).slice(0, 10);
      const sampleGenres = Array.from(
        new Set(allTracks.map((t) => t.genre).filter(Boolean))
      ).slice(0, 8) as string[];
      const sampleTracks = allTracks.map((t) => `${t.title} by ${t.artist}`).slice(0, 15);

      const conversation = get().messages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const res = await AIAssistantService.sendMessage(
        conversation,
        currentTrack,
        {
          totalTracks: allTracks.length,
          sampleArtists,
          sampleGenres,
          sampleTracks,
        }
      );

      const assistantMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: res.reply,
        timestamp: Date.now(),
      };

      set((state) => ({
        messages: [...state.messages, assistantMessage],
        isLoading: false,
      }));

      triggerHaptic('light');
    } catch (err) {
      console.error('Failed to get AI assistant response:', err);
      const errMessage = err instanceof Error ? err.message : 'Error communicating with OpenRouter AI service';

      set((state) => ({
        isLoading: false,
        error: errMessage,
        messages: [
          ...state.messages,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            content: `⚠️ **Could not connect to OpenRouter (${errMessage})**\n\nPlease check your internet connection or verify the OpenRouter endpoint configuration.`,
            timestamp: Date.now(),
          },
        ],
      }));
    }
  },
}));
