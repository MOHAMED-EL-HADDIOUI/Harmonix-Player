import React, { useState, useRef, useEffect } from 'react';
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
  HelpCircle,
  Radio,
} from 'lucide-react';
import Markdown from 'react-markdown';
import { useAIStore } from '../store/aiStore';
import { usePlayerStore } from '../store/playerStore';
import { useLibraryStore } from '../store/libraryStore';
import { usePlaylistStore } from '../store/playlistStore';
import { triggerHaptic } from '../utils/haptics';

export const AIAssistantModal: React.FC = () => {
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

  // Auto scroll to bottom when messages update
  useEffect(() => {
    if (isAssistantOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isAssistantOpen, isLoading]);

  // Focus input on open
  useEffect(() => {
    if (isAssistantOpen) {
      setTimeout(() => inputRef.current?.focus(), 250);
    }
  }, [isAssistantOpen]);

  if (!isAssistantOpen) return null;

  const handleSend = (textToSend?: string) => {
    const text = textToSend || input;
    if (!text.trim() || isLoading) return;
    sendMessage(text);
    setInput('');
  };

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

  // Speech Recognition support if available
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

  // Find tracks mentioned in message content to offer 1-tap playback
  const findMatchingTracks = (content: string) => {
    if (!tracks || tracks.length === 0) return [];
    const normalizedContent = content.toLowerCase();
    return tracks
      .filter((t) => {
        const titleMatch = t.title.length > 3 && normalizedContent.includes(t.title.toLowerCase());
        return titleMatch;
      })
      .slice(0, 3);
  };

  return (
    <div
      id="ai-assistant-modal-backdrop"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-md transition-all"
    >
      <div
        id="ai-assistant-modal-container"
        className="relative flex h-[90vh] sm:h-[680px] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl border border-[#2F2B26] bg-[#0E0D0C] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#22201D] bg-[#141211] px-4 py-3.5">
          <div className="flex items-center gap-3">
            <div className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-[#C89B58] to-[#F3D7A4] text-[#0A0908] shadow-md shadow-[#C89B58]/20">
              <Sparkles className="h-5 w-5 fill-[#0A0908]" />
              <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-[#FAF7F4]">Harmonix AI</h2>
                <span className="rounded-full bg-[#C89B58]/15 border border-[#C89B58]/30 px-2 py-0.5 text-[9px] font-bold text-[#C89B58]">
                  MiniMax M3
                </span>
              </div>
              <p className="text-[11px] text-[#8E8882] flex items-center gap-1">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Powered by OpenRouter API
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={clearChat}
              title="Clear conversation"
              className="rounded-xl p-2 text-[#8E8882] hover:bg-[#1E1C1A] hover:text-[#FAF7F4] active:scale-95 transition"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setAssistantOpen(false);
              }}
              title="Close Assistant"
              className="rounded-xl p-2 text-[#8E8882] hover:bg-[#1E1C1A] hover:text-[#FAF7F4] active:scale-95 transition"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Current Track Context Strip */}
        {currentTrack && (
          <div className="flex items-center justify-between gap-2 border-b border-[#1E1C1A] bg-[#12100F] px-4 py-2 text-xs">
            <div className="flex items-center gap-2 overflow-hidden">
              <Disc className="h-3.5 w-3.5 shrink-0 text-[#C89B58] animate-spin" style={{ animationDuration: '6s' }} />
              <span className="truncate text-[#B5ADA6]">
                <strong className="text-[#FAF7F4] font-medium">{currentTrack.title}</strong> • {currentTrack.artist}
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleQuickPrompt(`Analyze the song "${currentTrack.title}" by "${currentTrack.artist}". What is the mood, vibe, and musical style?`)}
              className="shrink-0 rounded-lg bg-[#C89B58]/20 px-2 py-1 text-[10px] font-semibold text-[#C89B58] hover:bg-[#C89B58]/30 transition"
            >
              Analyze Vibe
            </button>
          </div>
        )}

        {/* Messages Scroll Area */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            const matchedTracks = !isUser ? findMatchingTracks(msg.content) : [];

            return (
              <div
                key={msg.id}
                className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser && (
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#C89B58]/20 border border-[#C89B58]/40 text-[#C89B58] mt-0.5">
                    <Bot className="h-4 w-4" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl p-3.5 text-xs sm:text-sm leading-relaxed ${
                    isUser
                      ? 'bg-[#C89B58] text-[#0A0908] font-medium rounded-tr-sm shadow-md'
                      : 'border border-[#262320] bg-[#171514] text-[#E0D8D0] rounded-tl-sm'
                  }`}
                >
                  {isUser ? (
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  ) : (
                    <div className="prose prose-invert prose-sm max-w-none space-y-2 [&_p]:leading-relaxed [&_ul]:list-disc [&_ul]:pl-4 [&_li]:my-1 [&_strong]:text-[#FAF7F4] [&_code]:rounded [&_code]:bg-[#24211D] [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-[#C89B58]">
                      <Markdown>{msg.content}</Markdown>
                    </div>
                  )}

                  {/* 1-Tap Playback Chips for tracks identified in AI recommendation */}
                  {matchedTracks.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-[#2B2723] space-y-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#C89B58]">
                        Playable in Library:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {matchedTracks.map((track) => (
                          <div
                            key={track.id}
                            className="flex items-center gap-1 rounded-lg border border-[#38332B] bg-[#1F1C18] px-2 py-1 text-[11px] text-[#FAF7F4]"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                triggerHaptic('medium');
                                playTrack(track, tracks);
                              }}
                              className="flex items-center gap-1 text-[#C89B58] hover:text-[#DFB26F] font-semibold"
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
                              className="ml-1 text-[#8E8882] hover:text-[#FAF7F4]"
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

          {/* Typing Indicator */}
          {isLoading && (
            <div className="flex items-center gap-2.5">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#C89B58]/20 border border-[#C89B58]/40 text-[#C89B58]">
                <Bot className="h-4 w-4" />
              </div>
              <div className="flex items-center gap-1.5 rounded-2xl border border-[#262320] bg-[#171514] px-4 py-3 text-xs text-[#8E8882]">
                <span className="h-2 w-2 rounded-full bg-[#C89B58] animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="h-2 w-2 rounded-full bg-[#C89B58] animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="h-2 w-2 rounded-full bg-[#C89B58] animate-bounce" style={{ animationDelay: '300ms' }} />
                <span className="ml-1 text-[11px] text-[#8E8882]">MiniMax M3 thinking...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Quick Suggestion Pills */}
        <div className="border-t border-[#1C1A18] bg-[#11100F] px-4 py-2">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar text-xs">
            <button
              type="button"
              disabled={isLoading}
              onClick={() => handleQuickPrompt('Recommend 3 great tracks from my local library and explain why they fit together')}
              className="flex shrink-0 items-center gap-1 rounded-full border border-[#2B2723] bg-[#1A1816] px-3 py-1.5 text-[11px] text-[#C5BEB7] hover:border-[#C89B58]/40 hover:text-[#FAF7F4] active:scale-95 transition disabled:opacity-50"
            >
              <Wand2 className="h-3 w-3 text-[#C89B58]" />
              <span>Recommend from Library</span>
            </button>
            <button
              type="button"
              disabled={isLoading}
              onClick={() => handleQuickPrompt('Give me an energizing workout playlist concept with smooth transition tempos')}
              className="flex shrink-0 items-center gap-1 rounded-full border border-[#2B2723] bg-[#1A1816] px-3 py-1.5 text-[11px] text-[#C5BEB7] hover:border-[#C89B58]/40 hover:text-[#FAF7F4] active:scale-95 transition disabled:opacity-50"
            >
              <span>⚡ Workout Flow</span>
            </button>
            <button
              type="button"
              disabled={isLoading}
              onClick={() => handleQuickPrompt('Suggest a relaxing nighttime ambient & acoustic session playlist')}
              className="flex shrink-0 items-center gap-1 rounded-full border border-[#2B2723] bg-[#1A1816] px-3 py-1.5 text-[11px] text-[#C5BEB7] hover:border-[#C89B58]/40 hover:text-[#FAF7F4] active:scale-95 transition disabled:opacity-50"
            >
              <span>🌙 Chill Evening</span>
            </button>
            <button
              type="button"
              disabled={isLoading}
              onClick={() => handleQuickPrompt('What are some audiophile equalizer tips for deep bass and crisp vocals?')}
              className="flex shrink-0 items-center gap-1 rounded-full border border-[#2B2723] bg-[#1A1816] px-3 py-1.5 text-[11px] text-[#C5BEB7] hover:border-[#C89B58]/40 hover:text-[#FAF7F4] active:scale-95 transition disabled:opacity-50"
            >
              <span>🎚️ EQ Tuning Tips</span>
            </button>
          </div>
        </div>

        {/* Input Bar */}
        <div className="border-t border-[#22201D] bg-[#141211] p-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleSpeech}
              title={isListening ? 'Stop listening' : 'Voice input'}
              className={`rounded-xl p-2.5 transition ${
                isListening
                  ? 'bg-rose-600 text-white animate-pulse'
                  : 'bg-[#1C1A18] text-[#8E8882] hover:text-[#FAF7F4]'
              }`}
            >
              {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>

            <div className="relative flex-1">
              <input
                ref={inputRef}
                type="text"
                id="ai-assistant-input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={isListening ? 'Listening to voice...' : 'Ask about music, artists, or recommendations...'}
                disabled={isLoading}
                className="w-full rounded-xl border border-[#2A2723] bg-[#0E0D0C] py-2.5 pl-3.5 pr-10 text-xs sm:text-sm text-[#FAF7F4] placeholder-[#726B64] focus:border-[#C89B58] focus:outline-none transition disabled:opacity-50"
              />
            </div>

            <button
              type="button"
              id="ai-assistant-send-btn"
              disabled={!input.trim() || isLoading}
              onClick={() => handleSend()}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#C89B58] text-[#0A0908] shadow-md shadow-[#C89B58]/20 hover:bg-[#DFB26F] active:scale-95 transition disabled:opacity-40 disabled:hover:bg-[#C89B58]"
            >
              <Send className="h-4 w-4 fill-current" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
