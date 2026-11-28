import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowRightLeft,
  CheckCircle2,
  Volume2,
  VolumeX,
  RotateCcw,
  Sparkles,
  MapPin,
  Package,
  Clock,
  User,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Flame,
  UtensilsCrossed,
  Truck,
  Layers,
  History,
  Store
} from 'lucide-react';
import type {
  ShiftHandover,
  ShiftHandoverSummary,
  OperationalEntry,
  ShiftBriefingResponse
} from '../../types';
import { Badge } from '../Badge';
import { api } from '../../services/api';
import { SpeechManager, isSpeechSynthesisSupported } from '../../services/speech';

interface ShiftHandoverViewProps {
  summary: ShiftHandoverSummary | null;
  handovers: ShiftHandover[];
  openEntries: OperationalEntry[];
  entries?: OperationalEntry[];
  onSubmitHandover: (data: {
    shift_type: string;
    shift_date: string;
    outgoing_lead: string;
    incoming_lead: string;
    summary: string;
    notes?: string;
  }) => Promise<void>;
  onOpenResolve?: (entry: OperationalEntry) => void;
}

type BriefingCategoryTab =
  | 'all'
  | 'orders'
  | 'equipment'
  | 'supplier'
  | 'foh'
  | 'carried'
  | 'resolved';

