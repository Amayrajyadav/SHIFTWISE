import React from 'react';
import { Mic, AlertTriangle, CheckCircle, Database, ArrowRight, Clock, ShieldCheck, Flame } from 'lucide-react';
import type { OperationalEntry, ShiftHandoverSummary, ActivityLog } from '../../types';
import { Badge } from '../Badge';

interface OverviewViewProps {
  entries: OperationalEntry[];
  handoverSummary: ShiftHandoverSummary | null;
  activities: ActivityLog[];
  onOpenVoice: () => void;
  onNavigateTab: (tab: 'overview' | 'voice' | 'memory' | 'handover' | 'activity') => void;
  onOpenResolve: (entry: OperationalEntry) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  entries,
  handoverSummary,
  activities,
  onOpenVoice,
  onNavigateTab,
  onOpenResolve,
}) => {
  const openEntries = entries.filter((e) => e.status !== 'resolved');
  const urgentEntries = openEntries.filter((e) => e.priority === 'urgent' || e.priority === 'high');
  const resolvedCount = entries.filter((e) => e.status === 'resolved').length;

  return (
    <div className="space-y-8 pb-12">
      {/* Hero Introduction & Prominent Voice Action */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-zinc-900 to-zinc-950 border border-zinc-800/80 p-6 sm:p-10 shadow-2xl">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-amber-500/10 blur-3xl pointer-events-none"></div>
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-semibold uppercase tracking-wider mb-4">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
            Voice-First Restaurant Operational Memory
          </div>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-tight">
            Speak your shift updates. <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-amber-200">
              Never lose context between shifts.
            </span>
          </h1>
          <p className="mt-4 text-base sm:text-lg text-zinc-400 max-w-2xl leading-relaxed">
            SHIFTWISE captures spoken operational updates in your kitchen, pantry, and dining floor.
            Original transcripts are preserved and structured into operational memory so subsequent shifts can retrieve and resolve pending issues seamlessly.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            {/* The most prominent element: Primary Voice Button */}
            <button
              onClick={onOpenVoice}
              className="group flex items-center gap-3 px-6 py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 active:scale-98 text-zinc-950 font-bold text-base shadow-xl shadow-amber-500/25 transition-all duration-200 cursor-pointer"
            >
              <div className="w-8 h-8 rounded-xl bg-zinc-950/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Mic className="w-5 h-5 text-zinc-950" />
              </div>
              <span>Tap to Speak Operational Note</span>
            </button>

            <button
              onClick={() => onNavigateTab('memory')}
              className="flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/60 text-zinc-200 font-semibold text-sm transition-all cursor-pointer"
            >
              <Database className="w-4 h-4 text-zinc-400" />
              <span>Browse Memory Bank ({openEntries.length} Open)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 backdrop-blur-sm">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="text-xs font-medium">Pending Issues</span>
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-white">{openEntries.length}</span>
            <span className="text-xs text-zinc-500">requiring action</span>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 backdrop-blur-sm">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="text-xs font-medium">Urgent Attention</span>
            <Flame className="w-4 h-4 text-rose-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-rose-400">{urgentEntries.length}</span>
            <span className="text-xs text-zinc-500">critical / high</span>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 backdrop-blur-sm">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="text-xs font-medium">Resolved This Cycle</span>
            <CheckCircle className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-emerald-400">{resolvedCount}</span>
            <span className="text-xs text-zinc-500">closed records</span>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 backdrop-blur-sm">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="text-xs font-medium">Active Shift</span>
            <Clock className="w-4 h-4 text-blue-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-lg font-bold text-white truncate">
              {handoverSummary?.active_shift || 'Shift Active'}
            </span>
          </div>
        </div>
      </div>

      {/* Two Column Layout: Urgent Attention & Shift Briefing */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: Urgent Attention Items */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-rose-500"></div>
              <h2 className="text-lg font-semibold text-white">Active Operational Notes</h2>
            </div>
            <button
              onClick={() => onNavigateTab('memory')}
              className="text-xs font-medium text-amber-400 hover:text-amber-300 flex items-center gap-1 cursor-pointer"
            >
              View all ({entries.length})
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {openEntries.length === 0 ? (
            <div className="p-8 rounded-2xl bg-zinc-900/40 border border-zinc-800/60 text-center">
              <ShieldCheck className="w-10 h-10 text-emerald-400 mx-auto mb-3" />
              <p className="text-sm font-semibold text-zinc-200">All shifts are currently clear!</p>
              <p className="text-xs text-zinc-400 mt-1">
                No open operational issues are pending. Use voice to capture anything new.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {openEntries.slice(0, 4).map((entry) => (
                <div
                  key={entry.id}
                  className="p-4 rounded-2xl bg-zinc-900/70 hover:bg-zinc-900 border border-zinc-800 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge type="priority" value={entry.priority} />
                      <Badge type="category" value={entry.category} />
                      <span className="text-[11px] text-zinc-500">#{entry.id}</span>
                    </div>
                    <h3 className="text-sm font-semibold text-zinc-100">{entry.title}</h3>
                    <p className="text-xs text-zinc-400 italic line-clamp-2 bg-zinc-950/60 p-2 rounded-lg border border-zinc-800/40">
                      "{entry.transcript}"
                    </p>
                    <div className="flex items-center gap-3 text-[11px] text-zinc-500 pt-1">
                      <span>Logged by: {entry.logged_by}</span>
                      <span>•</span>
                      <span>Shift: {entry.shift_type}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => onOpenResolve(entry)}
                    className="self-start sm:self-center px-3.5 py-2 rounded-xl text-xs font-semibold bg-zinc-800 hover:bg-emerald-600 hover:text-white text-zinc-300 border border-zinc-700/60 transition-all cursor-pointer whitespace-nowrap"
                  >
                    Resolve Issue
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Col: Shift Handover Snapshot & Recent Audits */}
        <div className="space-y-6">
          {/* Shift Handover Card */}
          <div className="p-5 rounded-2xl bg-gradient-to-b from-zinc-900 to-zinc-900/60 border border-zinc-800 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Shift Handover Status</h3>
              <span className="text-xs font-medium text-amber-400">
                {handoverSummary?.current_date || 'Today'}
              </span>
            </div>
            <div className="p-3.5 rounded-xl bg-zinc-950/70 border border-zinc-800/60 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-zinc-400">Pending Items to Brief:</span>
                <span className="font-bold text-amber-400">
                  {handoverSummary?.open_entries_count ?? openEntries.length}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-zinc-400">Critical / Urgent:</span>
                <span className="font-bold text-rose-400">
                  {handoverSummary?.urgent_entries_count ?? urgentEntries.length}
                </span>
              </div>
            </div>

            <button
              onClick={() => onNavigateTab('handover')}
              className="w-full py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-200 transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Generate Handover Briefing</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Recent Activity Mini-Feed */}
          <div className="p-5 rounded-2xl bg-zinc-900/40 border border-zinc-800/80 space-y-3">
            <h3 className="text-sm font-semibold text-white">Recent Shift Activity</h3>
            <div className="space-y-2.5">
              {activities.slice(0, 4).map((act) => (
                <div key={act.id} className="text-xs border-l-2 border-amber-500/40 pl-2.5 py-0.5">
                  <p className="text-zinc-300 font-medium">{act.details}</p>
                  <span className="text-[10px] text-zinc-500">
                    {new Date(act.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
