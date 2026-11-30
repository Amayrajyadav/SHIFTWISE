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
  const [submitError, setSubmitError] = useState<string | null>(null);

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
      setSubmitError(null);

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
      setSubmitError(err instanceof Error ? err.message : 'Handover submission failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-16">
      {/* View Header */}
      <div>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-[6px] bg-teal-50 border border-teal-200 text-primary text-xs font-semibold uppercase tracking-wider">
            Shift Intelligence
          </span>
          <span className="text-border text-xs">•</span>
          <span className="text-text-secondary text-[13px]">Automated Briefing</span>
        </div>
        <h2 className="text-2xl sm:text-[30px] font-semibold tracking-tight text-text-primary mt-1.5">
          Intelligent Shift Handover Cockpit
        </h2>
        <p className="text-sm text-text-secondary mt-1 max-w-3xl">
          Voice-accessible briefing for incoming shift supervisors. Automatically synthesizes unresolved items,
          equipment alerts, supplier shortages, and pending table orders without manual searching.
        </p>
      </div>

      {/* ========================================================================= */}
      {/* INTELLIGENT SHIFT HANDOVER BRIEFING CARD                                  */}
      {/* ========================================================================= */}
      <div className="sw-card p-5 sm:p-8 space-y-6">
        {/* Top Control Bar: Incoming Shift Selector & Refresh */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border">
          <div>
            <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
              Select Incoming Shift
            </label>
            <div className="inline-flex flex-wrap p-1 rounded-[8px] bg-background border border-border gap-1">
              {(['morning', 'afternoon', 'evening', 'night'] as const).map((shift) => (
                <button
                  key={shift}
                  onClick={() => setIncomingShift(shift)}
                  className={`min-h-[44px] px-3.5 sm:px-4 py-2 rounded-[6px] text-[13px] sm:text-sm font-semibold capitalize transition-colors cursor-pointer ${
                    incomingShift === shift
                      ? 'bg-primary text-white shadow-xs'
                      : 'text-text-secondary hover:text-text-primary hover:bg-gray-100'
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
              className="sw-btn-outline"
            >
              <Sparkles className={`w-4 h-4 text-primary ${loadingBriefing ? 'animate-spin' : ''}`} />
              <span>{loadingBriefing ? 'Synthesizing...' : 'Regenerate Briefing'}</span>
            </button>
          </div>
        </div>

        {/* Error / Clarification notice */}
        {briefingError && (
          <div className="p-4 rounded-[8px] bg-red-50 border border-red-200 text-[13px] text-error flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-error shrink-0" />
            <span>{briefingError}</span>
          </div>
        )}

        {briefing?.clarification_needed && (
          <div className="p-4 rounded-[8px] bg-amber-50 border border-amber-300 text-[13px] text-text-primary flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-warning shrink-0" />
            <span>{briefing.clarification_prompt || 'Please select an explicit incoming shift.'}</span>
          </div>
        )}

        {/* Briefing Overview Metrics & Shift Path */}
        {briefing && !briefing.clarification_needed && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Metric 1: Total Unresolved */}
              <div className="p-4 rounded-[8px] bg-background border border-border flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider block">
                    Unresolved Records
                  </span>
                  <span className="text-2xl font-semibold text-text-primary mt-0.5 block">
                    {briefing.total_unresolved_count}
                  </span>
                </div>
                <div
                  className={`w-10 h-10 rounded-[8px] flex items-center justify-center border ${
                    briefing.total_unresolved_count > 0
                      ? 'bg-amber-50 text-text-primary border-amber-200'
                      : 'bg-green-50 text-success border-green-200'
                  }`}
                >
                  <Layers className="w-5 h-5" />
                </div>
              </div>

              {/* Metric 2: High Priority Issues */}
              <div className="p-4 rounded-[8px] bg-background border border-border flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider block">
                    Urgent / High Priority
                  </span>
                  <span className="text-2xl font-semibold text-error mt-0.5 block">
                    {briefing.high_priority_count}
                  </span>
                </div>
                <div className="w-10 h-10 rounded-[8px] bg-red-50 border border-red-200 flex items-center justify-center text-error">
                  <Flame className="w-5 h-5" />
                </div>
              </div>

              {/* Metric 3: Shift Sequence Handoff */}
              <div className="p-4 rounded-[8px] bg-background border border-border flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider block">
                    Handover Sequence
                  </span>
                  <div className="flex items-center gap-1.5 mt-1 text-sm font-semibold text-text-primary capitalize">
                    <span className="text-text-secondary">{briefing.previous_shift}</span>
                    <span className="text-border">→</span>
                    <span className="text-primary">{briefing.incoming_shift}</span>
                  </div>
                </div>
                <div className="w-10 h-10 rounded-[8px] bg-surface border border-border flex items-center justify-center text-text-secondary">
                  <ArrowRightLeft className="w-5 h-5" />
                </div>
              </div>
            </div>

            {/* VOICE ACCESSIBILITY & SPOKEN BRIEFING PLAYER */}
            <div className="p-5 sm:p-6 rounded-[12px] bg-teal-50/50 border border-teal-200 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-teal-200/70">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-[8px] bg-primary text-white flex items-center justify-center shrink-0">
                    <Volume2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-text-primary uppercase tracking-wider">
                      Voice-Accessible Briefing
                    </h4>
                    <p className="text-[13px] text-text-secondary">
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
                          className="sw-btn-primary !px-3.5"
                        >
                          <Volume2 className="w-4 h-4" />
                          <span>Read Aloud</span>
                        </button>
                      ) : (
                        <button
                          onClick={handleStopSpeaking}
                          className="sw-btn-destructive !px-3.5 animate-pulse"
                        >
                          <VolumeX className="w-4 h-4" />
                          <span>Stop Speaking</span>
                        </button>
                      )}
                      <button
                        onClick={handleReplaySpeaking}
                        className="sw-btn-outline !px-3.5"
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span>Replay</span>
                      </button>
                    </>
                  ) : (
                    <span className="text-[13px] text-text-secondary italic">
                      Browser SpeechSynthesis unavailable (Text fallback active)
                    </span>
                  )}
                </div>
              </div>

              {/* Complete Written Transcript of the Spoken Briefing */}
              <div className="p-4 rounded-[8px] bg-surface border border-border text-sm text-text-primary leading-relaxed">
                "{briefing.spoken_summary}"
              </div>
            </div>

            {/* CATEGORIZED OPERATIONAL ISSUE TABS */}
            <div className="space-y-4 pt-2">
              <div className="flex flex-wrap items-center gap-2 pb-1">
                <button
                  onClick={() => setActiveCategoryTab('all')}
                  className={`min-h-[44px] px-3.5 py-2 rounded-[8px] text-[13px] font-semibold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 ${
                    activeCategoryTab === 'all'
                      ? 'bg-primary text-white'
                      : 'bg-background hover:bg-gray-100 text-text-secondary border border-border'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>All Unresolved</span>
                  <span className="text-xs opacity-80 font-mono">({briefing.total_unresolved_count})</span>
                </button>

                <button
                  onClick={() => setActiveCategoryTab('orders')}
                  className={`min-h-[44px] px-3.5 py-2 rounded-[8px] text-[13px] font-semibold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 ${
                    activeCategoryTab === 'orders'
                      ? 'bg-primary text-white'
                      : 'bg-background hover:bg-gray-100 text-text-secondary border border-border'
                  }`}
                >
                  <UtensilsCrossed className="w-3.5 h-3.5" />
                  <span>Pending Orders</span>
                  <span className="text-xs opacity-80 font-mono">
                    ({briefing.categorized_items.pending_orders.length})
                  </span>
                </button>

                <button
                  onClick={() => setActiveCategoryTab('equipment')}
                  className={`min-h-[44px] px-3.5 py-2 rounded-[8px] text-[13px] font-semibold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 ${
                    activeCategoryTab === 'equipment'
                      ? 'bg-primary text-white'
                      : 'bg-background hover:bg-gray-100 text-text-secondary border border-border'
                  }`}
                >
                  <Flame className="w-3.5 h-3.5" />
                  <span>Kitchen & Equipment</span>
                  <span className="text-xs opacity-80 font-mono">
                    ({briefing.categorized_items.kitchen_equipment.length})
                  </span>
                </button>

                <button
                  onClick={() => setActiveCategoryTab('supplier')}
                  className={`min-h-[44px] px-3.5 py-2 rounded-[8px] text-[13px] font-semibold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 ${
                    activeCategoryTab === 'supplier'
                      ? 'bg-primary text-white'
                      : 'bg-background hover:bg-gray-100 text-text-secondary border border-border'
                  }`}
                >
                  <Truck className="w-3.5 h-3.5" />
                  <span>Supplier & Inventory</span>
                  <span className="text-xs opacity-80 font-mono">
                    ({briefing.categorized_items.supplier_delivery.length})
                  </span>
                </button>

                <button
                  onClick={() => setActiveCategoryTab('foh')}
                  className={`min-h-[44px] px-3.5 py-2 rounded-[8px] text-[13px] font-semibold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 ${
                    activeCategoryTab === 'foh'
                      ? 'bg-primary text-white'
                      : 'bg-background hover:bg-gray-100 text-text-secondary border border-border'
                  }`}
                >
                  <Store className="w-3.5 h-3.5" />
                  <span>Front of House</span>
                  <span className="text-xs opacity-80 font-mono">
                    ({briefing.categorized_items.customer_front_of_house.length})
                  </span>
                </button>

                <button
                  onClick={() => setActiveCategoryTab('carried')}
                  className={`min-h-[44px] px-3.5 py-2 rounded-[8px] text-[13px] font-semibold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 ${
                    activeCategoryTab === 'carried'
                      ? 'bg-primary text-white'
                      : 'bg-background hover:bg-gray-100 text-text-secondary border border-border'
                  }`}
                >
                  <ArrowRightLeft className="w-3.5 h-3.5" />
                  <span>Carried Forward</span>
                  <span className="text-xs opacity-80 font-mono">
                    ({briefing.categorized_items.carried_forward.length})
                  </span>
                </button>

                <button
                  onClick={() => setActiveCategoryTab('resolved')}
                  className={`min-h-[44px] px-3.5 py-2 rounded-[8px] text-[13px] font-semibold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 ${
                    activeCategoryTab === 'resolved'
                      ? 'bg-success text-white'
                      : 'bg-background hover:bg-gray-100 text-text-secondary border border-border'
                  }`}
                >
                  <History className="w-3.5 h-3.5" />
                  <span>Recently Resolved</span>
                  <span className="text-xs opacity-80 font-mono">
                    ({briefing.categorized_items.recently_resolved.length})
                  </span>
                </button>
              </div>

              {/* Categorized Issue Cards */}
              {displayedItems.length === 0 ? (
                <div className="p-8 rounded-[12px] bg-background border border-border text-center space-y-2">
                  <CheckCircle2 className="w-8 h-8 text-success mx-auto" />
                  <p className="text-sm text-text-primary font-semibold">
                    No items in this category for the {incomingShift} shift.
                  </p>
                  <p className="text-[13px] text-text-secondary">
                    Station operations are verified clear.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {displayedItems.map((item) => {
                    const isUrgentOrHigh = item.priority === 'urgent' || item.priority === 'high';
                    const isResolved = item.status === 'resolved';

                    return (
                      <div
                        key={item.id}
                        className={`p-4 sm:p-5 rounded-[12px] border space-y-3 transition-colors ${
                          isResolved
                            ? 'bg-gray-50 border-border'
                            : isUrgentOrHigh
                            ? 'bg-surface border-border border-l-4 border-l-error shadow-xs'
                            : 'bg-surface border-border border-l-4 border-l-primary shadow-xs'
                        }`}
                      >
                        {/* Top Row: Badges, Title, Quick Action */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge type="status" value={item.status} />
                            <Badge type="priority" value={item.priority} />
                            <Badge type="category" value={item.category} />
                            <span className="px-2 py-0.5 rounded-[6px] bg-background border border-border text-text-secondary text-xs font-mono capitalize">
                              Shift: {item.shift_type}
                            </span>
                            <span className="text-text-secondary text-xs font-mono">#{item.id}</span>
                          </div>

                          {/* Quick-action to open resolution modal */}
                          {!isResolved && onOpenResolve && (
                            <button
                              onClick={() => onOpenResolve(item)}
                              className="sw-btn-outline !min-h-[44px] !px-3.5 !text-[13px] self-start sm:self-auto shrink-0 hover:!border-success hover:!text-success"
                            >
                              <CheckCircle2 className="w-4 h-4 text-success" />
                              <span>Resolve in Cockpit</span>
                            </button>
                          )}
                        </div>

                        <h4 className="font-semibold text-text-primary text-base">
                          {item.title}
                        </h4>

                        {/* Preserved Verbatim Spoken Transcript */}
                        <div className="p-3 rounded-[8px] bg-background border border-border text-text-primary italic font-mono text-[13px] leading-relaxed">
                          "{item.transcript}"
                        </div>

                        {/* Metadata Chips */}
                        <div className="flex flex-wrap items-center gap-3 text-[13px] text-text-secondary pt-0.5">
                          {item.location && (
                            <span className="flex items-center gap-1 text-text-primary">
                              <MapPin className="w-3.5 h-3.5 text-primary" />
                              <span>{item.location}</span>
                            </span>
                          )}

                          {item.affected_item && (
                            <span className="flex items-center gap-1 text-text-primary">
                              <Package className="w-3.5 h-3.5 text-secondary" />
                              <span>{item.affected_item}</span>
                            </span>
                          )}

                          {item.reason && (
                            <span className="text-text-secondary">
                              Reason: <strong className="text-text-primary">{item.reason}</strong>
                            </span>
                          )}

                          <span className="flex items-center gap-1 text-text-secondary">
                            <User className="w-3.5 h-3.5" />
                            <span>Logged by: {item.logged_by}</span>
                          </span>

                          <span className="flex items-center gap-1 text-text-secondary">
                            <Clock className="w-3.5 h-3.5" />
                            <span>
                              {new Date(item.created_at).toLocaleString([], {
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </span>

                          {/* Expandable details button */}
                          <button
                            onClick={() => setExpandedId(expandedId === item.id ? null : item.id)}
                            className="ml-auto min-h-[44px] px-2 text-[13px] font-semibold text-primary hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <span>{expandedId === item.id ? 'Hide Audit Info' : 'Audit Details'}</span>
                            {expandedId === item.id ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>

                        {/* Expandable Audit Details */}
                        {expandedId === item.id && (
                          <div className="p-3.5 rounded-[8px] bg-background border border-border space-y-1.5 text-xs text-text-secondary font-mono">
                            <div>Record ID: {item.id}</div>
                            <div>Original Shift: {item.shift_type}</div>
                            <div>Responsible Person: {item.responsible_person || 'Unassigned'}</div>
                            {item.quantity && <div>Affected Quantity: {item.quantity}</div>}
                            {item.status === 'resolved' && (
                              <div className="text-success font-medium pt-1">
                                Resolved by: {item.resolved_by} • Notes: {item.resolution_notes}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Resolved Status Details */}
                        {item.status === 'resolved' && item.resolution_notes && (
                          <div className="p-3 rounded-[8px] bg-green-50 border border-green-200 text-success text-[13px]">
                            <strong>Resolved by {item.resolved_by}:</strong> {item.resolution_notes}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* SECTION 2: OFFICIAL SHIFT HANDOVER SIGN-OFF FORM (PRESERVED)              */}
      {/* ========================================================================= */}
      <div className="sw-card p-5 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-[8px] bg-teal-50 border border-teal-200 flex items-center justify-center text-primary shrink-0">
              <ArrowRightLeft className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-text-primary">Sign Off & Complete Shift Handover</h3>
              <p className="text-[13px] text-text-secondary">
                Official handover log transferring accountability to incoming team lead.
              </p>
            </div>
          </div>
          <span className="self-start sm:self-auto px-3 py-1 rounded-[6px] bg-amber-100 text-text-primary text-xs font-semibold border border-amber-300">
            {openEntries.length} Items Open
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[13px] font-semibold text-text-primary mb-1.5">
                Outgoing Lead *
              </label>
              <input
                type="text"
                required
                value={outgoingLead}
                onChange={(e) => setOutgoingLead(e.target.value)}
                className="sw-input"
              />
            </div>
            <div>
              <label className="block text-[13px] font-semibold text-text-primary mb-1.5">
                Incoming Lead *
              </label>
              <input
                type="text"
                required
                value={incomingLead}
                onChange={(e) => setIncomingLead(e.target.value)}
                className="sw-input"
              />
            </div>
          </div>

          <div>
            <label className="block text-[13px] font-semibold text-text-primary mb-1.5">
              Automated Handover Summary (From Verified Records)
            </label>
            <div className="p-3.5 rounded-[8px] bg-background border border-border text-[13px] text-text-primary font-mono">
              {briefing?.spoken_summary || 'All operational areas clear. Zero pending maintenance, stockout or service alerts.'}
            </div>
          </div>

          <div>
            <label className="block text-[13px] font-semibold text-text-primary mb-1.5">
              Additional Verbal Handoff Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. VIP booking at Table 4 at 8 PM, evening cash float verified."
              className="sw-input min-h-[72px]"
            />
          </div>

          {submitError && (
            <div
              role="alert"
              className="p-3.5 rounded-[8px] bg-red-50 border border-red-200 text-[13px] text-error font-medium flex items-center gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3.5 rounded-[8px] bg-green-50 border border-green-200 text-[13px] text-success font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="sw-btn-primary w-full"
          >
            {submitting ? 'Recording Handover...' : 'Sign Off & Complete Shift Handover'}
          </button>
        </form>
      </div>

      {/* ========================================================================= */}
      {/* SECTION 3: PAST SHIFT HANDOVERS AUDIT HISTORY (PRESERVED)                 */}
      {/* ========================================================================= */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-text-primary">Past Shift Handovers</h3>
        {handovers.length === 0 ? (
          <div className="sw-card p-6 text-center text-sm text-text-secondary">
            No past handovers recorded yet.
          </div>
        ) : (
          <div className="space-y-3">
            {handovers.map((h) => (
              <div
                key={h.id}
                className="sw-card p-4 sm:p-5 space-y-2 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-semibold text-text-primary">
                    <span className="text-secondary">{h.outgoing_lead}</span>
                    <span className="text-text-secondary">→</span>
                    <span className="text-primary">{h.incoming_lead}</span>
                  </div>
                  <span className="text-[13px] text-text-secondary">
                    {new Date(h.created_at).toLocaleString([], {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <p className="text-text-primary leading-relaxed">{h.summary}</p>
                {h.notes && (
                  <p className="text-[13px] text-text-secondary italic bg-background p-2.5 rounded-[8px] border border-border">
                    Notes: {h.notes}
                  </p>
                )}
                <div className="text-xs text-text-secondary pt-1">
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