export const ShiftHandoverView: React.FC<ShiftHandoverViewProps> = ({
  summary,
  handovers,
  openEntries,
  entries = [],
  onSubmitHandover,
  onOpenResolve,
}) => {
  // Milestone 4: Intelligent Shift Briefing State
  const [incomingShift, setIncomingShift] = useState<string>('evening');
  const [briefing, setBriefing] = useState<ShiftBriefingResponse | null>(null);
  const [loadingBriefing, setLoadingBriefing] = useState(false);
  const [briefingError, setBriefingError] = useState<string | null>(null);
  const [activeCategoryTab, setActiveCategoryTab] = useState<BriefingCategoryTab>('all');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  // Form State for Handover Sign-off
  const [outgoingLead, setOutgoingLead] = useState('Rahul (Morning Shift Lead)');
  const [incomingLead, setIncomingLead] = useState('Sunil (Evening Shift Lead)');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const ttsSupported = isSpeechSynthesisSupported();

  // Load briefing on mount or shift selection
  const fetchBriefing = useCallback(async (shiftName: string) => {
    try {
      setLoadingBriefing(true);
      setBriefingError(null);
      SpeechManager.stopSpeaking();
      setIsSpeaking(false);

      const res = await api.getShiftBriefing({ incoming_shift: shiftName });
      setBriefing(res);
    } catch (err: unknown) {
      setBriefingError(err instanceof Error ? err.message : 'Failed to generate shift briefing.');
    } finally {
      setLoadingBriefing(false);
    }
  }, []);

  useEffect(() => {
    fetchBriefing(incomingShift);
  }, [fetchBriefing, incomingShift, openEntries.length]);

  // Voice playback actions
  const handleReadAloud = () => {
    if (!briefing || !briefing.spoken_summary) return;
    SpeechManager.stopSpeaking();
    SpeechManager.speak(briefing.spoken_summary, 'en-IN');
    setIsSpeaking(true);

    // Estimate speaking duration or fallback reset
    const wordCount = briefing.spoken_summary.split(' ').length;
    const approxDurationMs = Math.max(3000, (wordCount / 2.5) * 1000);
    setTimeout(() => {
      setIsSpeaking(false);
    }, approxDurationMs);
  };

  const handleStopSpeaking = () => {
    SpeechManager.stopSpeaking();
    setIsSpeaking(false);
  };

  const handleReplaySpeaking = () => {
    handleReadAloud();
  };

  // Reconcile briefing records with live database entries
  const reconcileRecord = (raw: OperationalEntry): OperationalEntry => {
    return entries.find((e) => e.id === raw.id) || raw;
  };

  // Category filter selection
  const getDisplayedItems = (): OperationalEntry[] => {
    if (!briefing) return [];
    const cat = briefing.categorized_items;

    switch (activeCategoryTab) {
      case 'orders':
        return cat.pending_orders.map(reconcileRecord);
      case 'equipment':
        return cat.kitchen_equipment.map(reconcileRecord);
      case 'supplier':
        return cat.supplier_delivery.map(reconcileRecord);
      case 'foh':
        return cat.customer_front_of_house.map(reconcileRecord);
      case 'carried':
        return cat.carried_forward.map(reconcileRecord);
      case 'resolved':
        return cat.recently_resolved.map(reconcileRecord);
      case 'all':
      default:
        return briefing.all_unresolved.map(reconcileRecord);
    }
  };

  const displayedItems = getDisplayedItems();

  // Handover form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setSuccessMsg(null);

      const handoverSummaryText = briefing?.spoken_summary || (
        openEntries.length === 0
          ? 'All operational areas clear. Zero pending maintenance, stockout or service alerts.'
          : `Attention needed on ${openEntries.length} pending items: ${openEntries.slice(0, 3).map(e => `[${e.category.toUpperCase()} - ${e.priority}] ${e.title}`).join('; ')}.`
      );

      await onSubmitHandover({
        shift_type: `${briefing?.previous_shift || 'previous'}_to_${incomingShift}`,
        shift_date: summary?.current_date || new Date().toISOString().split('T')[0],
        outgoing_lead: outgoingLead,
        incoming_lead: incomingLead,
        summary: handoverSummaryText,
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
    <div className="max-w-5xl mx-auto space-y-8 pb-16">
      {/* View Header */}
      <div>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[11px] font-semibold uppercase tracking-wider">
            Milestone 4
          </span>
          <span className="text-zinc-500 text-xs">•</span>
          <span className="text-zinc-400 text-xs">Operational Intelligence</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mt-1">
          Intelligent Shift Handover Cockpit
        </h2>
        <p className="text-xs sm:text-sm text-zinc-400 mt-1 max-w-3xl">
          Voice-accessible briefing for incoming shift supervisors. Automatically synthesizes unresolved items,
          equipment alerts, supplier shortages, and pending table orders without manual searching.
        </p>
      </div>

      {/* ========================================================================= */}
      {/* FEATURE 1 & 3: INTELLIGENT SHIFT HANDOVER BRIEFING CARD                   */}
      {/* ========================================================================= */}
      <div className="p-6 sm:p-8 rounded-3xl bg-zinc-900/90 border border-zinc-800 shadow-2xl space-y-6">
        {/* Top Control Bar: Incoming Shift Selector & Refresh */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-800/80">
          <div>
            <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider mb-2">
              Select Incoming Shift
            </label>
            <div className="inline-flex p-1 rounded-2xl bg-zinc-950 border border-zinc-800">
              {(['morning', 'afternoon', 'evening', 'night'] as const).map((shift) => (
                <button
                  key={shift}
                  onClick={() => setIncomingShift(shift)}
                  className={`px-3 sm:px-4 py-1.5 rounded-xl text-xs font-semibold capitalize transition-all cursor-pointer ${
                    incomingShift === shift
                      ? 'bg-amber-500 text-zinc-950 shadow-md font-bold'
                      : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
                  }`}
                >
                  {shift}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-end">
            <button
              onClick={() => fetchBriefing(incomingShift)}
              disabled={loadingBriefing}
              className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Sparkles className={`w-3.5 h-3.5 text-amber-400 ${loadingBriefing ? 'animate-spin' : ''}`} />
              <span>{loadingBriefing ? 'Synthesizing...' : 'Regenerate Briefing'}</span>
            </button>
          </div>
        </div>

        {/* Error / Clarification notice */}
        {briefingError && (
          <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{briefingError}</span>
          </div>
        )}

        {briefing?.clarification_needed && (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{briefing.clarification_prompt || 'Please select an explicit incoming shift.'}</span>
          </div>
        )}

        {/* Briefing Overview Metrics & Shift Path */}
        {briefing && !briefing.clarification_needed && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Metric 1: Total Unresolved */}
              <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider block">
                    Unresolved Records
                  </span>
                  <span className="text-2xl font-bold text-white mt-0.5 block">
                    {briefing.total_unresolved_count}
                  </span>
                </div>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                  briefing.total_unresolved_count > 0 ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' : 'bg-emerald-500/10 text-emerald-400'
                }`}>
                  <Layers className="w-4 h-4" />
                </div>
              </div>

              {/* Metric 2: High Priority Issues */}
              <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider block">
                    Urgent / High Priority
                  </span>
                  <span className="text-2xl font-bold text-rose-400 mt-0.5 block">
                    {briefing.high_priority_count}
                  </span>
                </div>
                <div className="w-9 h-9 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
                  <Flame className="w-4 h-4" />
                </div>
              </div>

              {/* Metric 3: Shift Sequence Handoff */}
              <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider block">
                    Handover Sequence
                  </span>
                  <div className="flex items-center gap-1.5 mt-1 text-xs font-semibold text-zinc-200 capitalize">
                    <span className="text-amber-400">{briefing.previous_shift}</span>
                    <span className="text-zinc-600">→</span>
                    <span className="text-emerald-400">{briefing.incoming_shift}</span>
                  </div>
                </div>
                <div className="w-9 h-9 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-400">
                  <ArrowRightLeft className="w-4 h-4" />
                </div>
              </div>
            </div>

            {/* FEATURE 4: VOICE ACCESSIBILITY & SPOKEN BRIEFING PLAYER */}
            <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-r from-zinc-950 via-zinc-950 to-zinc-900 border border-amber-500/20 shadow-inner space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-800/80">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                    <Volume2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-zinc-200 uppercase tracking-wider">
                      Voice-Accessible Briefing
                    </h4>
                    <p className="text-[11px] text-zinc-500">
                      Synthesized operational summary for hands-free floor preparation.
                    </p>
                  </div>
                </div>

                {/* Spoken Action Controls */}
                <div className="flex items-center gap-2 flex-wrap">
                  {ttsSupported ? (
                    <>
                      {!isSpeaking ? (
                        <button
                          onClick={handleReadAloud}
                          className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>Read Aloud</span>
                        </button>
                      ) : (
                        <button
                          onClick={handleStopSpeaking}
                          className="px-3.5 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold transition-all shadow-md flex items-center gap-1.5 cursor-pointer animate-pulse"
                        >
                          <VolumeX className="w-3.5 h-3.5" />
                          <span>Stop Speaking</span>
                        </button>
                      )}
                      <button
                        onClick={handleReplaySpeaking}
                        className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Replay</span>
                      </button>
                    </>
                  ) : (
                    <span className="text-[11px] text-zinc-500 italic">
                      Browser SpeechSynthesis unavailable (Text fallback active)
                    </span>
                  )}
                </div>
              </div>

              {/* Complete Written Transcript of the Spoken Briefing (Guaranteed Accessibility) */}
              <div className="p-3.5 rounded-xl bg-zinc-900/70 border border-zinc-800/80 text-xs sm:text-sm text-zinc-300 font-serif leading-relaxed italic">
                "{briefing.spoken_summary}"
              </div>
            </div>

            {/* CATEGORIZED OPERATIONAL ISSUE TABS */}
            <div className="space-y-4 pt-2">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none">
                <button
                  onClick={() => setActiveCategoryTab('all')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
                    activeCategoryTab === 'all'
                      ? 'bg-zinc-100 text-zinc-950 font-bold'
                      : 'bg-zinc-950 hover:bg-zinc-800 text-zinc-400 border border-zinc-800'
                  }`}
                >
                  <Layers className="w-3 h-3" />
                  <span>All Unresolved</span>
                  <span className="text-[10px] opacity-75 font-mono">({briefing.total_unresolved_count})</span>
                </button>

                <button
                  onClick={() => setActiveCategoryTab('orders')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
                    activeCategoryTab === 'orders'
                      ? 'bg-amber-400 text-zinc-950 font-bold'
                      : 'bg-zinc-950 hover:bg-zinc-800 text-zinc-400 border border-zinc-800'
                  }`}
                >
                  <UtensilsCrossed className="w-3 h-3" />
                  <span>Pending Orders</span>
                  <span className="text-[10px] opacity-75 font-mono">
                    ({briefing.categorized_items.pending_orders.length})
                  </span>
                </button>

                <button
                  onClick={() => setActiveCategoryTab('equipment')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
                    activeCategoryTab === 'equipment'
                      ? 'bg-amber-400 text-zinc-950 font-bold'
                      : 'bg-zinc-950 hover:bg-zinc-800 text-zinc-400 border border-zinc-800'
                  }`}
                >
                  <Flame className="w-3 h-3" />
                  <span>Kitchen & Equipment</span>
                  <span className="text-[10px] opacity-75 font-mono">
                    ({briefing.categorized_items.kitchen_equipment.length})
                  </span>
                </button>

                <button
                  onClick={() => setActiveCategoryTab('supplier')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
                    activeCategoryTab === 'supplier'
                      ? 'bg-amber-400 text-zinc-950 font-bold'
                      : 'bg-zinc-950 hover:bg-zinc-800 text-zinc-400 border border-zinc-800'
                  }`}
                >
                  <Truck className="w-3 h-3" />
                  <span>Supplier & Inventory</span>
                  <span className="text-[10px] opacity-75 font-mono">
                    ({briefing.categorized_items.supplier_delivery.length})
                  </span>
                </button>

                <button
                  onClick={() => setActiveCategoryTab('foh')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
                    activeCategoryTab === 'foh'
                      ? 'bg-amber-400 text-zinc-950 font-bold'
                      : 'bg-zinc-950 hover:bg-zinc-800 text-zinc-400 border border-zinc-800'
                  }`}
                >
                  <Store className="w-3 h-3" />
                  <span>Front of House</span>
                  <span className="text-[10px] opacity-75 font-mono">
                    ({briefing.categorized_items.customer_front_of_house.length})
                  </span>
                </button>

                <button
                  onClick={() => setActiveCategoryTab('carried')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
                    activeCategoryTab === 'carried'
                      ? 'bg-amber-400 text-zinc-950 font-bold'
                      : 'bg-zinc-950 hover:bg-zinc-800 text-zinc-400 border border-zinc-800'
                  }`}
                >
                  <ArrowRightLeft className="w-3 h-3" />
                  <span>Carried Forward</span>
                  <span className="text-[10px] opacity-75 font-mono">
                    ({briefing.categorized_items.carried_forward.length})
                  </span>
                </button>

                <button
                  onClick={() => setActiveCategoryTab('resolved')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
                    activeCategoryTab === 'resolved'
                      ? 'bg-emerald-400 text-zinc-950 font-bold'
                      : 'bg-zinc-950 hover:bg-zinc-800 text-zinc-400 border border-zinc-800'
                  }`}
                >
                  <History className="w-3 h-3" />
                  <span>Recently Resolved</span>
                  <span className="text-[10px] opacity-75 font-mono">
                    ({briefing.categorized_items.recently_resolved.length})
                  </span>
                </button>
              </div>

              {/* Categorized Issue Cards */}
              {displayedItems.length === 0 ? (
                <div className="p-6 rounded-2xl bg-zinc-950 border border-zinc-800 text-center space-y-2">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
                  <p className="text-xs text-zinc-300 font-medium">
                    No items in this category for the {incomingShift} shift.
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    Station operations are verified clear.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {displayedItems.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800/80 space-y-3 transition-colors hover:border-zinc-700"
                    >
                      {/* Top Row: Badges, Title, Quick Action */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge type="status" value={item.status} />
                          <Badge type="priority" value={item.priority} />
                          <Badge type="category" value={item.category} />
                          <span className="px-2 py-0.5 rounded-md bg-zinc-900 border border-zinc-800 text-zinc-400 text-[10px] font-mono capitalize">
                            Shift: {item.shift_type}
                          </span>
                          <span className="text-zinc-500 text-xs font-mono">#{item.id}</span>
                          <span className="font-semibold text-zinc-100 text-xs sm:text-sm">
                            {item.title}
                          </span>
                        </div>

                        {/* Quick-action to open resolution modal */}
                        {item.status !== 'resolved' && onOpenResolve && (
                          <button
                            onClick={() => onOpenResolve(item)}
                            className="px-3 py-1 rounded-lg bg-zinc-800 hover:bg-emerald-600 hover:text-white text-zinc-300 text-[11px] font-semibold transition-colors cursor-pointer self-start sm:self-auto shrink-0 flex items-center gap-1.5"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Resolve in Cockpit</span>
                          </button>
                        )}
                      </div>

                      {/* Preserved Verbatim Spoken Transcript */}
                      <div className="p-2.5 rounded-xl bg-zinc-900/60 border border-zinc-800/60 text-zinc-300 italic font-mono text-[11px]">
                        "{item.transcript}"
                      </div>

                      {/* Metadata Chips: Location, Item, Reason, Reporter, Created Timestamp */}
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-500 pt-0.5">
                        {item.location && (
                          <span className="flex items-center gap-1 text-zinc-400">
                            <MapPin className="w-3 h-3 text-amber-400" />
                            <span>{item.location}</span>
                          </span>
                        )}

                        {item.affected_item && (
                          <span className="flex items-center gap-1 text-zinc-400">
                            <Package className="w-3 h-3 text-blue-400" />
                            <span>{item.affected_item}</span>
                          </span>
                        )}

                        {item.reason && (
                          <span className="text-zinc-400">
                            Reason: <strong className="text-zinc-300">{item.reason}</strong>
                          </span>
                        )}

                        <span className="flex items-center gap-1 text-zinc-400">
                          <User className="w-3 h-3 text-zinc-500" />
                          <span>Logged by: {item.logged_by}</span>
                        </span>

                        <span className="flex items-center gap-1 text-zinc-500">
                          <Clock className="w-3 h-3 text-zinc-500" />
                          <span>
                            {new Date(item.created_at).toLocaleString([], {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                        </span>

                        {/* Expandable details button */}
                        <button
                          onClick={() => setExpandedId(expandedId === item.id ? null : item.id)}
                          className="ml-auto text-[11px] text-amber-400 hover:underline flex items-center gap-0.5 cursor-pointer"
                        >
                          <span>{expandedId === item.id ? 'Hide Audit Info' : 'Audit Details'}</span>
                          {expandedId === item.id ? (
                            <ChevronUp className="w-3 h-3" />
                          ) : (
                            <ChevronDown className="w-3 h-3" />
                          )}
                        </button>
                      </div>

                      {/* Expandable Audit Details */}
                      {expandedId === item.id && (
                        <div className="p-3 rounded-xl bg-zinc-900 border border-zinc-800/80 space-y-1.5 text-[11px] text-zinc-400 font-mono animate-in fade-in duration-150">
                          <div>Record ID: {item.id}</div>
                          <div>Original Shift: {item.shift_type}</div>
                          <div>Responsible Person: {item.responsible_person || 'Unassigned'}</div>
                          {item.quantity && <div>Affected Quantity: {item.quantity}</div>}
                          {item.status === 'resolved' && (
                            <div className="text-emerald-400 pt-1">
                              Resolved by: {item.resolved_by} • Notes: {item.resolution_notes}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Resolved Status Details */}
                      {item.status === 'resolved' && item.resolution_notes && (
                        <div className="p-2.5 rounded-xl bg-emerald-950/20 border border-emerald-500/20 text-emerald-400 text-xs">
                          <strong>Resolved by {item.resolved_by}:</strong> {item.resolution_notes}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* SECTION 2: OFFICIAL SHIFT HANDOVER SIGN-OFF FORM (PRESERVED)              */}
      {/* ========================================================================= */}
      <div className="p-6 sm:p-8 rounded-3xl bg-zinc-900/80 border border-zinc-800 shadow-xl space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <ArrowRightLeft className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">Sign Off & Complete Shift Handover</h3>
              <p className="text-xs text-zinc-400">
                Official handover log transferring accountability to incoming team lead.
              </p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-zinc-800 text-xs font-semibold text-amber-400 border border-zinc-700/60">
            {openEntries.length} Items Open
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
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
              Automated Handover Summary (From Verified Records)
            </label>
            <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-300 font-mono">
              {briefing?.spoken_summary || 'All operational areas clear. Zero pending maintenance, stockout or service alerts.'}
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
              placeholder="e.g. VIP booking at Table 4 at 8 PM, evening cash float verified."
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

      {/* ========================================================================= */}
      {/* SECTION 3: PAST SHIFT HANDOVERS AUDIT HISTORY (PRESERVED)                 */}
      {/* ========================================================================= */}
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
