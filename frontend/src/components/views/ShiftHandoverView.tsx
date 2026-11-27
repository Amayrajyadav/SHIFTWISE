import React, { useState } from 'react';
import { ArrowRightLeft, CheckCircle2 } from 'lucide-react';
import type { ShiftHandover, ShiftHandoverSummary, OperationalEntry } from '../../types';
import { Badge } from '../Badge';

interface ShiftHandoverViewProps {
  summary: ShiftHandoverSummary | null;
  handovers: ShiftHandover[];
  openEntries: OperationalEntry[];
  onSubmitHandover: (data: {
    shift_type: string;
    shift_date: string;
    outgoing_lead: string;
    incoming_lead: string;
    summary: string;
    notes?: string;
  }) => Promise<void>;
}

export const ShiftHandoverView: React.FC<ShiftHandoverViewProps> = ({
  summary,
  handovers,
  openEntries,
  onSubmitHandover,
}) => {
  const [outgoingLead, setOutgoingLead] = useState('Rahul (Morning Shift Lead)');
  const [incomingLead, setIncomingLead] = useState('Sunil (Evening Shift Lead)');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Auto-generate briefing summary from real open items
  const generatedBriefing = openEntries.length === 0
    ? 'All operational areas clear. Zero pending maintenance, stockout or service alerts.'
    : `Attention needed on ${openEntries.length} pending items: ${openEntries.slice(0, 3).map(e => `[${e.category.toUpperCase()} - ${e.priority}] ${e.title}`).join('; ')}${openEntries.length > 3 ? ` and ${openEntries.length - 3} other items.` : '.'}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setSuccessMsg(null);
      await onSubmitHandover({
        shift_type: summary?.active_shift || 'Shift Handover',
        shift_date: summary?.current_date || new Date().toISOString().split('T')[0],
        outgoing_lead: outgoingLead,
        incoming_lead: incomingLead,
        summary: generatedBriefing,
        notes: notes.trim() || undefined,
      });
      setSuccessMsg('Shift handover successfully recorded and logged in operational memory.');
      setNotes('');
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Handover failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-white">
          Shift Handover Cockpit
        </h2>
        <p className="text-xs text-zinc-400 mt-1">
          Bridge operational knowledge between outgoing and incoming restaurant teams with verified records.
        </p>
      </div>

      {/* Handover Briefing Generator Card */}
      <div className="p-6 sm:p-8 rounded-3xl bg-zinc-900/80 border border-zinc-800 shadow-xl space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <ArrowRightLeft className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">Execute Shift Handover</h3>
              <p className="text-xs text-zinc-400">
                Active Cycle: {summary?.active_shift || 'Shift Transition'} • {summary?.current_date || 'Today'}
              </p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-zinc-800 text-xs font-semibold text-amber-400 border border-zinc-700/60">
            {openEntries.length} Items Pending
          </span>
        </div>

        {/* Current Pending Items to Review */}
        <div className="space-y-3">
          <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Pending Operational Records Handed to Incoming Shift
          </label>
          {openEntries.length === 0 ? (
            <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800/80 text-xs text-emerald-400 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>Clean handover: No open issues pending for incoming team.</span>
            </div>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {openEntries.map((e) => (
                <div
                  key={e.id}
                  className="p-3 rounded-xl bg-zinc-950 border border-zinc-800/80 flex items-center justify-between text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <Badge type="priority" value={e.priority} />
                      <span className="font-medium text-zinc-200">{e.title}</span>
                    </div>
                    <p className="text-[11px] text-zinc-500 italic">"{e.transcript}"</p>
                  </div>
                  <span className="text-[10px] text-zinc-500 shrink-0 capitalize">{e.category}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">
                Outgoing Lead *
              </label>
              <input
                type="text"
                required
                value={outgoingLead}
                onChange={(e) => setOutgoingLead(e.target.value)}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">
                Incoming Lead *
              </label>
              <input
                type="text"
                required
                value={incomingLead}
                onChange={(e) => setIncomingLead(e.target.value)}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1">
              Automated Handover Summary (From Real Records)
            </label>
            <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-300 font-mono">
              {generatedBriefing}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1">
              Additional Verbal Handoff Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. VIP party booking at 8 PM table 4, cash float tallied Rs. 8,500."
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-amber-500"
            />
          </div>

          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-400 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-xs uppercase tracking-wider transition-colors disabled:opacity-50 cursor-pointer shadow-lg shadow-amber-500/20"
          >
            {submitting ? 'Recording Handover...' : 'Sign Off & Complete Shift Handover'}
          </button>
        </form>
      </div>

      {/* Completed Handovers History */}
      <div className="space-y-4">
        <h3 className="text-base font-semibold text-white">Past Shift Handovers</h3>
        {handovers.length === 0 ? (
          <p className="text-xs text-zinc-500 italic">No past handovers recorded yet.</p>
        ) : (
          <div className="space-y-3">
            {handovers.map((h) => (
              <div
                key={h.id}
                className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-medium text-zinc-200">
                    <span className="text-amber-400">{h.outgoing_lead}</span>
                    <span className="text-zinc-500">→</span>
                    <span className="text-emerald-400">{h.incoming_lead}</span>
                  </div>
                  <span className="text-[11px] text-zinc-500">
                    {new Date(h.created_at).toLocaleString([], {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </span>
                </div>
                <p className="text-zinc-300 font-medium">{h.summary}</p>
                {h.notes && (
                  <p className="text-zinc-400 italic bg-zinc-950/60 p-2 rounded-lg border border-zinc-800/60">
                    Notes: {h.notes}
                  </p>
                )}
                <div className="text-[11px] text-zinc-500 pt-1">
                  Shift: {h.shift_type} • Date: {h.shift_date} • Transferred issues: {h.open_items_count}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
