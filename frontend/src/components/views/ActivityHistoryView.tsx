import React from 'react';
import { CheckCircle2, PlusCircle, ArrowRightLeft, Edit3 } from 'lucide-react';
import type { ActivityLog } from '../../types';

interface ActivityHistoryViewProps {
  activities: ActivityLog[];
}

export const ActivityHistoryView: React.FC<ActivityHistoryViewProps> = ({ activities }) => {
  const getActionIcon = (action: string) => {
    switch (action) {
      case 'ENTRY_CREATED':
        return <PlusCircle className="w-4 h-4 text-amber-400" />;
      case 'ENTRY_RESOLVED':
        return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
      case 'HANDOVER_COMPLETED':
        return <ArrowRightLeft className="w-4 h-4 text-blue-400" />;
      default:
        return <Edit3 className="w-4 h-4 text-zinc-400" />;
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-white">
          Activity & Audit History
        </h2>
        <p className="text-xs text-zinc-400 mt-1">
          Chronological immutable record of operational updates, voice submissions, and shift resolutions.
        </p>
      </div>

      <div className="p-6 rounded-3xl bg-zinc-900/60 border border-zinc-800 space-y-6">
        {activities.length === 0 ? (
          <div className="p-8 text-center text-zinc-500 text-xs italic">
            No activity logged yet.
          </div>
        ) : (
          <div className="relative border-l border-zinc-800 ml-3 space-y-6">
            {activities.map((act) => (
              <div key={act.id} className="relative pl-6 group">
                {/* Dot */}
                <div className="absolute -left-2.5 top-0.5 w-5 h-5 rounded-full bg-zinc-950 border border-zinc-700 flex items-center justify-center">
                  {getActionIcon(act.action)}
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 font-mono">
                      {act.action.replace('_', ' ')}
                    </span>
                    <span className="text-[10px] text-zinc-600">•</span>
                    <span className="text-[11px] text-zinc-500">
                      {new Date(act.created_at).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit'
                      })}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-200 font-medium leading-relaxed">
                    {act.details}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
