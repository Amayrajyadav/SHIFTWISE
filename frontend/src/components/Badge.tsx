import React from 'react';
import type { Priority, Category, EntryStatus } from '../types';

interface BadgeProps {
  type: 'priority' | 'category' | 'status';
  value: Priority | Category | EntryStatus | string;
}

export const Badge: React.FC<BadgeProps> = ({ type, value }) => {
  if (type === 'priority') {
    switch (value) {
      case 'urgent':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse"></span>
            Urgent
          </span>
        );
      case 'high':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">
            High
          </span>
        );
      case 'medium':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20">
            Medium
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-zinc-800 text-zinc-400 border border-zinc-700/50">
            Low
          </span>
        );
    }
  }

  if (type === 'category') {
    const formatted = value.replace(/_/g, ' ');
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium capitalize bg-zinc-800/80 text-zinc-300 border border-zinc-700/40">
        {formatted}
      </span>
    );
  }

  // status
  if (value === 'resolved') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
        Resolved
      </span>
    );
  }
  if (value === 'in_progress') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-500/10 text-amber-300 border border-amber-500/20">
        In Progress
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-zinc-800 text-zinc-300 border border-zinc-700/50">
      <span className="w-1.5 h-1.5 rounded-full bg-zinc-400"></span>
      Open
    </span>
  );
};
