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
    <header className="sticky top-0 z-40 w-full bg-surface border-b border-border shadow-xs">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
        {/* Brand identity */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="w-9 h-9 rounded-[8px] bg-primary flex items-center justify-center text-white shrink-0 shadow-xs">
            <Mic className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-semibold tracking-tight text-base sm:text-lg text-text-primary whitespace-nowrap">
                SHIFTWISE
              </span>
              <span className="hidden sm:inline-flex text-[11px] font-medium px-1.5 py-0.5 rounded-[6px] bg-gray-100 text-text-secondary border border-border">
                v1.0
              </span>
            </div>
            <p className="text-[11px] lg:text-[12px] text-text-secondary hidden sm:block whitespace-nowrap">
              Operational Memory for Restaurant Shifts
            </p>
          </div>
        </div>

        {/* Center / Right controls */}
        <div className="flex items-center gap-2 lg:gap-3 shrink-0">
          {/* Active Shift Indicator */}
          <div className="hidden md:flex items-center gap-1.5 lg:gap-2 px-2.5 lg:px-3 py-1.5 rounded-[8px] bg-background border border-border text-xs lg:text-[13px] text-text-secondary">
            <Clock className="w-3.5 h-3.5 text-primary shrink-0" />
            <span className="font-medium text-text-primary whitespace-nowrap">{activeShift || 'Current Shift'}</span>
          </div>

          {/* Backend Status indicator */}
          <div
            className="flex items-center gap-1.5 lg:gap-2 px-2.5 lg:px-3 py-1.5 rounded-[8px] bg-background border border-border text-xs lg:text-[13px]"
            title={health?.status === 'ok' ? 'Engine Ready' : 'Connecting...'}
          >
            {health?.status === 'ok' ? (
              <>
                <span className="w-2 h-2 rounded-full bg-success shrink-0"></span>
                <span className="text-text-secondary font-medium sm:hidden">Ready</span>
                <span className="text-text-secondary font-medium hidden sm:inline whitespace-nowrap">Engine Ready</span>
              </>
            ) : (
              <>
                <AlertCircle className="w-3.5 h-3.5 text-error shrink-0" />
                <span className="text-error font-medium sm:hidden">Syncing</span>
                <span className="text-error font-medium hidden sm:inline whitespace-nowrap">Connecting...</span>
              </>
            )}
          </div>

          {/* Prominent Voice Quick Trigger */}
          <button
            onClick={onOpenVoice}
            className="sw-btn-primary !min-h-[44px] !px-3 lg:!px-4 !text-[13px] lg:!text-[14px]"
          >
            <Mic className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">Record Update</span>
            <span className="sm:hidden">Speak</span>
          </button>
        </div>
      </div>
    </header>
  );
};
