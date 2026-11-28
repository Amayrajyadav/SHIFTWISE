import React from 'react';
import { Mic, Clock, AlertCircle } from 'lucide-react';
import type { HealthResponse } from '../types';

interface HeaderProps {
  health: HealthResponse | null;
  activeShift: string;
  onOpenVoice: () => void;
}

export const Header: React.FC<HeaderProps> = ({ health, activeShift, onOpenVoice }) => {
  return (
    <header className="sticky top-0 z-40 w-full backdrop-blur-xl bg-zinc-950/95 border-b border-zinc-800 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand identity */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center shadow-lg shadow-amber-500/20 text-zinc-950">
            <Mic className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold tracking-tight text-lg text-white">SHIFTWISE</span>
              <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 border border-zinc-700/50">
                v1.0
              </span>
            </div>
            <p className="text-[11px] text-zinc-400 hidden sm:block">
              Operational Memory for Restaurant Shifts
            </p>
          </div>
        </div>

        {/* Center / Right controls */}
        <div className="flex items-center gap-3">
          {/* Active Shift Indicator */}
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-900 border border-zinc-800 text-xs text-zinc-300">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            <span className="font-medium text-white">{activeShift || 'Current Shift'}</span>
          </div>

          {/* Backend Status indicator */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-900 border border-zinc-800 text-xs">
            {health?.status === 'ok' ? (
              <>
                <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50"></span>
                <span className="text-zinc-300 hidden sm:inline">Engine Ready</span>
              </>
            ) : (
              <>
                <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
                <span className="text-rose-400 hidden sm:inline">Connecting...</span>
              </>
            )}
          </div>

          {/* Prominent Voice Quick Trigger */}
          <button
            onClick={onOpenVoice}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-95 text-zinc-950 text-xs font-semibold shadow-md shadow-amber-500/20 transition-all duration-150 cursor-pointer"
          >
            <Mic className="w-3.5 h-3.5" />
            <span>Record Update</span>
          </button>
        </div>
      </div>
    </header>
  );
};
