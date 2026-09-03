import React from 'react';
import { Sparkles } from 'lucide-react';
import { useAIStore } from '../store/aiStore';
import { usePlayerStore } from '../store/playerStore';
import { triggerHaptic } from '../utils/haptics';

export const AIFloatingTrigger: React.FC = () => {
  const isAssistantOpen = useAIStore((s) => s.isAssistantOpen);
  const setAssistantOpen = useAIStore((s) => s.setAssistantOpen);
  const isFullPlayerOpen = usePlayerStore((s) => s.isFullPlayerOpen);
  const currentTrack = usePlayerStore((s) => s.currentTrack);

  // Hide floating button when full player modal or assistant modal is already open
  if (isAssistantOpen || isFullPlayerOpen) return null;

  return (
    <div className="fixed right-4 bottom-24 z-20 pointer-events-auto">
      <button
        type="button"
        id="floating-ai-assistant-btn"
        aria-label="Open Harmonix AI Assistant"
        onClick={() => {
          triggerHaptic('medium');
          setAssistantOpen(true);
        }}
        className="group relative flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-tr from-[#C89B58] via-[#E2BA7B] to-[#FAF7F4] text-[#0A0908] shadow-xl shadow-[#C89B58]/30 hover:scale-110 active:scale-95 transition-all duration-200 border border-[#FAF7F4]/40"
      >
        <Sparkles className="h-5 w-5 fill-[#0A0908] transition-transform group-hover:rotate-12" />

        {/* Pulsing online status indicator */}
        <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex h-3.5 w-3.5 rounded-full border-2 border-[#0E0D0C] bg-emerald-500" />
        </span>

        {/* Tooltip on hover */}
        <span className="pointer-events-none absolute right-full mr-2.5 hidden rounded-lg bg-[#171514] px-2.5 py-1 text-[11px] font-semibold text-[#FAF7F4] shadow-lg border border-[#2B2723] whitespace-nowrap group-hover:block">
          Harmonix AI
        </span>
      </button>
    </div>
  );
};
