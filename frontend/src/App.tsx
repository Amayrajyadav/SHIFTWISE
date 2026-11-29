import React, { useState, useEffect, useCallback } from 'react';
import { Header } from './components/Header';
import { Navigation, type TabKey } from './components/Navigation';
import { OverviewView } from './components/views/OverviewView';
import { VoiceAssistantView } from './components/views/VoiceAssistantView';
import { OperationalMemoryView } from './components/views/OperationalMemoryView';
import { ShiftHandoverView } from './components/views/ShiftHandoverView';
import { ActivityHistoryView } from './components/views/ActivityHistoryView';
import { ResolveModal } from './components/ResolveModal';
import { api } from './services/api';
import type {
  OperationalEntry,
  ShiftHandoverSummary,
  ShiftHandover,
  ActivityLog,
  HealthResponse,
  VoiceAnalyzeResponse,
  VoiceConfirmRequest,
  VoiceQueryResponse,
} from './types';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [entries, setEntries] = useState<OperationalEntry[]>([]);
  const [handoverSummary, setHandoverSummary] = useState<ShiftHandoverSummary | null>(null);
  const [handovers, setHandovers] = useState<ShiftHandover[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [resolveTarget, setResolveTarget] = useState<OperationalEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [healthData, entriesData, summaryData, handoversData, activitiesData] =
        await Promise.allSettled([
          api.getHealth(),
          api.getEntries(),
          api.getHandoverSummary(),
          api.getHandovers(),
          api.getActivities(),
        ]);

      if (healthData.status === 'fulfilled') setHealth(healthData.value);
      if (entriesData.status === 'fulfilled') setEntries(entriesData.value);
      if (summaryData.status === 'fulfilled') setHandoverSummary(summaryData.value);
      if (handoversData.status === 'fulfilled') setHandovers(handoversData.value);
      if (activitiesData.status === 'fulfilled') setActivities(activitiesData.value);

      const failures = [healthData, entriesData, summaryData, handoversData, activitiesData].filter(
        (r): r is PromiseRejectedResult => r.status === 'rejected'
      );
      if (failures.length > 0) {
        const firstReason = failures[0].reason;
        setLoadError(
          firstReason instanceof Error
            ? firstReason.message
            : 'Unable to sync operational data from the backend.'
        );
      } else {
        setLoadError(null);
      }
    } catch (err) {
      console.error('Failed to load application data:', err);
      setLoadError(err instanceof Error ? err.message : 'Failed to load application data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 15000);
    return () => clearInterval(interval);
  }, [loadData]);

  // Milestone 2 Stage A: Analyze without DB writes
  const handleVoiceAnalyze = async (data: {
    transcript: string;
    shift_type: string;
    logged_by: string;
    language: string;
  }): Promise<VoiceAnalyzeResponse> => {
    return await api.analyzeVoice(data);
  };

  // Milestone 2 Stage B: Explicit confirmation & DB write
  const handleVoiceConfirm = async (data: VoiceConfirmRequest): Promise<OperationalEntry> => {
    const record = await api.confirmVoice(data);
    await loadData();
    return record;
  };

  // Milestone 3: Conversational Memory Retrieval
  const handleVoiceQuery = async (data: {
    query: string;
    current_shift: string;
    language: string;
  }): Promise<VoiceQueryResponse> => {
    return await api.queryVoice(data);
  };

  const handleResolve = async (id: number, notes: string, resolvedBy: string) => {
    await api.resolveEntry(id, {
      resolution_notes: notes,
      resolved_by: resolvedBy,
    });
    await loadData();
  };

  const handleSubmitHandover = async (data: {
    shift_type: string;
    shift_date: string;
    outgoing_lead: string;
    incoming_lead: string;
    summary: string;
    notes?: string;
  }) => {
    await api.createHandover(data);
    await loadData();
  };

  const openIssuesCount = entries.filter((e) => e.status !== 'resolved').length;
  const activeShiftName = handoverSummary?.active_shift || 'Active Shift';

  return (
    <div className="min-h-screen bg-background text-text-primary flex flex-col font-sans selection:bg-primary/15 selection:text-primary">
      {/* Top Header */}
      <Header
        health={health}
        activeShift={activeShiftName}
        onOpenVoice={() => setActiveTab('voice')}
      />

      {/* Navigation Bar */}
      <Navigation
        activeTab={activeTab}
        onTabChange={setActiveTab}
        openIssuesCount={openIssuesCount}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
        {loadError && (
          <div
            role="alert"
            className="mb-6 p-4 rounded-[8px] bg-red-50 border border-red-200 text-sm text-error flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <span className="font-medium">Connection issue: {loadError}</span>
            <button
              type="button"
              onClick={() => {
                setLoadError(null);
                loadData();
              }}
              className="sw-btn-outline !min-h-[44px] !px-3.5 !text-[13px] self-start sm:self-auto"
            >
              Retry Sync
            </button>
          </div>
        )}
        {loading && entries.length === 0 ? (
          <div className="flex items-center justify-center py-20 text-text-secondary text-sm">
            <span className="w-2.5 h-2.5 rounded-full bg-primary animate-ping mr-3"></span>
            Initializing SHIFTWISE Operational Memory...
          </div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <OverviewView
                entries={entries}
                handoverSummary={handoverSummary}
                activities={activities}
                onOpenVoice={() => setActiveTab('voice')}
                onNavigateTab={setActiveTab}
                onOpenResolve={setResolveTarget}
              />
            )}

            {activeTab === 'voice' && (
              <VoiceAssistantView
                onAnalyzeVoice={handleVoiceAnalyze}
                onConfirmVoice={handleVoiceConfirm}
                onQueryVoice={handleVoiceQuery}
                onOpenResolve={setResolveTarget}
                activeShift={activeShiftName}
                entries={entries}
              />
            )}

            {activeTab === 'memory' && (
              <OperationalMemoryView
                entries={entries}
                onOpenResolve={setResolveTarget}
                onRefresh={loadData}
              />
            )}

            {activeTab === 'handover' && (
              <ShiftHandoverView
                summary={handoverSummary}
                handovers={handovers}
                openEntries={entries.filter((e) => e.status !== 'resolved')}
                entries={entries}
                onSubmitHandover={handleSubmitHandover}
                onOpenResolve={setResolveTarget}
              />
            )}

            {activeTab === 'activity' && (
              <ActivityHistoryView activities={activities} />
            )}
          </>
        )}
      </main>

      {/* Modal for Resolving an Operational Issue */}
      <ResolveModal
        entry={resolveTarget}
        onClose={() => setResolveTarget(null)}
        onResolve={handleResolve}
      />

      {/* Footer */}
      <footer className="border-t border-border bg-surface py-6 text-center text-[13px] text-text-secondary mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>SHIFTWISE • Voice-First Operational Memory for Small Restaurants</span>
          <span className="font-mono text-xs text-text-secondary">
            Engine: FastAPI + SQLite | Client: React + TypeScript
          </span>
        </div>
      </footer>
    </div>
  );
};

export default App;
