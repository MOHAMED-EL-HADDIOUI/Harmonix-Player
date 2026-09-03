/**
 * AIMusicAssistant
 *
 * Self-contained AI music assistant that exposes:
 *  - A floating Sparkles trigger button (bottom-right)
 *  - A full-screen chat modal powered by OpenRouter `minimax/minimax-m3:free`
 *
 * Capabilities:
 *  - Song recommendations from the local library
 *  - Music theory explanations
 *  - Playlist curation (workout, chill, focus, road-trip…)
 *  - Current-track vibe analysis
 *  - Equalizer & audiophile tips
 *
 * Drop this component anywhere in the React tree (ideally once, at the root
 * layout level alongside other global modals).  It manages its own open/close
 * state through `useAIStore` so external components can also call
 * `useAIStore.getState().setAssistantOpen(true)` to open it programmatically.
 *
 * Backend: Express `/api/assistant/chat` → OpenRouter `minimax/minimax-m3:free`
 * Store  : src/store/aiStore.ts
 * Service: src/services/AIAssistantService.ts
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Sparkles,
  Bot,
  Send,
  X,
  RotateCcw,
  Music,
  Play,
  ListPlus,
  Mic,
  MicOff,
  Wand2,
  Disc,
  Zap,
  Moon,
  HelpCircle,
  ChevronDown,
} from 'lucide-react';
import Markdown from 'react-markdown';

import { useAIStore } from '../store/aiStore';
import { usePlayerStore } from '../store/playerStore';
import { useLibraryStore } from '../store/libraryStore';
import { triggerHaptic } from '../utils/haptics';

/* ─────────────────────────────────────────────────────────────────────────────
   Quick-suggestion chips shown above the input bar
───────────────────────────────────────────────────────────────────────────── */
const QUICK_PROMPTS: { label: string; icon: React.ReactNode; prompt: string }[] = [
  {
    label: 'Recommend from Library',
    icon: <Wand2 className="h-3 w-3 text-[#C89B58]" />,
    prompt:
      'Recommend 3 great tracks from my local library and explain why they fit together musically.',
  },
  {
    label: '⚡ Workout Flow',
    icon: <Zap className="h-3 w-3 text-[#C89B58]" />,
    prompt:
      'Build me an energizing workout playlist concept with smooth BPM transitions. Use songs from my library where possible.',
  },
  {
    label: '🌙 Chill Evening',
    icon: <Moon className="h-3 w-3 text-[#C89B58]" />,
    prompt:
      'Suggest a relaxing nighttime ambient & acoustic session playlist concept for winding down.',
  },
  {
    label: '🎚️ EQ Tips',
    icon: <HelpCircle className="h-3 w-3 text-[#C89B58]" />,
    prompt:
      'Give me audiophile equalizer tips for deep bass and crisp vocals on mobile headphones.',
  },
  {
    label: '🎵 Music Theory',
    icon: <Music className="h-3 w-3 text-[#C89B58]" />,
    prompt:
      'Explain the circle of fifths and how it can help me understand the songs in my library better.',
  },
];

