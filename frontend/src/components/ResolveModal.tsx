import React, { useState } from 'react';
import { X, CheckCircle2 } from 'lucide-react';
import type { OperationalEntry } from '../types';

interface ResolveModalProps {
  entry: OperationalEntry | null;
  onClose: () => void;
  onResolve: (id: number, notes: string, resolvedBy: string) => Promise<void>;
}

export const ResolveModal: React.FC<ResolveModalProps> = ({ entry, onClose, onResolve }) => {
  const [notes, setNotes] = useState('');
  const [resolvedBy, setResolvedBy] = useState('Shift In-charge');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!entry) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notes.trim()) {
      setError('Please provide resolution details for the record.');
      return;
    }
    try {
      setSubmitting(true);
      setError(null);
      await onResolve(entry.id, notes.trim(), resolvedBy.trim() || 'Shift In-charge');
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to resolve record');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-lg bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
          <div className="flex items-center gap-2 text-white font-semibold">
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            <h3>Resolve Operational Issue</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 p-3 rounded-xl bg-zinc-950/70 border border-zinc-800/80">
          <span className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider block">
            Target Record #{entry.id}
          </span>
          <p className="text-sm font-medium text-zinc-200 mt-1">{entry.title}</p>
          <p className="text-xs text-zinc-400 italic mt-1 bg-zinc-900/50 p-2 rounded border border-zinc-800/50">
            "{entry.transcript}"
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1">
              Resolution Action & Notes *
            </label>
            <textarea
              required
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Technician replaced gasket at 4 PM, freezer now maintaining -18C."
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1">
              Resolved By (Name / Role)
            </label>
            <input
              type="text"
              value={resolvedBy}
              onChange={(e) => setResolvedBy(e.target.value)}
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-amber-500 transition-all"
            />
          </div>

          {error && <p className="text-xs text-rose-400">{error}</p>}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-zinc-950 transition-colors disabled:opacity-50 shadow-md shadow-emerald-500/20"
            >
              {submitting ? 'Resolving...' : 'Confirm Resolution'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
