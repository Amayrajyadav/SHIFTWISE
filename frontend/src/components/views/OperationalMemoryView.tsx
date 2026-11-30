import React, { useState, useMemo } from 'react';
import { Search, Filter, MessageSquare, RefreshCw, MapPin, Package, UserCheck } from 'lucide-react';
import type { OperationalEntry, Category, Priority, EntryStatus } from '../../types';
import { Badge } from '../Badge';

interface OperationalMemoryViewProps {
  entries: OperationalEntry[];
  onOpenResolve: (entry: OperationalEntry) => void;
  onRefresh: () => void;
}

export const OperationalMemoryView: React.FC<OperationalMemoryViewProps> = ({
  entries,
  onOpenResolve,
  onRefresh,
}) => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedPriority, setSelectedPriority] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  const categories: { label: string; value: Category | 'all' }[] = [
    { label: 'All Categories', value: 'all' },
    { label: 'Kitchen', value: 'kitchen' },
    { label: 'Inventory', value: 'inventory' },
    { label: 'Maintenance', value: 'maintenance' },
    { label: 'Front of House', value: 'front_of_house' },
    { label: 'Staff', value: 'staff' },
    { label: 'General', value: 'general' },
  ];

  const priorities: { label: string; value: Priority | 'all' }[] = [
    { label: 'All Priorities', value: 'all' },
    { label: 'Urgent', value: 'urgent' },
    { label: 'High', value: 'high' },
    { label: 'Medium', value: 'medium' },
    { label: 'Low', value: 'low' },
  ];

  const statuses: { label: string; value: EntryStatus | 'all' }[] = [
    { label: 'All Statuses', value: 'all' },
    { label: 'Open', value: 'open' },
    { label: 'Resolved', value: 'resolved' },
  ];

  // Filtering
  const filteredEntries = useMemo(() => {
    return entries.filter((e) => {
      if (selectedCategory !== 'all' && e.category !== selectedCategory) return false;
      if (selectedPriority !== 'all' && e.priority !== selectedPriority) return false;
      if (selectedStatus !== 'all' && e.status !== selectedStatus) return false;
      if (search.trim()) {
        const query = search.toLowerCase();
        const matchesTitle = e.title.toLowerCase().includes(query);
        const matchesTranscript = e.transcript.toLowerCase().includes(query);
        const matchesReporter = e.logged_by.toLowerCase().includes(query);
        const matchesLocation = e.location?.toLowerCase().includes(query) ?? false;
        const matchesItem = e.affected_item?.toLowerCase().includes(query) ?? false;
        const matchesResolver = e.resolved_by?.toLowerCase().includes(query) ?? false;
        if (!matchesTitle && !matchesTranscript && !matchesReporter && !matchesLocation && !matchesItem && !matchesResolver) return false;
      }
      return true;
    });
  }, [entries, selectedCategory, selectedPriority, selectedStatus, search]);

  return (
    <div className="space-y-6 pb-12">
      {/* Header & Description */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-[30px] font-semibold tracking-tight text-text-primary">
            Operational Memory Bank
          </h2>
          <p className="text-sm text-text-secondary mt-1">
            Complete record of spoken shift notes, equipment statuses, and resolution logs.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={onRefresh}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[8px] bg-surface border border-border text-text-secondary hover:text-text-primary hover:bg-gray-50 transition-colors cursor-pointer"
            title="Refresh memory bank"
            aria-label="Refresh memory bank"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <div className="text-[13px] text-text-secondary bg-surface px-3 py-2.5 rounded-[8px] border border-border">
            Showing <span className="font-semibold text-text-primary">{filteredEntries.length}</span> of {entries.length} items
          </div>
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="sw-card p-4 space-y-3">
        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes, spoken transcripts, tables, items, reporter names..."
            className="sw-input !pl-10"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1 text-[13px]">
          <span className="text-text-secondary font-medium mr-1 flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5" /> Filters:
          </span>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="sw-select"
            aria-label="Filter by category"
          >
            {categories.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>

          <select
            value={selectedPriority}
            onChange={(e) => setSelectedPriority(e.target.value)}
            className="sw-select"
            aria-label="Filter by priority"
          >
            {priorities.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="sw-select"
            aria-label="Filter by status"
          >
            {statuses.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>

          {(selectedCategory !== 'all' || selectedPriority !== 'all' || selectedStatus !== 'all' || search) && (
            <button
              onClick={() => {
                setSelectedCategory('all');
                setSelectedPriority('all');
                setSelectedStatus('all');
                setSearch('');
              }}
              className="min-h-[44px] px-3 text-[13px] font-semibold text-primary hover:text-primary-hover hover:underline cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Entries List */}
      {filteredEntries.length === 0 ? (
        <div className="sw-card p-10 text-center">
          <p className="text-base font-semibold text-text-primary">No matching operational records found</p>
          <p className="text-sm text-text-secondary mt-1">Try adjusting your filters or search keywords.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredEntries.map((entry) => {
            const isResolved = entry.status === 'resolved';

            return (
              <div
                key={entry.id}
                className={`rounded-[12px] border p-5 transition-colors ${
                  isResolved
                    ? 'bg-gray-50 border-border text-text-secondary'
                    : 'bg-surface border-border shadow-xs hover:border-gray-300 border-l-4 border-l-primary'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-3 flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge type="status" value={entry.status} />
                      <Badge type="priority" value={entry.priority} />
                      <Badge type="category" value={entry.category} />
                      <span className="text-xs text-text-secondary font-mono">#{entry.id}</span>
                    </div>

                    <h3 className={`text-lg font-semibold ${isResolved ? 'text-text-secondary' : 'text-text-primary'}`}>
                      {entry.title}
                    </h3>

                    {/* Preserved Original Transcript Block (Principle 4) */}
                    <div className="p-3.5 rounded-[8px] bg-background border border-border">
                      <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary mb-1">
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Preserved Original Transcript</span>
                      </div>
                      <p className="text-[13px] sm:text-sm text-text-primary italic font-mono leading-relaxed">
                        "{entry.transcript}"
                      </p>
                    </div>

                    {/* Structured Extraction Metadata Chips */}
                    {(entry.location || entry.affected_item || entry.quantity || entry.responsible_person || entry.reason) && (
                      <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[13px]">
                        {entry.location && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-background border border-border text-text-primary">
                            <MapPin className="w-3.5 h-3.5 text-primary" />
                            <span>{entry.location}</span>
                          </span>
                        )}
                        {entry.affected_item && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-background border border-border text-text-primary">
                            <Package className="w-3.5 h-3.5 text-secondary" />
                            <span>{entry.affected_item}</span>
                          </span>
                        )}
                        {entry.quantity && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-background border border-border text-text-primary">
                            <span className="text-text-secondary">Qty:</span>
                            <span className="font-medium">{entry.quantity}</span>
                          </span>
                        )}
                        {entry.responsible_person && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-background border border-border text-text-primary">
                            <UserCheck className="w-3.5 h-3.5 text-success" />
                            <span>{entry.responsible_person}</span>
                          </span>
                        )}
                      </div>
                    )}

                    {/* Resolution details if resolved */}
                    {isResolved && entry.resolution_notes && (
                      <div className="p-3.5 rounded-[8px] bg-green-50 border border-green-200 text-[13px]">
                        <span className="font-semibold text-success block mb-0.5">
                          Resolved by {entry.resolved_by || 'Staff'} on{' '}
                          {entry.resolved_at ? new Date(entry.resolved_at).toLocaleString() : 'Recent'}:
                        </span>
                        <p className="text-text-primary">{entry.resolution_notes}</p>
                      </div>
                    )}

                    {/* Metadata Footer */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-text-secondary pt-0.5">
                      <span>
                        Logged by: <span className="font-medium text-text-primary">{entry.logged_by}</span>
                      </span>
                      <span>•</span>
                      <span>
                        Shift: <span className="font-medium text-text-primary">{entry.shift_type}</span>
                      </span>
                      <span>•</span>
                      <span>
                        Created:{' '}
                        {new Date(entry.created_at).toLocaleString([], {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  </div>

                  {!isResolved && (
                    <button
                      onClick={() => onOpenResolve(entry)}
                      className="sw-btn-outline self-start sm:self-center shrink-0 hover:!border-success hover:!text-success"
                    >
                      Resolve Issue
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
