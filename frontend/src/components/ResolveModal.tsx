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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="resolve-modal-title"
    >
      <div className="w-full max-w-lg bg-surface border border-border rounded-[12px] p-5 sm:p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 border-b border-border">
          <div className="flex items-center gap-2.5 text-text-primary">
            <CheckCircle2 className="w-5 h-5 text-success shrink-0" />
            <h3 id="resolve-modal-title" className="text-lg font-semibold">
              Resolve Operational Issue
            </h3>
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[8px] text-text-secondary hover:text-text-primary hover:bg-gray-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 p-3.5 rounded-[8px] bg-background border border-border">
          <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider block">
            Target Record #{entry.id}
          </span>
          <p className="text-[15px] font-semibold text-text-primary mt-1">{entry.title}</p>
          <p className="text-[13px] text-text-secondary italic mt-2 bg-surface p-2.5 rounded-[6px] border border-border">
            "{entry.transcript}"
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-[13px] font-semibold text-text-primary mb-1.5">
              Resolution Action & Notes *
            </label>
            <textarea
              required
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Technician replaced gasket at 4 PM, freezer now maintaining -18C."
              className="sw-input min-h-[88px]"
            />
          </div>

          <div>
            <label className="block text-[13px] font-semibold text-text-primary mb-1.5">
              Resolved By (Name / Role)
            </label>
            <input
              type="text"
              value={resolvedBy}
              onChange={(e) => setResolvedBy(e.target.value)}
              className="sw-input"
            />
          </div>

          {error && (
            <p className="text-[13px] font-medium text-error bg-red-50 border border-red-200 rounded-[8px] px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3 pt-4 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="sw-btn-outline w-full sm:w-auto"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="sw-btn-primary w-full sm:w-auto"
            >
              {submitting ? 'Resolving...' : 'Confirm Resolution'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