/* ─────────────────────────────────────────────────────────────────────────────
   Floating trigger button
───────────────────────────────────────────────────────────────────────────── */
const FloatingTrigger: React.FC = () => {
  const isAssistantOpen = useAIStore((s) => s.isAssistantOpen);
  const setAssistantOpen = useAIStore((s) => s.setAssistantOpen);
  const isFullPlayerOpen = usePlayerStore((s) => s.isFullPlayerOpen);

  // Hide when the modal or full player is already open
  if (isAssistantOpen || isFullPlayerOpen) return null;

  return (
    <div className="fixed right-4 bottom-24 z-20 pointer-events-auto">
      <button
        type="button"
        id="ai-music-assistant-trigger"
        aria-label="Open Harmonix AI Music Assistant"
        onClick={() => {
          triggerHaptic('medium');
          setAssistantOpen(true);
        }}
        className="group relative flex h-12 w-12 items-center justify-center rounded-full border active:scale-95 transition-all duration-200 hover:scale-110"
        style={{
          background:
            'linear-gradient(135deg, var(--hx-amber) 0%, #E2BA7B 60%, #FAF7F4 100%)',
          color: '#0A0908',
          borderColor: 'rgba(250,247,244,0.4)',
          boxShadow: '0 12px 32px -8px rgba(200,155,88,0.55)',
        }}
      >
        <Sparkles
          className="h-5 w-5 transition-transform group-hover:rotate-12"
          style={{ fill: '#0A0908' }}
        />

        {/* Online indicator */}
        <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
          <span
            className="relative inline-flex h-3.5 w-3.5 rounded-full border-2"
            style={{ borderColor: 'var(--hx-bg-0)', background: '#10b981' }}
          />
        </span>

        {/* Hover tooltip */}
        <span
          className="pointer-events-none absolute right-full mr-2.5 hidden rounded-lg px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap group-hover:block"
          style={{
            background: 'var(--hx-bg-2)',
            color: 'var(--hx-text-1)',
            border: '1px solid var(--hx-border-1)',
            boxShadow: '0 4px 12px -2px rgba(0,0,0,0.4)',
          }}
        >
          Harmonix AI
        </span>
      </button>
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────────────────────
   Chat modal
───────────────────────────────────────────────────────────────────────────── */
const ChatModal: React.FC = () => {
  const isAssistantOpen = useAIStore((s) => s.isAssistantOpen);
  const setAssistantOpen = useAIStore((s) => s.setAssistantOpen);
  const messages = useAIStore((s) => s.messages);
  const isLoading = useAIStore((s) => s.isLoading);
  const sendMessage = useAIStore((s) => s.sendMessage);
  const clearChat = useAIStore((s) => s.clearChat);

  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const addToQueue = usePlayerStore((s) => s.addToQueue);
  const tracks = useLibraryStore((s) => s.tracks);

  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll on new messages
  useEffect(() => {
    if (isAssistantOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isAssistantOpen, isLoading]);

  // Auto-focus input on open
  useEffect(() => {
    if (isAssistantOpen) {
      setTimeout(() => inputRef.current?.focus(), 250);
    }
  }, [isAssistantOpen]);

  const handleSend = useCallback(
    (textToSend?: string) => {
      const text = (textToSend ?? input).trim();
      if (!text || isLoading) return;
      sendMessage(text);
      setInput('');
    },
    [input, isLoading, sendMessage]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleQuickPrompt = (prompt: string) => {
    triggerHaptic('selection');
    handleSend(prompt);
  };

  /* Speech-to-text */
  const toggleSpeech = () => {
    triggerHaptic('medium');
    const SpeechRecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognitionCtor) {
      alert('Speech recognition is not supported in this browser.');
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognitionCtor();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';
      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onerror = () => setIsListening(false);
      recognition.onresult = (event: SpeechRecognitionEvent) => {
        const transcript = event.results[0]?.[0]?.transcript;
        if (transcript) {
          setInput(transcript);
          handleSend(transcript);
        }
      };
      recognition.start();
    } catch {
      setIsListening(false);
    }
  };

  /* Match library tracks mentioned in an AI reply → 1-tap playback chips */
  const findMatchingTracks = (content: string) => {
    if (!tracks?.length) return [];
    const lower = content.toLowerCase();
    return tracks
      .filter((t) => t.title.length > 3 && lower.includes(t.title.toLowerCase()))
      .slice(0, 3);
  };

  if (!isAssistantOpen) return null;

  return (
    <div
      id="ai-music-assistant-backdrop"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center backdrop-blur-md transition-all"
      style={{ background: 'rgba(0,0,0,0.75)' }}
    >
      <div
        id="ai-music-assistant-modal"
        className="relative flex h-[90vh] sm:h-[680px] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl shadow-2xl"
        style={{
          border: '1px solid var(--hx-border-2)',
          background: 'var(--hx-bg-0)',
        }}
      >
        {/* ── Header ─────────────────────────────────────────────────────── */}
        <div
          className="flex items-center justify-between border-b px-4 py-3.5"
          style={{
            borderColor: 'var(--hx-border-1)',
            background: 'var(--hx-bg-1)',
          }}
        >
          <div className="flex items-center gap-3">
            <div
              className="relative flex h-10 w-10 items-center justify-center rounded-2xl"
              style={{
                background: 'linear-gradient(135deg, var(--hx-amber) 0%, #F3D7A4 100%)',
                color: '#0A0908',
                boxShadow: '0 4px 16px -4px rgba(200,155,88,0.45)',
              }}
            >
              <Sparkles className="h-5 w-5" style={{ fill: '#0A0908' }} />
              <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold" style={{ color: 'var(--hx-text-1)' }}>
                  Harmonix AI
                </h2>
                <span
                  className="rounded-full px-2 py-0.5 text-[9px] font-bold"
                  style={{
                    background: 'rgba(200,155,88,0.15)',
                    border: '1px solid rgba(200,155,88,0.4)',
                    color: 'var(--hx-amber)',
                  }}
                >
                  MiniMax M3
                </span>
              </div>
              <p
                className="text-[11px] flex items-center gap-1"
                style={{ color: 'var(--hx-text-3)' }}
              >
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Powered by OpenRouter
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={clearChat}
              title="Clear conversation"
              className="rounded-xl p-2 transition active:scale-95"
              style={{ color: 'var(--hx-text-3)' }}
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setAssistantOpen(false);
              }}
              title="Close"
              className="rounded-xl p-2 transition active:scale-95"
              style={{ color: 'var(--hx-text-3)' }}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* ── Current-track context strip ────────────────────────────────── */}
        {currentTrack && (
          <div
            className="flex items-center justify-between gap-2 border-b px-4 py-2 text-xs"
            style={{
              borderColor: 'var(--hx-border-1)',
              background: 'var(--hx-bg-2)',
            }}
          >
            <div className="flex items-center gap-2 overflow-hidden">
              <Disc
                className="h-3.5 w-3.5 shrink-0 animate-spin"
                style={{ color: 'var(--hx-amber)', animationDuration: '6s' }}
              />
              <span
                className="truncate"
                style={{ color: 'var(--hx-text-2)' }}
              >
                <strong
                  className="font-medium"
                  style={{ color: 'var(--hx-text-1)' }}
                >
                  {currentTrack.title}
                </strong>
                {' • '}
                {currentTrack.artist}
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                handleQuickPrompt(
                  `Analyze the song "${currentTrack.title}" by "${currentTrack.artist}". What is its mood, vibe, musical style, and key characteristics?`
                )
              }
              className="shrink-0 rounded-lg px-2 py-1 text-[10px] font-semibold transition"
              style={{
                background: 'rgba(200,155,88,0.18)',
                color: 'var(--hx-amber)',
                border: '1px solid rgba(200,155,88,0.4)',
              }}
            >
              Analyze Vibe
            </button>
          </div>
        )}

        {/* ── Message list ───────────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            const matched = !isUser ? findMatchingTracks(msg.content) : [];

            return (
              <div
                key={msg.id}
                className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser && (
                  <div
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl mt-0.5"
                    style={{
                      background: 'rgba(200,155,88,0.18)',
                      border: '1px solid rgba(200,155,88,0.4)',
                      color: 'var(--hx-amber)',
                    }}
                  >
                    <Bot className="h-4 w-4" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl p-3.5 text-xs sm:text-sm leading-relaxed ${
                    isUser ? 'rounded-tr-sm' : 'rounded-tl-sm'
                  }`}
                  style={
                    isUser
                      ? {
                          background: 'var(--hx-amber)',
                          color: '#0A0908',
                          fontWeight: 500,
                          boxShadow: '0 4px 16px -6px rgba(200,155,88,0.5)',
                        }
                      : {
                          border: '1px solid var(--hx-border-1)',
                          background: 'var(--hx-bg-1)',
                          color: 'var(--hx-text-1)',
                        }
                  }
                >
                  {isUser ? (
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  ) : (
                    <div className="prose prose-invert prose-sm max-w-none space-y-2 [&_p]:leading-relaxed [&_ul]:list-disc [&_ul]:pl-4 [&_li]:my-1 [&_strong]:text-[#FAF7F4] [&_code]:rounded [&_code]:bg-[#24211D] [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-[#C89B58]">
                      <Markdown>{msg.content}</Markdown>
                    </div>
                  )}

                  {/* 1-tap playback chips for library matches */}
                  {matched.length > 0 && (
                    <div
                      className="mt-3 pt-2.5 space-y-1.5"
                      style={{ borderTop: '1px solid var(--hx-border-1)' }}
                    >
                      <span
                        className="text-[10px] font-bold uppercase tracking-wider"
                        style={{ color: 'var(--hx-amber)' }}
                      >
                        Playable in Library:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {matched.map((track) => (
                          <div
                            key={track.id}
                            className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px]"
                            style={{
                              border: '1px solid var(--hx-border-1)',
                              background: 'var(--hx-bg-2)',
                              color: 'var(--hx-text-1)',
                            }}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                triggerHaptic('medium');
                                playTrack(track, tracks);
                              }}
                              className="flex items-center gap-1 font-semibold"
                              style={{ color: 'var(--hx-amber)' }}
                            >
                              <Play className="h-3 w-3 fill-current" />
                              <span className="truncate max-w-[130px]">{track.title}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                triggerHaptic('light');
                                addToQueue(track);
                              }}
                              title="Add to queue"
                              className="ml-1"
                              style={{ color: 'var(--hx-text-3)' }}
                            >
                              <ListPlus className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* Typing indicator */}
          {isLoading && (
            <div className="flex items-center gap-2.5">
              <div
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl"
                style={{
                  background: 'rgba(200,155,88,0.18)',
                  border: '1px solid rgba(200,155,88,0.4)',
                  color: 'var(--hx-amber)',
                }}
              >
                <Bot className="h-4 w-4" />
              </div>
              <div
                className="flex items-center gap-1.5 rounded-2xl px-4 py-3 text-xs"
                style={{
                  border: '1px solid var(--hx-border-1)',
                  background: 'var(--hx-bg-1)',
                  color: 'var(--hx-text-3)',
                }}
              >
                <span
                  className="h-2 w-2 rounded-full animate-bounce"
                  style={{ background: 'var(--hx-amber)', animationDelay: '0ms' }}
                />
                <span
                  className="h-2 w-2 rounded-full animate-bounce"
                  style={{ background: 'var(--hx-amber)', animationDelay: '150ms' }}
                />
                <span
                  className="h-2 w-2 rounded-full animate-bounce"
                  style={{ background: 'var(--hx-amber)', animationDelay: '300ms' }}
                />
                <span className="ml-1 text-[11px]">MiniMax M3 thinking…</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* ── Quick-prompt chips ─────────────────────────────────────────── */}
        <div
          className="border-t px-4 py-2"
          style={{
            borderColor: 'var(--hx-border-1)',
            background: 'var(--hx-bg-2)',
          }}
        >
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar text-xs">
            {QUICK_PROMPTS.map(({ label, icon, prompt }) => (
              <button
                key={label}
                type="button"
                disabled={isLoading}
                onClick={() => handleQuickPrompt(prompt)}
                className="flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[11px] active:scale-95 transition disabled:opacity-50"
                style={{
                  border: '1px solid var(--hx-border-1)',
                  background: 'var(--hx-bg-1)',
                  color: 'var(--hx-text-2)',
                }}
              >
                {icon}
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* ── Input bar ─────────────────────────────────────────────────── */}
        <div
          className="border-t p-3"
          style={{
            borderColor: 'var(--hx-border-1)',
            background: 'var(--hx-bg-1)',
          }}
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleSpeech}
              title={isListening ? 'Stop listening' : 'Voice input'}
              className="rounded-xl p-2.5 transition"
              style={
                isListening
                  ? {
                      background: 'var(--hx-rose)',
                      color: '#FAF7F4',
                      animation: 'pulse 1.5s ease-in-out infinite',
                    }
                  : {
                      background: 'var(--hx-bg-2)',
                      color: 'var(--hx-text-3)',
                      border: '1px solid var(--hx-border-1)',
                    }
              }
            >
              {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>

            <input
              ref={inputRef}
              type="text"
              id="ai-music-assistant-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                isListening
                  ? 'Listening…'
                  : 'Ask about music, theory, or recommendations…'
              }
              disabled={isLoading}
              className="flex-1 rounded-xl py-2.5 px-3.5 text-xs sm:text-sm focus:outline-none transition disabled:opacity-50"
              style={{
                border: '1px solid var(--hx-border-1)',
                background: 'var(--hx-bg-0)',
                color: 'var(--hx-text-1)',
              }}
            />

            <button
              type="button"
              id="ai-music-assistant-send"
              disabled={!input.trim() || isLoading}
              onClick={() => handleSend()}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl active:scale-95 transition"
              style={{
                background: 'var(--hx-amber)',
                color: '#0A0908',
                boxShadow: '0 4px 16px -6px rgba(200,155,88,0.5)',
                opacity: !input.trim() || isLoading ? 0.4 : 1,
              }}
            >
              <Send className="h-4 w-4 fill-current" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────────────────────
   Public export — single component to drop into the app layout
───────────────────────────────────────────────────────────────────────────── */
export const AIMusicAssistant: React.FC = () => (
  <>
    <FloatingTrigger />
    <ChatModal />
  </>
);
