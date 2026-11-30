import type {
  OperationalEntry,
  VoiceAnalyzeResponse,
  VoiceConfirmRequest,
  VoiceQueryResponse,
  VoiceProcessResponse,
  ShiftHandover,
  ShiftHandoverSummary,
  ShiftBriefingResponse,
  ShiftBriefingRequest,
  ActivityLog,
  HealthResponse,
  Category,
  Priority,
  EntryStatus
} from '../types';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';
const REQUEST_TIMEOUT_MS = 10000;

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      signal: options?.signal ?? controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
    });
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('Request timed out. Please verify the backend service is reachable and try again.');
    }
    throw new Error('Network error while connecting to SHIFTWISE backend.');
  } finally {
    window.clearTimeout(timeoutId);
  }

  if (!response.ok) {
    let errorDetail = `Request failed: ${response.status} ${response.statusText}`;
    try {
      const err = await response.json();
      if (typeof err.detail === 'string') {
        errorDetail = err.detail;
      } else if (Array.isArray(err.detail) && err.detail.length > 0) {
        errorDetail = err.detail.map((d: { msg?: string }) => d.msg).filter(Boolean).join('; ') || errorDetail;
      }
    } catch {
      // ignore
    }
    throw new Error(errorDetail);
  }

  return response.json();
}

export const api = {
  async getHealth(): Promise<HealthResponse> {
    return fetchJson<HealthResponse>(`${API_BASE}/health`);
  },

  async getEntries(params?: {
    category?: Category | 'all';
    priority?: Priority | 'all';
    status?: EntryStatus | 'all';
    search?: string;
  }): Promise<OperationalEntry[]> {
    const query = new URLSearchParams();
    if (params?.category && params.category !== 'all') query.set('category', params.category);
    if (params?.priority && params.priority !== 'all') query.set('priority', params.priority);
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    if (params?.search) query.set('search', params.search);

    const queryString = query.toString();
    const endpoint = queryString ? `${API_BASE}/entries?${queryString}` : `${API_BASE}/entries`;
    return fetchJson<OperationalEntry[]>(endpoint);
  },

  async searchEntries(params?: {
    q?: string;
    category?: string;
    priority?: string;
    status?: string;
    shift_type?: string;
    location?: string;
    affected_item?: string;
    reporter?: string;
  }): Promise<OperationalEntry[]> {
    const query = new URLSearchParams();
    if (params?.q) query.set('q', params.q);
    if (params?.category) query.set('category', params.category);
    if (params?.priority) query.set('priority', params.priority);
    if (params?.status) query.set('status', params.status);
    if (params?.shift_type) query.set('shift_type', params.shift_type);
    if (params?.location) query.set('location', params.location);
    if (params?.affected_item) query.set('affected_item', params.affected_item);
    if (params?.reporter) query.set('reporter', params.reporter);

    const queryString = query.toString();
    const endpoint = queryString ? `${API_BASE}/entries/search?${queryString}` : `${API_BASE}/entries/search`;
    return fetchJson<OperationalEntry[]>(endpoint);
  },

  async createEntry(data: {
    title: string;
    transcript: string;
    category: Category;
    priority: Priority;
    shift_type?: string;
    logged_by?: string;
    location?: string | null;
    affected_item?: string | null;
    quantity?: string | null;
    reason?: string | null;
    responsible_person?: string | null;
  }): Promise<OperationalEntry> {
    return fetchJson<OperationalEntry>(`${API_BASE}/entries`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async resolveEntry(id: number, data: {
    resolution_notes: string;
    resolved_by?: string;
  }): Promise<OperationalEntry> {
    return fetchJson<OperationalEntry>(`${API_BASE}/entries/${id}/resolve`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Milestone 2 Two-Stage Processing APIs
  async analyzeVoice(data: {
    transcript: string;
    shift_type?: string;
    logged_by?: string;
    language?: string;
  }): Promise<VoiceAnalyzeResponse> {
    return fetchJson<VoiceAnalyzeResponse>(`${API_BASE}/voice/analyze`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async confirmVoice(data: VoiceConfirmRequest): Promise<OperationalEntry> {
    return fetchJson<OperationalEntry>(`${API_BASE}/voice/confirm`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Milestone 3 Conversational Retrieval API
  async queryVoice(data: {
    query: string;
    current_shift?: string;
    language?: string;
  }): Promise<VoiceQueryResponse> {
    return fetchJson<VoiceQueryResponse>(`${API_BASE}/voice/query`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Backward-compatible single-step API
  async processVoice(data: {
    transcript: string;
    shift_type?: string;
    logged_by?: string;
    auto_commit?: boolean;
  }): Promise<VoiceProcessResponse> {
    return fetchJson<VoiceProcessResponse>(`${API_BASE}/voice/process`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getHandoverSummary(): Promise<ShiftHandoverSummary> {
    return fetchJson<ShiftHandoverSummary>(`${API_BASE}/handovers/current-summary`);
  },

  // Milestone 4: Intelligent Shift Handover Briefing
  async getShiftBriefing(data: ShiftBriefingRequest): Promise<ShiftBriefingResponse> {
    return fetchJson<ShiftBriefingResponse>(`${API_BASE}/handovers/briefing`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getHandovers(): Promise<ShiftHandover[]> {
    return fetchJson<ShiftHandover[]>(`${API_BASE}/handovers`);
  },

  async createHandover(data: {
    shift_type: string;
    shift_date: string;
    outgoing_lead: string;
    incoming_lead: string;
    summary: string;
    notes?: string;
  }): Promise<ShiftHandover> {
    return fetchJson<ShiftHandover>(`${API_BASE}/handovers`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getActivities(): Promise<ActivityLog[]> {
    return fetchJson<ActivityLog[]>(`${API_BASE}/activities`);
  },
};
