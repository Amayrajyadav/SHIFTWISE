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
          <h2 className="text-2xl font-bold tracking-tight text-white">
            Operational Memory Bank
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            Complete record of spoken shift notes, equipment statuses, and resolution logs.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={onRefresh}
            className="p-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
            title="Refresh memory bank"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <div className="text-xs text-zinc-400 bg-zinc-900 px-3 py-1.5 rounded-xl border border-zinc-800">
            Showing <span className="font-semibold text-white">{filteredEntries.length}</span> of {entries.length} items
          </div>
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800 space-y-3">
        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes, spoken transcripts, tables, items, reporter names..."
            className="w-full pl-10 pr-4 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-amber-500 transition-all"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
          <span className="text-zinc-500 font-medium mr-1 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> Filters:
          </span>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-300 text-xs focus:outline-none focus:border-amber-500 cursor-pointer"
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
            className="px-3 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-300 text-xs focus:outline-none focus:border-amber-500 cursor-pointer"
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
            className="px-3 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-300 text-xs focus:outline-none focus:border-amber-500 cursor-pointer"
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
              className="text-xs text-amber-400 hover:underline px-2 py-1"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Entries List */}
      {filteredEntries.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-zinc-900/30 border border-zinc-800/60">
          <p className="text-sm font-semibold text-zinc-300">No matching operational records found</p>
          <p className="text-xs text-zinc-500 mt-1">Try adjusting your filters or search keywords.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredEntries.map((entry) => {
            const isResolved = entry.status === 'resolved';

            return (
              <div
                key={entry.id}
                className={`p-5 rounded-2xl border transition-all ${
                  isResolved
                    ? 'bg-zinc-950/40 border-zinc-800/50 opacity-80'
                    : 'bg-zinc-900/80 hover:bg-zinc-900 border-zinc-800 shadow-sm'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-2.5 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge type="status" value={entry.status} />
                      <Badge type="priority" value={entry.priority} />
                      <Badge type="category" value={entry.category} />
                      <span className="text-[11px] text-zinc-500 font-mono">#{entry.id}</span>
                    </div>

                    <h3 className="text-base font-semibold text-white">{entry.title}</h3>

                    {/* Preserved Original Transcript Block (Principle 4) */}
                    <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800/80">
                      <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-amber-400/90 mb-1">
                        <MessageSquare className="w-3 h-3" />
                        <span>Preserved Original Transcript</span>
                      </div>
                      <p className="text-xs text-zinc-300 italic font-mono leading-relaxed">
                        "{entry.transcript}"
                      </p>
                    </div>

                    {/* Structured Extraction Metadata Chips */}
                    {(entry.location || entry.affected_item || entry.quantity || entry.responsible_person || entry.reason) && (
                      <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                        {entry.location && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-300">
                            <MapPin className="w-3 h-3 text-amber-400" />
                            <span>{entry.location}</span>
                          </span>
                        )}
                        {entry.affected_item && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-300">
                            <Package className="w-3 h-3 text-blue-400" />
                            <span>{entry.affected_item}</span>
                          </span>
                        )}
                        {entry.quantity && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-300">
                            <span className="text-zinc-500">Qty:</span>
                            <span>{entry.quantity}</span>
                          </span>
                        )}
                        {entry.responsible_person && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-300">
                            <UserCheck className="w-3 h-3 text-emerald-400" />
                            <span>{entry.responsible_person}</span>
                          </span>
                        )}
                      </div>
                    )}

                    {/* Resolution details if resolved */}
                    {isResolved && entry.resolution_notes && (
                      <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-500/20 text-xs">
                        <span className="font-semibold text-emerald-400 block mb-0.5">
                          Resolved by {entry.resolved_by || 'Staff'} on{' '}
                          {entry.resolved_at ? new Date(entry.resolved_at).toLocaleString() : 'Recent'}:
                        </span>
                        <p className="text-zinc-300">{entry.resolution_notes}</p>
                      </div>
                    )}

                    {/* Metadata Footer */}
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-500 pt-1">
                      <span>Logged by: <span className="text-zinc-400">{entry.logged_by}</span></span>
                      <span>•</span>
                      <span>Shift: <span className="text-zinc-400">{entry.shift_type}</span></span>
                      <span>•</span>
                      <span>
                        Created: {new Date(entry.created_at).toLocaleString([], {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>
                  </div>

                  {!isResolved && (
                    <button
                      onClick={() => onOpenResolve(entry)}
                      className="self-start sm:self-center px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-800 hover:bg-emerald-600 hover:text-white text-zinc-200 border border-zinc-700/80 transition-all cursor-pointer whitespace-nowrap shadow-sm"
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
