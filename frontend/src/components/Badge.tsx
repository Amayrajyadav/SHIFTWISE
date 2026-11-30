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
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[6px] text-xs font-semibold bg-red-50 text-error border border-red-200">
            <span className="w-1.5 h-1.5 rounded-full bg-error"></span>
            Urgent
          </span>
        );
      case 'high':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-[6px] text-xs font-semibold bg-warning text-text-primary">
            High
          </span>
        );
      case 'medium':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-[6px] text-xs font-medium bg-teal-50 text-primary border border-teal-200">
            Medium
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-[6px] text-xs font-medium bg-gray-100 text-text-secondary border border-border">
            Low
          </span>
        );
    }
  }

  if (type === 'category') {
    const formatted = value.replace(/_/g, ' ');
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-[6px] text-xs font-medium capitalize bg-gray-100 text-secondary border border-border">
        {formatted}
      </span>
    );
  }

  // status
  if (value === 'resolved') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[6px] text-xs font-semibold bg-green-50 text-success border border-green-200">
        <span className="w-1.5 h-1.5 rounded-full bg-success"></span>
        Resolved
      </span>
    );
  }
  if (value === 'in_progress') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[6px] text-xs font-semibold bg-amber-100 text-text-primary border border-amber-300">
        <span className="w-1.5 h-1.5 rounded-full bg-warning"></span>
        In Progress
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[6px] text-xs font-semibold bg-gray-100 text-text-primary border border-border">
      <span className="w-1.5 h-1.5 rounded-full bg-secondary"></span>
      Open
    </span>
  );
};
