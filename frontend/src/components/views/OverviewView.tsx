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
    <div className="space-y-6 sm:space-y-8 pb-12">
      {/* Hero Introduction & Primary Actions */}
      <div className="sw-card p-6 sm:p-8 lg:p-10">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[6px] bg-teal-50 border border-teal-200 text-primary text-xs font-semibold uppercase tracking-wider mb-4">
            <span className="w-2 h-2 rounded-full bg-primary"></span>
            Voice-First Restaurant Operational Memory
          </div>
          <h1 className="text-2xl sm:text-[36px] font-semibold tracking-tight text-text-primary leading-tight">
            Speak your shift updates.{' '}
            <span className="text-primary">Never lose context between shifts.</span>
          </h1>
          <p className="mt-3 text-sm sm:text-base text-text-secondary max-w-2xl leading-relaxed">
            SHIFTWISE captures spoken operational updates in your kitchen, pantry, and dining floor.
            Original transcripts are preserved and structured into operational memory so subsequent shifts can retrieve and resolve pending issues seamlessly.
          </p>

          <div className="mt-6 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4">
            <button
              onClick={onOpenVoice}
              className="sw-btn-primary !px-5 !py-3"
            >
              <Mic className="w-5 h-5 shrink-0" />
              <span>Tap to Speak Operational Note</span>
            </button>

            <button
              onClick={() => onNavigateTab('memory')}
              className="sw-btn-outline !px-5 !py-3"
            >
              <Database className="w-4 h-4 text-text-secondary shrink-0" />
              <span>Browse Memory Bank ({openEntries.length} Open)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="sw-card-status">
          <div className="flex items-center justify-between text-text-secondary">
            <span className="text-[13px] font-medium">Pending Issues</span>
            <AlertTriangle className="w-4 h-4 text-warning shrink-0" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-[30px] font-semibold text-text-primary">
              {openEntries.length}
            </span>
            <span className="text-[13px] text-text-secondary">requiring action</span>
          </div>
        </div>

        <div className="sw-card-status">
          <div className="flex items-center justify-between text-text-secondary">
            <span className="text-[13px] font-medium">Urgent Attention</span>
            <Flame className="w-4 h-4 text-error shrink-0" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-[30px] font-semibold text-error">
              {urgentEntries.length}
            </span>
            <span className="text-[13px] text-text-secondary">critical / high</span>
          </div>
        </div>

        <div className="sw-card-status">
          <div className="flex items-center justify-between text-text-secondary">
            <span className="text-[13px] font-medium">Resolved This Cycle</span>
            <CheckCircle className="w-4 h-4 text-success shrink-0" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-[30px] font-semibold text-success">
              {resolvedCount}
            </span>
            <span className="text-[13px] text-text-secondary">closed records</span>
          </div>
        </div>

        <div className="sw-card-status">
          <div className="flex items-center justify-between text-text-secondary">
            <span className="text-[13px] font-medium">Active Shift</span>
            <Clock className="w-4 h-4 text-primary shrink-0" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-lg font-semibold text-text-primary truncate">
              {handoverSummary?.active_shift || 'Shift Active'}
            </span>
          </div>
        </div>
      </div>

      {/* Two Column Layout: Urgent Attention & Shift Briefing */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
        {/* Left 2 Cols: Urgent Attention Items */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-error shrink-0"></span>
              <h2 className="text-lg font-semibold text-text-primary">Active Operational Notes</h2>
            </div>
            <button
              onClick={() => onNavigateTab('memory')}
              className="min-h-[44px] px-2 text-[13px] font-semibold text-primary hover:text-primary-hover flex items-center gap-1 cursor-pointer"
            >
              <span>View all ({entries.length})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {openEntries.length === 0 ? (
            <div className="sw-card p-8 text-center">
              <ShieldCheck className="w-10 h-10 text-success mx-auto mb-3" />
              <p className="text-base font-semibold text-text-primary">All shifts are currently clear</p>
              <p className="text-sm text-text-secondary mt-1">
                No open operational issues are pending. Use voice to capture anything new.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {openEntries.slice(0, 4).map((entry) => (
                <div
                  key={entry.id}
                  className="sw-card p-4 sm:p-5 hover:border-gray-300 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge type="priority" value={entry.priority} />
                      <Badge type="category" value={entry.category} />
                      <span className="text-xs font-mono text-text-secondary">#{entry.id}</span>
                    </div>
                    <h3 className="text-[16px] sm:text-[18px] font-semibold text-text-primary leading-snug">
                      {entry.title}
                    </h3>
                    <p className="text-[13px] sm:text-sm text-text-secondary italic line-clamp-2 bg-background p-2.5 rounded-[8px] border border-border">
                      "{entry.transcript}"
                    </p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-text-secondary pt-0.5">
                      <span>Logged by: {entry.logged_by}</span>
                      <span>•</span>
                      <span>Shift: {entry.shift_type}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => onOpenResolve(entry)}
                    className="sw-btn-outline self-start sm:self-center shrink-0 !text-[14px] hover:!border-success hover:!text-success"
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
          <div className="sw-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg font-semibold text-text-primary">Shift Handover Status</h3>
              <span className="text-[13px] font-semibold text-primary">
                {handoverSummary?.current_date || 'Today'}
              </span>
            </div>
            <div className="p-3.5 rounded-[8px] bg-background border border-border space-y-2.5">
              <div className="flex justify-between text-sm">
                <span className="text-text-secondary">Pending Items to Brief:</span>
                <span className="font-semibold text-text-primary">
                  {handoverSummary?.open_entries_count ?? openEntries.length}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-text-secondary">Critical / Urgent:</span>
                <span className="font-semibold text-error">
                  {handoverSummary?.urgent_entries_count ?? urgentEntries.length}
                </span>
              </div>
            </div>

            <button
              onClick={() => onNavigateTab('handover')}
              className="sw-btn-secondary w-full"
            >
              <span>Generate Handover Briefing</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Recent Activity Mini-Feed */}
          <div className="sw-card p-5 space-y-3">
            <h3 className="text-lg font-semibold text-text-primary">Recent Shift Activity</h3>
            {activities.length === 0 ? (
              <p className="text-[13px] text-text-secondary">No recent activity recorded.</p>
            ) : (
              <div className="space-y-3">
                {activities.slice(0, 4).map((act) => (
                  <div key={act.id} className="text-[13px] border-l-2 border-primary/40 pl-3 py-0.5">
                    <p className="text-text-primary font-medium leading-snug">{act.details}</p>
                    <span className="text-xs text-text-secondary">
                      {new Date(act.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
