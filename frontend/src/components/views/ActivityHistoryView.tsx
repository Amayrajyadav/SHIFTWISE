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
        return <PlusCircle className="w-4 h-4 text-primary" />;
      case 'ENTRY_RESOLVED':
        return <CheckCircle2 className="w-4 h-4 text-success" />;
      case 'HANDOVER_COMPLETED':
        return <ArrowRightLeft className="w-4 h-4 text-secondary" />;
      default:
        return <Edit3 className="w-4 h-4 text-text-secondary" />;
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      <div>
        <h2 className="text-2xl sm:text-[30px] font-semibold tracking-tight text-text-primary">
          Activity & Audit History
        </h2>
        <p className="text-sm text-text-secondary mt-1">
          Chronological immutable record of operational updates, voice submissions, and shift resolutions.
        </p>
      </div>

      <div className="sw-card p-5 sm:p-6 space-y-6">
        {activities.length === 0 ? (
          <div className="p-8 text-center text-text-secondary text-sm">
            No activity logged yet.
          </div>
        ) : (
          <div className="relative border-l border-border ml-3 space-y-6">
            {activities.map((act) => (
              <div key={act.id} className="relative pl-6">
                {/* Timeline dot */}
                <div className="absolute -left-2.5 top-0.5 w-5 h-5 rounded-full bg-surface border border-border flex items-center justify-center shadow-xs">
                  {getActionIcon(act.action)}
                </div>

                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary font-mono">
                      {act.action.replace('_', ' ')}
                    </span>
                    <span className="text-xs text-border">•</span>
                    <span className="text-[13px] text-text-secondary">
                      {new Date(act.created_at).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </span>
                  </div>
                  <p className="text-sm sm:text-base text-text-primary font-medium leading-relaxed">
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
