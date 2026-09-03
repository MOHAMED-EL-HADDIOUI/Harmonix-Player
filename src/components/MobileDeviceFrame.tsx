import React, { useState, useEffect } from 'react';
import { Wifi, Battery, Smartphone, Monitor } from 'lucide-react';

interface MobileDeviceFrameProps {
  children: React.ReactNode;
  enabled: boolean;
  onToggle: () => void;
}

export const MobileDeviceFrame: React.FC<MobileDeviceFrameProps> = ({
  children,
  enabled,
  onToggle,
}) => {
  const [timeStr, setTimeStr] = useState('9:41');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const hours = now.getHours();
      const minutes = now.getMinutes().toString().padStart(2, '0');
      setTimeStr(`${hours % 12 || 12}:${minutes}`);
    };
    updateTime();
    const interval = setInterval(updateTime, 10000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-[#050505] text-[#E0D8D0] flex flex-col items-center justify-start sm:p-4">
      {/* Floating Mode Toggle in top right */}
      <div
        className="fixed top-3 right-3 z-40 hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full shadow-xl text-xs font-semibold backdrop-blur-md"
        style={{
          background: 'var(--hx-bg-1)',
          border: '1px solid var(--hx-border-1)',
          color: 'var(--hx-text-2)',
        }}
      >
        <button
          type="button"
          onClick={onToggle}
          className="flex items-center gap-1.5 transition"
          title="Toggle Mobile Handset Frame"
        >
          {enabled ? (
            <>
              <Monitor className="w-3.5 h-3.5" style={{ color: 'var(--hx-amber)' }} />
              <span>Full View</span>
            </>
          ) : (
            <>
              <Smartphone className="w-3.5 h-3.5" style={{ color: 'var(--hx-amber)' }} />
              <span>Phone Frame</span>
            </>
          )}
        </button>
      </div>

      {enabled ? (
        /* Realistic Mobile Phone Casing */
        <div className="relative my-auto w-full max-w-[420px] h-[92vh] max-h-[890px] rounded-[48px] border-[10px] border-[#22201E] bg-[#0A0909] shadow-[0_25px_60px_-15px_rgba(0,0,0,0.95),0_0_0_1px_rgba(200,155,88,0.15)] overflow-hidden flex flex-col">
          {/* Top Speaker / Dynamic Island / Status Bar */}
          <div className="relative z-30 flex-shrink-0 px-6 pt-3 pb-1 flex items-center justify-between text-[11px] font-semibold text-[#9E968F] select-none bg-[#0A0909]">
            <span>{timeStr}</span>

            {/* Dynamic Island Pill */}
            <div className="h-4 w-24 rounded-full bg-black flex items-center justify-center space-x-2 px-2 shadow-inner">
              <span className="h-2 w-2 rounded-full bg-[#1C1A18]" />
              <span className="h-1.5 w-1.5 rounded-full bg-[#2A2016]" />
            </div>

            <div className="flex items-center gap-1.5">
              <Wifi className="w-3 h-3" />
              <Battery className="w-4 h-4 fill-[#E0D8D0]" />
            </div>
          </div>

          {/* Screen Content Container */}
          <div className="relative flex-1 overflow-y-auto overflow-x-hidden flex flex-col bg-[#0A0909]">
            {children}
          </div>

          {/* Bottom Home Indicator Bar */}
          <div className="relative z-30 flex-shrink-0 h-5 w-full bg-[#0A0909] flex items-center justify-center pb-1">
            <div className="h-1 w-32 rounded-full bg-[#3B3630]" />
          </div>
        </div>
      ) : (
        /* Full Width / Tablet / Desktop Mode */
        <div
          className="w-full max-w-2xl min-h-screen flex flex-col shadow-2xl relative"
          style={{
            background: 'var(--hx-bg-0)',
            borderLeft: '1px solid var(--hx-border-1)',
            borderRight: '1px solid var(--hx-border-1)',
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
};
